<?php

declare(strict_types=1);

use Grichard\Portal\Setup\DatabaseSettings;

require dirname(__DIR__) . '/vendor/autoload.php';

// Chemins relatifs du phpunit.xml : on les rend absolus pour ne pas dépendre du dossier courant.
foreach (['PORTAL_DB', 'PORTAL_VAR_DIR'] as $name) {
    $_SERVER[$name] = $_ENV[$name] = dirname(__DIR__) . '/' . ltrim((string) $_SERVER[$name], './');
}

// PORTAL_TEST_MYSQL : adresse d'une base MySQL jetable (vidée à chaque test). Sans elle, les tests de bascule sont ignorés.
// PORTAL_TEST_ENGINE=mysql : toute la suite tourne sur cette base au lieu de SQLite.
$mysql = (string) getenv('PORTAL_TEST_MYSQL');
$_SERVER['PORTAL_MYSQL_URL'] = $_ENV['PORTAL_MYSQL_URL'] = $mysql;
$_SERVER['PORTAL_DATABASE_URL'] = $_ENV['PORTAL_DATABASE_URL'] = 'mysql' === getenv('PORTAL_TEST_ENGINE')
    ? ('' !== $mysql ? $mysql : throw new LogicException('PORTAL_TEST_ENGINE=mysql demande PORTAL_TEST_MYSQL.'))
    : DatabaseSettings::sqliteUrl($_SERVER['PORTAL_DB']);
