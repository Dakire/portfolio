<?php

declare(strict_types=1);

namespace Grichard\Portal\Tests;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Repository\UserRepository;
use Grichard\Portal\Security\AccountLock;
use OTPHP\TOTP;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;

/** Verrouillage d'un compte après trop d'essais faux, venus d'adresses IP différentes (la limitation par IP ne les voit pas). */
final class AccountLockTest extends PortalTestCase
{
    private const EMAIL = 'client@example.org';

    private int $emails = 0;

    public function testAttemptsFromManyAddressesLockTheAccountWithoutRevealingIt(): void
    {
        $client = $this->migratedClient();
        $this->createUser(self::EMAIL);
        $this->failTimes($client, 'mauvais mot de passe', AccountLock::MAX_FAILURES - 1);
        self::assertFalse($this->user()->isLocked());
        $this->login($client, 'mauvais mot de passe', 99);
        self::assertSame(1, $this->emails);
        self::assertTrue($this->user()->isLocked());

        // Bon mot de passe pendant le verrou : exactement la réponse d'un mauvais, et le verrou n'est pas prolongé
        $until = $this->user()->getLockedUntil();
        $good = $this->login($client, self::PASSWORD, 100);
        self::assertSame($this->login($client, 'mauvais mot de passe', 101), $good);
        self::assertStringContainsString('Identifiants incorrects', $good);
        self::assertEquals($until, $this->user()->getLockedUntil());

        // Verrou écoulé : connexion normale, compteur remis à zéro
        $this->sql('UPDATE app_user SET locked_until = ?', [new \DateTimeImmutable('-1 minute')->format('Y-m-d H:i:s')]);
        $this->login($client, self::PASSWORD, 102);
        self::assertResponseRedirects('/');
        self::assertNull($this->user()->getLockedUntil());
    }

    public function testASuccessfulLoginResetsTheCountAndUnknownOrPendingAccountsAreIgnored(): void
    {
        $client = $this->migratedClient();
        $this->createUser(self::EMAIL);
        $this->failTimes($client, 'mauvais mot de passe', AccountLock::MAX_FAILURES - 1);
        $this->login($client, self::PASSWORD, 50);
        self::assertResponseRedirects('/');
        $client->request('GET', '/logout');
        $this->login($client, 'mauvais mot de passe', 51);
        self::assertFalse($this->user()->isLocked());

        $this->sql('UPDATE app_user SET verified_at = NULL, failed_logins = 9');
        $this->login($client, 'mauvais mot de passe', 52);
        self::assertFalse($this->user()->isLocked());
        $this->login($client, 'mauvais mot de passe', 53, 'inconnu@example.org');
        self::assertResponseStatusCodeSame(401);
    }

    public function testChoosingANewPasswordOrAnAdministratorLiftsTheLock(): void
    {
        $client = $this->migratedClient();
        $this->createUser(self::EMAIL);
        $this->failTimes($client, 'mauvais mot de passe', AccountLock::MAX_FAILURES);
        self::assertTrue($this->user()->isLocked());
        $raw = $this->service(\Grichard\Portal\Account\TokenService::class)->issue($this->user(), \Grichard\Portal\Entity\UserToken::RESET);
        $client->request('GET', '/reinitialiser/' . $raw);
        $client->submitForm('Enregistrer', ['password' => self::PASSWORD, 'password_confirm' => self::PASSWORD]);
        self::assertResponseRedirects('/login');
        self::assertFalse($this->user()->isLocked());

        $this->sql('UPDATE app_user SET locked_until = ?', [new \DateTimeImmutable('+1 hour')->format('Y-m-d H:i:s')]);
        $client->loginUser($this->createUser('admin@example.org', ['ROLE_ADMIN']));
        $client->request('GET', '/admin/utilisateurs');
        self::assertSelectorTextContains('table', 'verrouillé');
        $client->submitForm('Déverrouiller ' . self::EMAIL);
        self::assertFalse($this->user()->isLocked());
    }

    /** Mot de passe connu de l'attaquant : le redonner ne remet pas à zéro le nombre de codes faux. */
    public function testWrongTwoFactorCodesLockTooEvenWithTheRightPasswordInBetween(): void
    {
        $client = $this->migratedClient();
        $secret = 'JBSWY3DPEHPK3PXP';
        $this->createUser(self::EMAIL)->enableTotp($secret, []);
        $this->service(EntityManagerInterface::class)->flush();
        for ($i = 0; $i < AccountLock::MAX_FAILURES; ++$i) {
            self::assertFalse($this->user()->isLocked(), 'essai ' . $i);
            $this->login($client, self::PASSWORD, 10 + $i);
            self::assertNull($this->user()->getLastLoginAt(), 'mot de passe seul : pas une connexion');
            $this->code($client, 'abcdef');
        }
        self::assertTrue($this->user()->isLocked());

        // Étape du code déjà atteinte avant le verrou : même un code juste est refusé
        $this->code($client, TOTP::createFromSecret($secret)->now());
        $client->request('GET', '/compte');
        self::assertResponseRedirects();
        self::assertNull($this->user()->getLastLoginAt());

        $this->sql('UPDATE app_user SET locked_until = NULL');
        $this->login($client, self::PASSWORD, 60);
        $this->code($client, TOTP::createFromSecret($secret)->now());
        self::assertNotNull($this->user()->getLastLoginAt());
    }

    private function code(KernelBrowser $client, string $code): void
    {
        $client->request('GET', '/2fa');
        $client->submitForm('Valider', ['_auth_code' => $code]);
    }

    private function failTimes(KernelBrowser $client, string $password, int $times): void
    {
        for ($i = 0; $i < $times; ++$i) {
            $this->login($client, $password, $i + 1);
        }
    }

    /** @return string alerte affichée après un refus */
    private function login(KernelBrowser $client, string $password, int $ip, string $email = self::EMAIL): string
    {
        $client->setServerParameter('REMOTE_ADDR', '203.0.113.' . $ip);
        $client->getCookieJar()->clear(); // nouvelle session à chaque essai, comme un attaquant
        $client->request('GET', '/login');
        $client->submitForm('Se connecter', ['_username' => $email, '_password' => $password]);
        $this->emails += \count(self::getMailerMessages());
        if (!str_ends_with((string) $client->getResponse()->headers->get('Location'), '/login')) {
            return '';
        }
        $response = $client->getResponse();
        $alert = $client->request('GET', '/login')->filter('[role=alert]')->text();
        self::assertTrue($response->isRedirect());

        return $alert;
    }

    /** @param list<string> $params */
    private function sql(string $sql, array $params = []): void
    {
        $this->service(EntityManagerInterface::class)->getConnection()->executeStatement($sql, $params);
    }

    private function user(): User
    {
        $this->service(EntityManagerInterface::class)->clear();

        return $this->service(UserRepository::class)->findByEmail(self::EMAIL) ?? self::fail('compte absent');
    }
}
