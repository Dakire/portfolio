<?php

declare(strict_types=1);

namespace Grichard\Portal\Tests;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Audit\AuditLog;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Repository\UserRepository;

/** Rôle administrateur et journal d'audit. */
final class AuditTest extends PortalTestCase
{
    public function testGrantingAndRevokingTheRoleNeedsThePasswordAndIsRecorded(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $customer = $this->createUser('client@example.org');
        $path = '/admin/utilisateurs/' . $customer->getId() . '/role';

        $client->loginUser($customer);
        foreach ([$path, '/admin/journal'] as $url) {
            $client->request('GET', $url);
            self::assertResponseStatusCodeSame(403, $url);
        }
        $cookies = $client->getCookieJar()->all();
        $client->getCookieJar()->clear();

        $client->loginUser($admin);
        $client->request('POST', $path, ['current_password' => self::PASSWORD, '_token' => 'faux']);
        self::assertResponseStatusCodeSame(403);
        $client->request('GET', '/admin/utilisateurs');
        $client->clickLink('Nommer administrateur client@example.org');
        $client->submitForm('Nommer administrateur', ['current_password' => 'faux']);
        self::assertResponseStatusCodeSame(422);
        self::assertFalse($this->user('client@example.org')->isAdmin());
        $client->submitForm('Nommer administrateur', ['current_password' => self::PASSWORD]);
        self::assertResponseRedirects('/admin/utilisateurs');
        self::assertTrue($this->user('client@example.org')->isAdmin());
        $adminCookies = $client->getCookieJar()->all();

        // La session ouverte avec l'ancien rôle est refusée
        $client->getCookieJar()->clear();
        foreach ($cookies as $cookie) {
            $client->getCookieJar()->set($cookie);
        }
        $client->request('GET', '/compte');
        self::assertResponseRedirects('http://localhost/login');

        $client->getCookieJar()->clear();
        foreach ($adminCookies as $cookie) {
            $client->getCookieJar()->set($cookie);
        }
        $client->request('GET', $path);
        $client->submitForm('Retirer le rôle administrateur', ['current_password' => self::PASSWORD]);
        self::assertFalse($this->user('client@example.org')->isAdmin());

        $crawler = $client->request('GET', '/admin/journal?compte=' . $customer->getId());
        self::assertSame(
            ['rôle administrateur retiré', 'rôle administrateur donné'],
            $crawler->filter('tbody td:nth-child(2)')->each(static fn($td): string => $td->text()),
        );
        self::assertSelectorTextContains('tbody td:nth-child(4)', 'admin@example.org');
    }

    public function testOwnRoleAndInactiveAccountsAreRefused(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $pending = $this->createUser('attente@example.org', verified: false);
        $client->loginUser($admin);
        foreach ([[$admin, 'votre propre rôle'], [$pending, 'compte actif']] as [$user, $message]) {
            $client->request('POST', '/admin/utilisateurs/' . $user->getId() . '/role', ['current_password' => self::PASSWORD]);
            self::assertResponseRedirects('/admin/utilisateurs');
            $client->followRedirect();
            self::assertSelectorTextContains('[role=alert]', $message);
        }
        self::assertTrue($this->user('admin@example.org')->isAdmin());
        self::assertFalse($this->user('attente@example.org')->isAdmin());
    }

    public function testJournalFiltersPagesAndDropsEntriesAfterAYear(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $audit = $this->service(AuditLog::class);
        $audit->record(AuditAction::Registered, 999);
        $connection = $this->service(EntityManagerInterface::class)->getConnection();
        $connection->executeStatement('UPDATE audit_event SET created_at = ?', [new \DateTimeImmutable('-13 months')->format('Y-m-d H:i:s')]);
        $audit->record(AuditAction::LicenceGranted, 999, $admin->getId(), 'licence 7');
        for ($i = 0; $i < 51; ++$i) {
            $audit->record(AuditAction::Login, $admin->getId());
        }
        self::assertEquals(52, $connection->fetchOne('SELECT COUNT(*) FROM audit_event'));

        $client->loginUser($admin);
        $crawler = $client->request('GET', '/admin/journal');
        self::assertCount(50, $crawler->filter('tbody tr'));
        $client->clickLink('Plus anciens');
        self::assertSelectorTextContains('tbody tr:last-child', 'licence attribuée (licence 7)');
        self::assertSelectorTextContains('tbody tr:last-child', 'compte n° 999 (supprimé)');

        $client->submitForm('Filtrer', ['action' => 'login'], 'GET');
        self::assertSelectorTextContains('.rubric-meta', '51');
        $client->clickLink('Plus anciens');
        self::assertStringContainsString('action=login', $client->getRequest()->getUri());
        $client->request('GET', '/admin/journal?action=inconnue&page=-3&compte=abc');
        self::assertSelectorTextContains('.rubric-meta', '52');
    }

    public function testDeletingAnAccountErasesItsOwnActivityButNotTheAdministratorsActions(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $customer = $this->createUser('client@example.org');
        $id = (int) $customer->getId();
        $audit = $this->service(AuditLog::class);
        $audit->record(AuditAction::Login, $id);
        $audit->record(AuditAction::AccountCreated, $id, $admin->getId());

        $client->loginUser($customer);
        $client->request('GET', '/compte/supprimer');
        $client->submitForm('Supprimer définitivement', ['current_password' => self::PASSWORD, 'confirm' => '1']);
        self::assertResponseRedirects('/login');
        self::assertSame(
            ['account_created', 'account_deleted'],
            $this->service(EntityManagerInterface::class)->getConnection()->fetchFirstColumn('SELECT action FROM audit_event ORDER BY id'),
        );
    }

    private function user(string $email): User
    {
        $this->service(EntityManagerInterface::class)->clear();

        return $this->service(UserRepository::class)->findByEmail($email) ?? self::fail('compte absent : ' . $email);
    }
}
