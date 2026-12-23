<?php

declare(strict_types=1);

namespace Grichard\Portal\Tests;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Account\TokenService;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Entity\UserToken;
use Grichard\Portal\Repository\UserRepository;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Component\Mime\Email;

/** Gestion des utilisateurs par un administrateur : invitation, désactivation (sessions et liens compris), réactivation. */
final class AdminUserTest extends PortalTestCase
{
    private const PAGE = '/admin/utilisateurs';

    public function testOnlyAdministratorsReachThePageAndCsrfProtectsEveryAction(): void
    {
        $client = $this->migratedClient();
        $customer = $this->createUser('client@example.org');
        $other = $this->createUser('autre@example.org');
        $client->loginUser($customer);
        $client->request('GET', self::PAGE);
        self::assertResponseStatusCodeSame(403);
        $client->request('POST', self::PAGE . '/' . $other->getId() . '/desactiver');
        self::assertResponseStatusCodeSame(403);

        $client->loginUser($this->createUser('admin@example.org', ['ROLE_ADMIN']));
        foreach (['', '/' . $other->getId() . '/desactiver', '/' . $other->getId() . '/reactiver', '/' . $other->getId() . '/inviter'] as $path) {
            $client->request('POST', self::PAGE . $path, ['email' => 'x@example.org', '_token' => 'faux']);
            self::assertResponseStatusCodeSame(403, $path);
        }
        self::assertFalse($this->user('autre@example.org')->isDisabled());
        self::assertSame(3, $this->service(UserRepository::class)->count([]));
    }

    public function testInvitedUserChoosesThePasswordAndTheLinkWorksOnce(): void
    {
        $client = $this->migratedClient();
        $client->loginUser($this->createUser('admin@example.org', ['ROLE_ADMIN']));
        $client->request('GET', self::PAGE);
        $client->submitForm('Envoyer l\'invitation', ['email' => 'Invite@Example.org']);
        self::assertResponseRedirects(self::PAGE);
        self::assertEmailCount(1);
        $link = $this->invitationLink();
        $client->followRedirect();
        self::assertSelectorTextContains('[role=status]', 'Invitation envoyée à invite@example.org');
        self::assertSelectorTextContains('table', 'en attente');
        self::assertFalse($this->user('invite@example.org')->isAdmin());

        // Même adresse une seconde fois : refus
        $client->submitForm('Envoyer l\'invitation', ['email' => 'invite@example.org']);
        self::assertResponseStatusCodeSame(422);
        self::assertSelectorTextContains('[role=alert]', 'déjà un compte');

        $client->request('GET', '/logout');
        $client->request('GET', $link);
        self::assertSelectorTextContains('h1', 'Activer votre compte');
        $client->submitForm('Activer mon compte', ['password' => 'court', 'password_confirm' => 'court']);
        self::assertResponseStatusCodeSame(422);
        $client->submitForm('Activer mon compte', ['password' => self::PASSWORD, 'password_confirm' => self::PASSWORD]);
        self::assertResponseRedirects('/login');
        $client->request('GET', $link);
        self::assertResponseStatusCodeSame(410);
        $this->login($client, 'invite@example.org');
        self::assertResponseRedirects('/');
    }

    public function testAnInvitationLinkIsNotAResetLink(): void
    {
        $client = $this->migratedClient();
        $raw = $this->service(TokenService::class)->issue($this->createUser('a@example.org', verified: false), UserToken::INVITE);
        $client->request('GET', '/reinitialiser/' . $raw);
        self::assertResponseStatusCodeSame(410);
        $client->request('GET', '/invitation/' . $raw);
        self::assertResponseIsSuccessful();
    }

