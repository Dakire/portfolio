<?php

declare(strict_types=1);

namespace Grichard\Portal\Audit;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Types\Types;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Journal d'audit : une ligne en base (consultable dans /admin/journal, gardée 12 mois) et la même dans le journal en fichier.
 * Identifiants internes seulement : jamais d'adresse e-mail ni d'adresse IP.
 */
final readonly class AuditLog
{
    public const RETENTION = '-12 months';

    public function __construct(
        private Connection $connection,
        #[Autowire(service: 'monolog.logger.portal')]
        private LoggerInterface $logger,
    ) {}

    /**
     * @param int|null $subject compte concerné
     * @param int|null $actor administrateur qui a agi ; null : le titulaire du compte, ou le système
     */
    public function record(AuditAction $action, ?int $subject = null, ?int $actor = null, ?string $detail = null): void
    {
        $this->logger->info($action->label(), ['user' => $subject, 'par' => $actor, 'detail' => $detail]);
        // Ménage opportuniste : aucune tâche planifiée sur l'hébergement
        $this->connection->executeStatement(
            'DELETE FROM audit_event WHERE created_at < ?',
            [new \DateTimeImmutable(self::RETENTION)],
            [Types::DATETIME_IMMUTABLE],
        );
        $this->connection->insert('audit_event', [
            'created_at' => new \DateTimeImmutable(),
            'action' => $action->value,
            'subject_id' => $subject,
            'actor_id' => $actor,
            'detail' => $detail,
        ], ['created_at' => Types::DATETIME_IMMUTABLE]);
    }

    /** Compte effacé : son activité personnelle l'est aussi ; les actions d'un administrateur sur ce compte restent, sans nom. */
    public function forget(int $subject): void
    {
        $this->connection->executeStatement('DELETE FROM audit_event WHERE subject_id = ? AND actor_id IS NULL', [$subject]);
    }
}
