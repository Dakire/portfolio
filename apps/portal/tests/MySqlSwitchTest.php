<?php

declare(strict_types=1);

namespace Grichard\Portal\Tests;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Account\TokenService;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Audit\AuditLog;
use Grichard\Portal\Entity\Licence;
use Grichard\Portal\Entity\SupportAttachment;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Entity\UserToken;
use Grichard\Portal\Entity\WebhookEvent;
use Grichard\Portal\Setup\DatabaseSettings;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;

/** Passage de SQLite à MySQL. Les tests qui copient demandent une vraie base MySQL (PORTAL_TEST_MYSQL), toujours présente en CI. */
final class MySqlSwitchTest extends PortalTestCase
{
    public function testSettingsBuildTheUrlsAndNeverFallBackSilently(): void
    {
        self::assertSame('', DatabaseSettings::mysqlUrl(null));
        self::assertSame('', DatabaseSettings::mysqlUrl(['host' => 'h', 'name' => 'n']), 'mot de passe absent');
        $url = DatabaseSettings::mysqlUrl(['host' => 'base.example', 'name' => 'espace', 'password' => 'a@b/c:d%?#']);
        $params = new \Doctrine\DBAL\Tools\DsnParser()->parse($url);
        self::assertSame(['base.example', 3306, 'espace', 'espace', 'a@b/c:d%?#'], [$params['host'] ?? null, $params['port'] ?? null, $params['dbname'] ?? null, $params['user'] ?? null, $params['password'] ?? null]);

        $dir = (string) $_SERVER['PORTAL_VAR_DIR'] . '/bascule-' . bin2hex(random_bytes(4));
        mkdir($dir, 0o777, true);
        $sqlite = new \Doctrine\DBAL\Tools\DsnParser()->parse(DatabaseSettings::activeUrl('/home/un compte/portal.sqlite', $url, $dir));
        self::assertSame('/home/un compte/portal.sqlite', $sqlite['path'] ?? null, 'MySQL renseigné mais pas de bascule : SQLite');
        touch($dir . '/' . DatabaseSettings::SWITCH_FILE);
        self::assertSame($url, DatabaseSettings::activeUrl('/x.sqlite', $url, $dir));
        $this->expectException(\RuntimeException::class);
        DatabaseSettings::activeUrl('/x.sqlite', '', $dir);
    }

    public function testEverythingIsCopiedComparedAndTheMarkerIsWritten(): void
    {
        $client = $this->clientOnSqlite();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $customer = $this->createUser('josé@example.org');
        $this->createUser('jose@example.org')->enableTotp('ABCDEFGH', ['aaaaa-bbbbb']);
        $em = $this->service(EntityManagerInterface::class);
        $em->persist(new Licence($customer, 'josé@example.org', 'produit', 'annuel'));
        $em->persist(new Licence(null, 'sans-compte@example.org', 'produit', 'perpetuel'));
        $em->persist(new WebhookEvent('evt_1', 'transaction.completed'));
        $em->persist($ticket = new SupportTicket($customer, 'Clé refusée'));
        $em->persist($message = new SupportMessage($ticket, SupportMessage::CUSTOMER, "Deux lignes,\ndont une avec un émoji 🙂"));
        $em->persist(new SupportAttachment($message, 'capture é.png', str_repeat('a', 32), 12));
        $gone = $this->createUser('parti@example.org');
        $goneId = (int) $gone->getId();
        $em->remove($gone);
        $em->flush();
        $this->service(TokenService::class)->issue($customer, UserToken::RESET);
        $this->service(AuditLog::class)->record(AuditAction::Login, $customer->getId());

        $client->loginUser($admin);
        $client->request('GET', '/admin/maintenance');
        self::assertSelectorTextContains('.kv', 'SQLite');
        $client->submitForm('Copier les données et passer à MySQL');
        self::assertResponseRedirects('/admin/maintenance');
        $client->followRedirect();
        self::assertSelectorTextContains('[role=status]', 'Lignes copiées et comparées : 11');
        self::assertFileExists($this->marker());

        $mysql = $this->mysql();
        self::assertEquals([3, 2, 1, 1, 1, 1, 1, 1], array_map(static fn(string $t): mixed => $mysql->fetchOne('SELECT COUNT(*) FROM ' . $t), ['app_user', 'licence', 'user_token', 'webhook_event', 'audit_event', 'support_ticket', 'support_message', 'support_attachment']));
        self::assertSame($customer->getPassword(), $mysql->fetchOne('SELECT password FROM app_user WHERE email = ?', ['josé@example.org']));
        self::assertEquals($customer->getId(), $mysql->fetchOne('SELECT user_id FROM licence WHERE email = ?', ['josé@example.org']));

        // L'identifiant du compte supprimé n'est pas réattribué
        $mysql->executeStatement('INSERT INTO app_user (email, roles, password, created_at) VALUES (\'n@example.org\', \'[]\', \'x\', \'2026-01-01 00:00:00\')');
        self::assertGreaterThan($goneId, (int) $mysql->lastInsertId());
    }

    public function testNothingChangesWhenTheTargetAlreadyHasDataOrTheTokenIsWrong(): void
    {
        $client = $this->clientOnSqlite();
        $client->loginUser($this->createUser('admin@example.org', ['ROLE_ADMIN']));
        $client->request('POST', '/admin/maintenance/mysql', ['_token' => 'faux']);
        self::assertResponseStatusCodeSame(403);

        $client->request('GET', '/admin/maintenance');
        $client->submitForm('Copier les données et passer à MySQL');
        unlink($this->marker()); // retour à SQLite demandé, puis nouvel essai : la base MySQL n'est plus vide
        $client->request('GET', '/admin/maintenance');
        $client->submitForm('Copier les données et passer à MySQL');
        $client->followRedirect();
        self::assertSelectorTextContains('[role=alert]', 'contient déjà des données');
        self::assertFileDoesNotExist($this->marker());
        self::assertSame(1, $this->service(EntityManagerInterface::class)->getRepository(User::class)->count([]));
    }

    private function clientOnSqlite(): KernelBrowser
    {
        if ('' === $_SERVER['PORTAL_MYSQL_URL'] || 'mysql' === getenv('PORTAL_TEST_ENGINE')) {
            self::markTestSkipped('Demande PORTAL_TEST_MYSQL, avec la suite sur SQLite.');
        }

        $this->emptyMySql();

        return $this->migratedClient();
    }

    private function marker(): string
    {
        return $_SERVER['PORTAL_VAR_DIR'] . '/' . DatabaseSettings::SWITCH_FILE;
    }
}
