<?php

declare(strict_types=1);

namespace Grichard\Portal\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Grichard\Portal\Setup\PortalMigration;

final class Version20261226000000 extends PortalMigration
{
    public function getDescription(): string
    {
        return 'Demandes de support : pièces jointes';
    }

    public function up(Schema $schema): void
    {
        if ($this->isMySql()) {
            $this->addSql('CREATE TABLE support_attachment (
                id INT AUTO_INCREMENT NOT NULL,
                name VARCHAR(120) NOT NULL,
                storage_key VARCHAR(32) NOT NULL,
                size INT NOT NULL,
                message_id INT NOT NULL,
                INDEX idx_support_attachment_message (message_id),
                PRIMARY KEY (id)
            ) ' . self::MYSQL_TABLE);
            $this->addSql('ALTER TABLE support_attachment ADD CONSTRAINT FK_5BEB1D99537A1329 FOREIGN KEY (message_id) REFERENCES support_message (id) ON DELETE CASCADE');

            return;
        }
        $this->addSql('CREATE TABLE support_attachment (
            id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
            name VARCHAR(120) NOT NULL,
            storage_key VARCHAR(32) NOT NULL,
            size INTEGER NOT NULL,
            message_id INTEGER NOT NULL,
            CONSTRAINT FK_5BEB1D99537A1329 FOREIGN KEY (message_id) REFERENCES support_message (id) ON DELETE CASCADE NOT DEFERRABLE INITIALLY IMMEDIATE
        )');
        $this->addSql('CREATE INDEX idx_support_attachment_message ON support_attachment (message_id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE support_attachment');
    }
}
