<?php

declare(strict_types=1);

namespace Grichard\Portal\Setup;

use Doctrine\DBAL\Platforms\AbstractMySQLPlatform;
use Doctrine\Migrations\AbstractMigration;

/** Migration écrite pour les deux moteurs possibles de l'espace client (SQLite, MySQL). */
abstract class PortalMigration extends AbstractMigration
{
    /** Options de table MySQL. Comparaison binaire, comme SQLite : « josé@ » et « jose@ » restent deux adresses différentes. */
    protected const MYSQL_TABLE = 'DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_bin` ENGINE = InnoDB';

    protected function isMySql(): bool
    {
        return $this->platform instanceof AbstractMySQLPlatform;
    }

    /** MySQL valide d'office chaque CREATE ou ALTER : l'envelopper dans une transaction échouerait à la fin. */
    public function isTransactional(): bool
    {
        return !$this->isMySql();
    }
}
