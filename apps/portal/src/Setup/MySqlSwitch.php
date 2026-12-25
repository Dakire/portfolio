<?php

declare(strict_types=1);

namespace Grichard\Portal\Setup;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\DriverManager;
use Doctrine\DBAL\Exception as DbalException;
use Doctrine\DBAL\Tools\DsnParser;
use Doctrine\Migrations\Configuration\Connection\ExistingConnection;
use Doctrine\Migrations\Configuration\Migration\ExistingConfiguration;
use Doctrine\Migrations\DependencyFactory;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Passage de SQLite à MySQL depuis /admin/maintenance (l'hébergement n'a pas de ligne de commande) : tables créées par les
 * migrations, données copiées dans une transaction, relues et comparées ligne à ligne, puis marqueur de bascule. Au moindre écart
 * rien ne change : l'espace client reste sur SQLite, dont le fichier n'est jamais modifié.
 */
final readonly class MySqlSwitch
{
    /** Ordre imposé par les clés étrangères. */
    private const TABLES = ['app_user', 'licence', 'user_token', 'webhook_event', 'audit_event', 'support_ticket', 'support_message', 'support_attachment'];
    private const JSON_COLUMNS = ['roles', 'backup_codes'];

    public function __construct(
        private Connection $source,
        private MigrationRunner $sourceMigrations,
        #[Autowire('%env(PORTAL_DATABASE_URL)%')]
        private string $activeUrl,
        #[\SensitiveParameter]
        #[Autowire('%env(PORTAL_MYSQL_URL)%')]
        private string $mysqlUrl,
        #[Autowire('%env(PORTAL_VAR_DIR)%')]
        private string $varDir,
        #[Autowire('%kernel.project_dir%/migrations')]
        private string $migrationsDir,
    ) {}

    public function isActive(): bool
    {
        return DatabaseSettings::isMysql($this->activeUrl);
    }

    public function isConfigured(): bool
    {
        return '' !== $this->mysqlUrl;
    }

    /** @return string|null problème de connexion en clair (jamais le mot de passe), ou null si MySQL répond */
    public function connectionProblem(): ?string
    {
        try {
            $this->target()->fetchOne('SELECT 1');

            return null;
        } catch (DbalException $exception) {
            return match ($exception->getCode()) {
                1044, 1045 => 'MySQL refuse l\'utilisateur ou le mot de passe.',
                1049 => 'Cette base n\'existe pas sur le serveur MySQL.',
                2002, 2005 => 'Serveur MySQL introuvable : vérifiez son nom (host).',
                default => \sprintf('MySQL ne répond pas (code %d).', $exception->getCode()),
            };
        }
    }

    /**
     * @return array<string, int> lignes copiées par table
     *
     * @throws SwitchRefused si la bascule n'est pas possible ; rien n'a changé
     */
    public function run(): array
    {
        if ($this->isActive() || !$this->isConfigured()) {
            throw new SwitchRefused('MySQL n\'est pas renseigné, ou déjà utilisé.');
        }
        if ([] !== $this->sourceMigrations->pending()) {
            throw new SwitchRefused('Appliquez d\'abord les migrations en attente.');
        }
        $problem = $this->connectionProblem();
        if (null !== $problem) {
            throw new SwitchRefused($problem);
        }
        $target = $this->target();
        $this->migrate($target);
        foreach (self::TABLES as $table) {
            if (0 !== $this->count($target, $table)) {
                throw new SwitchRefused(\sprintf('La base MySQL contient déjà des données (table %s) : videz-la avant de recommencer.', $table));
            }
        }

        // Verrou d'écriture sur SQLite jusqu'au marqueur : aucune inscription ni notification ne peut se glisser entre les deux.
        $this->source->executeStatement('BEGIN IMMEDIATE');
        try {
            $copied = [];
            $target->beginTransaction();
            try {
                foreach (self::TABLES as $table) {
                    $copied[$table] = $this->copy($target, $table);
                }
                $target->commit();
            } catch (\Throwable $error) {
                $target->rollBack();

                throw $error;
            }
            $this->keepNextIds($target);
            $marker = $this->varDir . '/' . DatabaseSettings::SWITCH_FILE;
            if (false === file_put_contents($marker, new \DateTimeImmutable()->format(\DATE_ATOM) . "\n")) {
                throw new SwitchRefused('Marqueur de bascule impossible à écrire dans private/portal/.');
            }
        } finally {
            $this->source->executeStatement('ROLLBACK'); // rien n'a été écrit dans SQLite : libère seulement le verrou
        }

        return $copied;
    }

    private function copy(Connection $target, string $table): int
    {
        $rows = $this->rows($this->source, $table);
        foreach ($rows as $row) {
            $columns = [];
            foreach ($row as $column => $value) {
                $columns[$target->quoteSingleIdentifier($column)] = $value;
            }
            $target->insert($table, $columns);
        }
        if (array_map(self::normalize(...), $rows) !== array_map(self::normalize(...), $this->rows($target, $table))) {
            throw new SwitchRefused(\sprintf('La copie de la table %s diffère de l\'original : bascule annulée.', $table));
        }

        return \count($rows);
    }

    /** @return list<array<string, mixed>> */
    private function rows(Connection $connection, string $table): array
    {
        return $connection->fetchAllAssociative('SELECT * FROM ' . $table . ' ORDER BY id');
    }

    /**
     * Même forme pour les deux moteurs : colonnes triées, nombres en texte, JSON décodé (MySQL le réécrit avec ses propres espaces).
     *
     * @param array<string, mixed> $row
     * @return array<string, mixed>
     */
    private static function normalize(array $row): array
    {
        ksort($row);
        foreach ($row as $column => $value) {
            if (\is_string($value) && \in_array($column, self::JSON_COLUMNS, true)) {
                $row[$column] = json_decode($value, true, flags: \JSON_THROW_ON_ERROR);
            } elseif (\is_int($value)) {
                $row[$column] = (string) $value;
            }
        }

        return $row;
    }

    /** L'identifiant d'un compte supprimé n'est jamais réattribué (SQLite le garantit) : MySQL reprend la numérotation au même point. */
    private function keepNextIds(Connection $target): void
    {
        foreach ($this->source->fetchAllKeyValue('SELECT name, seq FROM sqlite_sequence') as $table => $last) {
            if (\in_array($table, self::TABLES, true) && is_numeric($last)) {
                $target->executeStatement(\sprintf('ALTER TABLE %s AUTO_INCREMENT = %d', $table, (int) $last + 1));
            }
        }
    }

    private function count(Connection $connection, string $table): int
    {
        $count = $connection->fetchOne('SELECT COUNT(*) FROM ' . $table);

        return is_numeric($count) ? (int) $count : 0;
    }

    private function migrate(Connection $target): void
    {
        $configuration = new \Doctrine\Migrations\Configuration\Configuration();
        $configuration->addMigrationsDirectory('Grichard\Portal\Migrations', $this->migrationsDir);
        new MigrationRunner(DependencyFactory::fromConnection(new ExistingConfiguration($configuration), new ExistingConnection($target)))->migrate();
    }

    private function target(): Connection
    {
        $params = new DsnParser()->parse($this->mysqlUrl);
        $params['driverOptions'] = [\PDO::ATTR_TIMEOUT => 5];

        return DriverManager::getConnection($params);
    }
}
