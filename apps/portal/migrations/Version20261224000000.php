<?php

declare(strict_types=1);

namespace Grichard\Portal\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Grichard\Portal\Setup\PortalMigration;

final class Version20261224000000 extends PortalMigration
{
    public function getDescription(): string
    {
        return 'Verrouillage des comptes et journal d\'audit';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user ADD COLUMN failed_logins INTEGER DEFAULT 0 NOT NULL');
        $this->addSql('ALTER TABLE app_user ADD COLUMN locked_until DATETIME DEFAULT NULL');
        if ($this->isMySql()) {
            $this->addSql('CREATE TABLE audit_event (
                id INT AUTO_INCREMENT NOT NULL,
                created_at DATETIME NOT NULL,
                action VARCHAR(32) NOT NULL,
                subject_id INT DEFAULT NULL,
                actor_id INT DEFAULT NULL,
                detail VARCHAR(120) DEFAULT NULL,
                INDEX idx_audit_event_created (created_at),
                INDEX idx_audit_event_subject (subject_id),
                PRIMARY KEY (id)
            ) ' . self::MYSQL_TABLE);

            return;
        }
        $this->addSql('CREATE TABLE audit_event (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            created_at DATETIME NOT NULL,
            "action" VARCHAR(32) NOT NULL,
            subject_id INTEGER DEFAULT NULL,
            actor_id INTEGER DEFAULT NULL,
            detail VARCHAR(120) DEFAULT NULL
        )');
        $this->addSql('CREATE INDEX idx_audit_event_created ON audit_event (created_at)');
        $this->addSql('CREATE INDEX idx_audit_event_subject ON audit_event (subject_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE audit_event');
        $this->addSql('ALTER TABLE app_user DROP COLUMN locked_until');
        $this->addSql('ALTER TABLE app_user DROP COLUMN failed_logins');
    }
}
