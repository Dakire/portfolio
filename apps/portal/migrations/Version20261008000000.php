<?php

declare(strict_types=1);

namespace Grichard\Portal\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Grichard\Portal\Setup\PortalMigration;

final class Version20261008000000 extends PortalMigration
{
    public function getDescription(): string
    {
        return 'Utilisateurs de l\'espace client';
    }

    public function up(Schema $schema): void
    {
        if ($this->isMySql()) {
            $this->upMySql();

            return;
        }
        $this->addSql('CREATE TABLE app_user (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            email VARCHAR(180) NOT NULL,
            roles CLOB NOT NULL,
            password VARCHAR(255) NOT NULL,
            created_at DATETIME NOT NULL,
            last_login_at DATETIME DEFAULT NULL
        )');
        $this->addSql('CREATE UNIQUE INDEX uniq_app_user_email ON app_user (email)');
    }

    private function upMySql(): void
    {
        $this->addSql('CREATE TABLE app_user (
            id INT AUTO_INCREMENT NOT NULL,
            email VARCHAR(180) NOT NULL,
            roles JSON NOT NULL,
            password VARCHAR(255) NOT NULL,
            created_at DATETIME NOT NULL,
            last_login_at DATETIME DEFAULT NULL,
            UNIQUE INDEX uniq_app_user_email (email),
            PRIMARY KEY (id)
        ) ' . self::MYSQL_TABLE);
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE app_user');
    }
}