    public function testDisablingClosesTheOpenSessionAndEveryWayBackIn(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $customer = $this->createUser('client@example.org');
        $reset = $this->service(TokenService::class)->issue($customer, UserToken::RESET);

        $client->loginUser($customer);
        $client->request('GET', '/compte');
        self::assertResponseIsSuccessful();
        $customerCookies = $client->getCookieJar()->all();

        $client->getCookieJar()->clear();
        $client->loginUser($admin);
        $client->request('GET', self::PAGE);
        $client->submitForm('Désactiver client@example.org');
        self::assertResponseRedirects(self::PAGE);
        $client->followRedirect();
        self::assertSelectorTextContains('table', 'désactivé');

        // La session déjà ouverte du client est coupée à la requête suivante
        $client->getCookieJar()->clear();
        foreach ($customerCookies as $cookie) {
            $client->getCookieJar()->set($cookie);
        }
        $client->request('GET', '/compte');
        self::assertResponseRedirects('/login');
        $client->request('GET', '/compte');
        self::assertResponseRedirects('http://localhost/login');

        // Mot de passe correct : refus expliqué ; mauvais mot de passe : réponse habituelle, rien n'est révélé
        $this->login($client, 'client@example.org');
        self::assertSelectorTextContains('[role=alert]', 'Compte désactivé');
        $this->login($client, 'client@example.org', 'mauvais mot de passe');
        self::assertSelectorTextContains('[role=alert]', 'Connexion refusée');

        // Lien déjà envoyé et nouvelle demande : sans effet
        $client->request('GET', '/reinitialiser/' . $reset);
        self::assertResponseStatusCodeSame(410);
        $client->request('GET', '/mot-de-passe-oublie');
        $client->submitForm('Envoyer le lien', ['email' => 'client@example.org']);
        self::assertSelectorTextContains('main', 'Consultez votre messagerie');
        self::assertEmailCount(0);

        // Réactivation : même mot de passe
        $client->loginUser($this->user('admin@example.org'));
        $client->request('GET', self::PAGE);
        $client->submitForm('Réactiver client@example.org');
        $client->request('GET', '/logout');
        $this->login($client, 'client@example.org');
        self::assertResponseRedirects('/');
    }

    public function testAnAdministratorCannotDisableThemselvesAndADisabledOneDoesNotCount(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $this->createUser('second@example.org', ['ROLE_ADMIN']);
        $client->loginUser($admin);
        $crawler = $client->request('GET', self::PAGE);
        self::assertStringContainsString('votre compte', $crawler->filter('table')->text());
        self::assertCount(0, $crawler->filter('form[action$="/' . $admin->getId() . '/desactiver"]'));

        // Requête forgée avec un jeton valable (écrit dans la session) : le serveur refuse aussi
        $session = $client->getRequest()->getSession();
        $session->set('_csrf/admin_user_disable_' . $admin->getId(), 'jeton-valable');
        $session->save();
        $client->request('POST', self::PAGE . '/' . $admin->getId() . '/desactiver', ['_token' => 'jeton-valable']);
        self::assertResponseRedirects(self::PAGE);
        $client->followRedirect();
        self::assertSelectorTextContains('[role=alert]', 'votre propre compte');
        self::assertFalse($this->user('admin@example.org')->isDisabled());

        $client->submitForm('Désactiver second@example.org');
        self::assertTrue($this->user('second@example.org')->isDisabled());
        self::assertSame(1, $this->service(UserRepository::class)->countActiveAdmins());

        $client->request('GET', '/compte/supprimer');
        $client->submitForm('Supprimer définitivement', ['current_password' => self::PASSWORD, 'confirm' => '1']);
        self::assertSelectorTextContains('[role=alert]', 'dernier administrateur');
    }

    public function testCleanupKeepsDisabledAccountsAndPendingInvitations(): void
    {
        $this->migratedClient();
        $disabled = $this->createUser('bloque@example.org', verified: false);
        $disabled->disable();
        $this->createUser('oublie@example.org', verified: false);
        $invited = $this->createUser('invite@example.org', verified: false);
        $em = $this->service(EntityManagerInterface::class);
        $em->flush();
        $this->service(TokenService::class)->issue($invited, UserToken::INVITE);
        $em->getConnection()->executeStatement('UPDATE app_user SET created_at = ?', [new \DateTimeImmutable('-8 days')->format('Y-m-d H:i:s')]);
        $em->clear();

        self::assertSame(1, $this->service(UserRepository::class)->deleteStaleUnverified());
        self::assertNull($this->service(UserRepository::class)->findByEmail('oublie@example.org'));
    }

    private function user(string $email): User
    {
        $this->service(EntityManagerInterface::class)->clear();

        return $this->service(UserRepository::class)->findByEmail($email) ?? self::fail('compte absent : ' . $email);
    }

    private function login(KernelBrowser $client, string $email, string $password = self::PASSWORD): void
    {
        $client->request('GET', '/login');
        $client->submitForm('Se connecter', ['_username' => $email, '_password' => $password]);
        if (str_ends_with((string) $client->getResponse()->headers->get('Location'), '/login')) {
            $client->followRedirect();
        }
    }

    private function invitationLink(): string
    {
        $message = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $message);
        preg_match('#https?://\S+(/invitation/\S+)#', (string) $message->getTextBody(), $match);

        return $match[1] ?? self::fail('lien d\'invitation absent de l\'e-mail');
    }
}
