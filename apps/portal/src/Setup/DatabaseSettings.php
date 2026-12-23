<?php

declare(strict_types=1);

namespace Grichard\Portal\Setup;

/**
 * Base de données de l'espace client : SQLite (private/portal.sqlite) ou MySQL (bloc « mysql » de private/portal.php).
 *
 * Renseigner MySQL ne suffit pas à changer de base : la bascule est faite par /admin/maintenance (Setup\MySqlSwitch), qui copie et
 * compare les données puis pose un marqueur. Le retirer ramène à SQLite, dans l'état où elle était au moment de la bascule.
 */
final class DatabaseSettings
{
    public const SWITCH_FILE = 'base-mysql';

    /** @param mixed $mysql bloc « mysql » de private/portal.php : host, name, password, et facultatifs user (défaut : name), port */
    public static function mysqlUrl(mixed $mysql): string
    {
        if (!\is_array($mysql)) {
            return '';
        }
        $value = static fn(string $key): string => \is_scalar($mysql[$key] ?? null) ? trim((string) $mysql[$key]) : '';
        $host = $value('host');
        $name = $value('name');
        $user = '' !== $value('user') ? $value('user') : $name;
        $password = \is_string($mysql['password'] ?? null) ? $mysql['password'] : '';
        if ('' === $host || '' === $name || '' === $password) {
            return '';
        }

        return \sprintf(
            'pdo-mysql://%s:%s@%s:%d/%s?serverVersion=8.4.0&charset=utf8mb4',
            rawurlencode($user),
            rawurlencode($password),
            $host,
            (int) ('' !== $value('port') ? $value('port') : '3306'),
            rawurlencode($name),
        );
    }

    public static function sqliteUrl(string $file): string
    {
        return 'pdo-sqlite:///' . implode('/', array_map(rawurlencode(...), explode('/', str_replace('\\', '/', $file))));
    }

    /**
     * Base à utiliser. Marqueur présent mais MySQL mal renseigné : on s'arrête, plutôt que de repartir en silence sur
     * l'ancienne base, qui n'a pas les comptes et licences créés depuis la bascule.
     */
    public static function activeUrl(string $sqliteFile, string $mysqlUrl, string $varDir): string
    {
        if (!is_file($varDir . '/' . self::SWITCH_FILE)) {
            return self::sqliteUrl($sqliteFile);
        }

        return '' !== $mysqlUrl ? $mysqlUrl : throw new \RuntimeException('Bascule MySQL faite, mais bloc « mysql » absent ou incomplet dans private/portal.php.');
    }

    public static function isMysql(string $url): bool
    {
        return str_starts_with($url, 'pdo-mysql:');
    }
}
