<?php

declare(strict_types=1);

namespace Grichard\Portal\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Grichard\Portal\Setup\PortalMigration;

final class Version20261225000000 extends PortalMigration
{
    public function getDescription(): string
    {
        return 'Demandes de support : tickets et messages';
    }

    public function up(Schema $schema): void
    {
        if ($this->isMySql()) {
            $this->upMySql();

            return;
        }
        $this->addSql('CREATE TABLE support_ticket (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            status VARCHAR(16) NOT NULL,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            subject VARCHAR(120) NOT NULL,
            about VARCHAR(160) DEFAULT NULL,
            user_id INTEGER NOT NULL,
            CONSTRAINT FK_1F5A4D53A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE INITIALLY IMMEDIATE
        )');
        $this->addSql('CREATE INDEX idx_support_ticket_user ON support_ticket (user_id)');
        $this->addSql('CREATE INDEX idx_support_ticket_status ON support_ticket (status, updated_at)');
        $this->addSql('CREATE TABLE support_message (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            created_at DATETIME NOT NULL,
            kind VARCHAR(16) NOT NULL,
            body CLOB NOT NULL,
            ticket_id INTEGER NOT NULL,
            CONSTRAINT FK_B883883700047D2 FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE NOT DEFERRABLE INITIALLY IMMEDIATE
        )');
        $this->addSql('CREATE INDEX idx_support_message_ticket ON support_message (ticket_id)');
    }

    private function upMySql(): void
    {
        $this->addSql('CREATE TABLE support_ticket (
            id INT AUTO_INCREMENT NOT NULL,
            status VARCHAR(16) NOT NULL,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            subject VARCHAR(120) NOT NULL,
            about VARCHAR(160) DEFAULT NULL,
            user_id INT NOT NULL,
            INDEX idx_support_ticket_user (user_id),
            INDEX idx_support_ticket_status (status, updated_at),
            PRIMARY KEY (id)
        ) ' . self::MYSQL_TABLE);
        $this->addSql('ALTER TABLE support_ticket ADD CONSTRAINT FK_1F5A4D53A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE');
        $this->addSql('CREATE TABLE support_message (
            id INT AUTO_INCREMENT NOT NULL,
            created_at DATETIME NOT NULL,
            kind VARCHAR(16) NOT NULL,
            body LONGTEXT NOT NULL,
            ticket_id INT NOT NULL,
            INDEX idx_support_message_ticket (ticket_id),
            PRIMARY KEY (id)
        ) ' . self::MYSQL_TABLE);
        $this->addSql('ALTER TABLE support_message ADD CONSTRAINT FK_B883883700047D2 FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE support_message');
        $this->addSql('DROP TABLE support_ticket');
    }
}
