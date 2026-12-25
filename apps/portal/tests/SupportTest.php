<?php

declare(strict_types=1);

namespace Grichard\Portal\Tests;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Entity\Licence;
use Grichard\Portal\Entity\SupportAttachment;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Repository\SupportTicketRepository;
use Grichard\Portal\Support\Attachments;
use Grichard\Portal\Support\TicketStatus;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\Mime\Email;

/** Demandes de support : échange, notifications des deux côtés, cloisonnement entre clients, notes internes, RGPD. */
final class SupportTest extends PortalTestCase
{
    public function testAConversationNotifiesBothSides(): void
    {
        $client = $this->migratedClient();
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $off = $this->createUser('ancien-admin@example.org', ['ROLE_ADMIN']);
        $off->disable();
        $customer = $this->createUser('client@example.org');
        $licence = new Licence($customer, 'client@example.org', 'standup-slack', 'annuel');
        $em = $this->service(EntityManagerInterface::class);
        $em->persist($licence);
        $em->flush();

        $client->loginUser($customer);
        $client->request('GET', '/support');
        self::assertSelectorTextContains('main', 'Aucune demande');
        $client->clickLink('Nouvelle demande');
        $client->submitForm('Envoyer la demande', [
            'subject' => 'Clé <b>refusée</b>',
            'about' => 'licence-' . $licence->getId(),
            'body' => "Bonjour,\r\nSECRET-DU-CLIENT <script>alert(1)</script>",
        ]);
        self::assertResponseRedirects('/support/1');
        $mail = $this->onlyEmail();
        self::assertSame('admin@example.org', $mail->getTo()[0]->getAddress(), 'administrateur actif seulement');
        self::assertStringContainsString('Nouvelle demande de support n° 1', (string) $mail->getSubject());
        self::assertStringContainsString('http://localhost/admin/support/1', (string) $mail->getTextBody());
        self::assertStringNotContainsString('SECRET-DU-CLIENT', $mail->getTextBody() . $mail->getHtmlBody(), 'le message reste dans l\'espace client');
        $client->followRedirect();
        self::assertSelectorTextContains('h1', 'Clé <b>refusée</b>');
        self::assertSelectorTextContains('.kv', $licence->getKey());
        self::assertSelectorTextContains('.ticket-text', 'SECRET-DU-CLIENT <script>alert(1)</script>');
        self::assertSelectorNotExists('main script');

        $client->loginUser($admin);
        $client->request('GET', '/admin');
        self::assertSelectorTextContains('.kv', '1 demande à traiter');
        $client->request('GET', '/admin/support');
        $client->clickLink('Clé <b>refusée</b>');
        $client->submitForm('Ajouter la note', ['body' => 'NOTE-INTERNE']);
        self::assertResponseRedirects('/admin/support/1');
        self::assertEmailCount(0);
        $client->followRedirect();
        self::assertSelectorTextContains('.ticket-note', 'NOTE-INTERNE');
        self::assertSame(TicketStatus::Open, $this->ticket(1)->getStatus(), 'une note ne change pas le statut');
        $client->submitForm('Envoyer', ['body' => 'Voici la solution.']);
        self::assertResponseRedirects('/admin/support/1');
        $mail = $this->onlyEmail();
        self::assertSame('client@example.org', $mail->getTo()[0]->getAddress());
        self::assertStringContainsString('http://localhost/support/1', (string) $mail->getTextBody());
        self::assertStringNotContainsString('Voici la solution', $mail->getTextBody() . $mail->getHtmlBody());
        self::assertSame(TicketStatus::Waiting, $this->ticket(1)->getStatus());

        $client->loginUser($customer);
        $client->request('GET', '/support/1');
        self::assertSelectorTextContains('.ticket-support', 'Voici la solution.');
        self::assertStringNotContainsString('NOTE-INTERNE', (string) $client->getResponse()->getContent());
        $client->submitForm('Marquer comme résolue');
        self::assertSame(TicketStatus::Resolved, $this->ticket(1)->getStatus());
        $client->followRedirect();
        $client->submitForm('Envoyer', ['body' => 'Finalement non.']);
        self::assertStringContainsString('Réponse du client', (string) $this->onlyEmail()->getSubject());
        self::assertSame(TicketStatus::Open, $this->ticket(1)->getStatus(), 'une réponse rouvre la demande');
    }

    public function testCustomersOnlySeeTheirOwnRequests(): void
    {
        $client = $this->migratedClient();
        $id = $this->newTicket($this->createUser('alice@example.org'))->getId();
        $client->loginUser($this->createUser('bob@example.org'));
        $client->request('GET', '/support');
        self::assertSelectorTextNotContains('main', 'Clé refusée');
        foreach (['/support/' . $id, '/support/' . $id . '/resoudre'] as $url) {
            $client->request('POST', $url, ['body' => 'intrus']);
            self::assertResponseStatusCodeSame(404, $url);
        }
        $client->request('GET', '/support/' . $id);
        self::assertResponseStatusCodeSame(404);
        foreach (['/admin/support', '/admin/support/' . $id] as $url) {
            $client->request('GET', $url);
            self::assertResponseStatusCodeSame(403, $url);
        }
        $client->getCookieJar()->clear();
        $client->request('GET', '/support/' . $id);
        self::assertResponseRedirects('http://localhost/login');
    }

    public function testInvalidMessagesAreRefusedAndTheTextIsKept(): void
    {
        $client = $this->migratedClient();
        $user = $this->createUser('client@example.org');
        $ticket = $this->newTicket($user);
        $client->loginUser($user);
        foreach (['/support/nouvelle', '/support/' . $ticket->getId(), '/support/' . $ticket->getId() . '/resoudre'] as $url) {
            $client->request('POST', $url, ['subject' => 'Sujet', 'body' => 'x', '_token' => 'faux']);
            self::assertResponseStatusCodeSame(403, $url);
        }
        $client->request('GET', '/support/nouvelle');
        $client->submitForm('Envoyer la demande', ['subject' => ' ', 'body' => 'texte gardé']);
        self::assertResponseStatusCodeSame(422);
        self::assertSelectorTextContains('[role=alert]', 'sujet');
        self::assertSelectorTextContains('textarea', 'texte gardé');
        $client->submitForm('Envoyer la demande', ['subject' => 'Sujet', 'body' => str_repeat('é', 5001)]);
        self::assertSelectorTextContains('[role=alert]', '5000');
        self::assertEmailCount(0);

        // 10 messages par heure ; le onzième est refusé sans perdre le texte
        for ($i = 0; $i < 10; ++$i) {
            $client->request('GET', '/support/' . $ticket->getId());
            $client->submitForm('Envoyer', ['body' => "message $i"]);
            self::assertResponseRedirects();
        }
        $client->request('GET', '/support/' . $ticket->getId());
        $client->submitForm('Envoyer', ['body' => 'un de trop']);
        self::assertResponseStatusCodeSame(422);
        self::assertSelectorTextContains('[role=alert]', 'Trop de messages');
        self::assertSelectorTextContains('textarea', 'un de trop');
    }

    public function testTheAdminQueueStatusAndCrossedMessages(): void
    {
        $client = $this->migratedClient();
        $customer = $this->createUser('client@example.org');
        $first = $this->newTicket($customer, 'Première');
        $second = $this->newTicket($customer, 'Seconde');
        $client->loginUser($this->createUser('admin@example.org', ['ROLE_ADMIN']));

        $client->request('GET', '/admin/support/' . $second->getId());
        $client->submitForm('Changer le statut', ['status' => 'resolved']);
        self::assertEmailCount(0);
        $crawler = $client->request('GET', '/admin/support');
        self::assertSame(['Première', 'Seconde'], $crawler->filter('tbody a')->each(static fn($a): string => $a->text()), 'à traiter en tête');
        $crawler = $client->request('GET', '/admin/support?statut=resolved');
        self::assertSame(['Seconde'], $crawler->filter('tbody a')->each(static fn($a): string => $a->text()));

        // Le client écrit pendant que l'administrateur rédige : rien ne part sans relecture
        $crawler = $client->request('GET', '/admin/support/' . $first->getId());
        $em = $this->service(EntityManagerInterface::class);
        $em->persist(new SupportMessage($this->ticket((int) $first->getId()), SupportMessage::CUSTOMER, 'Au fait…'));
        $em->flush();
        $form = $crawler->selectButton('Envoyer et marquer résolue')->form(['body' => 'Réponse prête']);
        $client->submit($form);
        self::assertResponseStatusCodeSame(422);
        self::assertSelectorTextContains('[role=alert]', 'pendant que vous écriviez');
        self::assertSelectorTextContains('#reply', 'Réponse prête');
        self::assertEmailCount(0);
        $client->submitForm('Envoyer et marquer résolue');
        self::assertResponseRedirects();
        self::assertEmailCount(1);
        self::assertSame(TicketStatus::Resolved, $this->ticket((int) $first->getId())->getStatus());

        foreach (['', '/note', '/statut'] as $path) {
            $client->request('POST', '/admin/support/' . $first->getId() . $path, ['body' => 'x', 'status' => 'open', '_token' => 'faux']);
            self::assertResponseStatusCodeSame(403, $path);
        }
    }

    public function testADisabledCustomerIsNotEmailedAndTheAdminIsTold(): void
    {
        $client = $this->migratedClient();
        $customer = $this->createUser('client@example.org');
        $ticket = $this->newTicket($customer);
        $customer->disable();
        $this->service(EntityManagerInterface::class)->flush();
        $client->loginUser($this->createUser('admin@example.org', ['ROLE_ADMIN']));
        $client->request('GET', '/admin/support/' . $ticket->getId());
        $client->submitForm('Envoyer', ['body' => 'Réponse']);
        self::assertEmailCount(0);
        $client->followRedirect();
        self::assertSelectorTextContains('[role=alert]', 'n\'est pas parti');
    }

    public function testExportAndDeletionCoverTheRequests(): void
    {
        $client = $this->migratedClient();
        $customer = $this->createUser('client@example.org');
        $ticket = $this->newTicket($customer);
        $other = $this->newTicket($this->createUser('autre@example.org'));
        $em = $this->service(EntityManagerInterface::class);
        $em->persist(new SupportMessage($ticket, SupportMessage::NOTE, 'NOTE-INTERNE'));
        $em->flush();
        $client->loginUser($customer);
        $client->request('GET', '/compte');
        $client->submitForm('Télécharger mes données (JSON)');
        $json = (string) $client->getResponse()->getContent();
        self::assertStringContainsString('La clé ne marche pas.', $json);
        self::assertStringNotContainsString('NOTE-INTERNE', $json);

        $client->request('GET', '/compte/supprimer');
        $client->submitForm('Supprimer définitivement', ['current_password' => self::PASSWORD, 'confirm' => '1']);
        self::assertResponseRedirects('/login');
        $connection = $this->service(EntityManagerInterface::class)->getConnection();
        self::assertEquals([$other->getId()], $connection->fetchFirstColumn('SELECT id FROM support_ticket'));
        self::assertEquals([$other->getId()], $connection->fetchFirstColumn('SELECT ticket_id FROM support_message'));
    }

    public function testAttachmentsTravelBothWaysAndStayPrivate(): void
    {
        $client = $this->migratedClient();
        $customer = $this->createUser('client@example.org');
        $admin = $this->createUser('admin@example.org', ['ROLE_ADMIN']);
        $client->loginUser($customer);
        $crawler = $client->request('GET', '/support/nouvelle');
        $form = $crawler->selectButton('Envoyer la demande')->form(['subject' => 'Capture', 'body' => 'Voir le fichier.']);
        $png = "\x89PNG\r\n\x1a\ncontenu";
        $client->request('POST', '/support/nouvelle', $form->getPhpValues(), ['files' => [$this->upload('écran.png', $png), $this->upload('../../journal.log', "ligne 1\n")]]);
        self::assertResponseRedirects('/support/1');
        $client->followRedirect();
        self::assertSelectorTextContains('.ticket-files', 'écran.png');
        self::assertSelectorTextContains('.ticket-files', 'journal.log');
        self::assertSelectorTextNotContains('.ticket-files', '..');
        self::assertCount(2, $this->storedFiles());

        $client->clickLink('écran.png');
        self::assertResponseIsSuccessful();
        self::assertSame($png, $client->getInternalResponse()->getContent());
        self::assertResponseHeaderSame('Content-Type', 'application/octet-stream');
        self::assertResponseHeaderSame('X-Content-Type-Options', 'nosniff');
        self::assertStringStartsWith('attachment;', (string) $client->getResponse()->headers->get('Content-Disposition'));

        $client->loginUser($this->createUser('autre@example.org'));
        $client->request('GET', '/support/piece/1');
        self::assertResponseStatusCodeSame(404, 'le fichier d\'un autre client n\'existe pas');

        $client->loginUser($admin);
        $client->request('GET', '/support/piece/1');
        self::assertResponseIsSuccessful();
        $crawler = $client->request('GET', '/admin/support/1');
        $form = $crawler->selectButton('Envoyer')->form(['body' => 'Le guide.']);
        $client->request('POST', '/admin/support/1', $form->getPhpValues(), ['files' => [$this->upload('guide.pdf', '%PDF-1.7 x')]]);
        self::assertResponseRedirects('/admin/support/1');

        $client->loginUser($customer);
        $client->request('GET', '/support/1');
        $client->clickLink('guide.pdf');
        self::assertResponseIsSuccessful();

        $client->request('GET', '/compte');
        $client->submitForm('Télécharger mes données (JSON)');
        self::assertStringContainsString('écran.png', (string) $client->getResponse()->getContent());
        $client->request('GET', '/compte/supprimer');
        $client->submitForm('Supprimer définitivement', ['current_password' => self::PASSWORD, 'confirm' => '1']);
        self::assertResponseRedirects('/login');
        self::assertSame([], $this->storedFiles(), 'fichiers effacés avec le compte');
        self::assertEquals(0, $this->service(EntityManagerInterface::class)->getConnection()->fetchOne('SELECT COUNT(*) FROM support_attachment'));
    }

    public function testDangerousOversizedOrTooManyFilesAreRefused(): void
    {
        $client = $this->migratedClient();
        $customer = $this->createUser('client@example.org');
        $this->newTicket($customer);
        $client->loginUser($customer);
        $form = $client->request('GET', '/support/1')->selectButton('Envoyer')->form(['body' => 'texte gardé']);
        $cases = [
            'page.html' => ['<script>', 'accepté'],
            'dessin.svg' => ['<svg/>', 'accepté'],
            'virus.exe' => ['MZ', 'accepté'],
            'faux.png' => ["MZ\0\0", 'accepté'],
            'faux.txt' => ["MZ\0\0", 'accepté'],
            'vide.txt' => ['', 'accepté'],
            'gros.txt' => [str_repeat('a', Attachments::maxBytes() + 1), 'dépasse'],
        ];
        foreach ($cases as $name => [$content, $message]) {
            $client->request('POST', '/support/1', $form->getPhpValues(), ['files' => [$this->upload($name, $content)]]);
            self::assertResponseStatusCodeSame(422, $name);
            self::assertSelectorTextContains('[role=alert]', $message, $name);
            self::assertSelectorTextContains('[role=alert]', 'joignez-les à nouveau');
            self::assertSelectorTextContains('textarea', 'texte gardé');
        }
        $client->request('POST', '/support/1', $form->getPhpValues(), ['files' => array_map(fn(int $i) => $this->upload("$i.txt", 'x'), range(1, 4))]);
        self::assertSelectorTextContains('[role=alert]', '3 fichiers au plus');

        // Formulaire jeté par PHP (post_max_size) : un message clair, pas « jeton invalide »
        foreach (['/support/1', '/support/nouvelle'] as $url) {
            $client->request('POST', $url, server: ['CONTENT_LENGTH' => '999999999']);
            self::assertResponseStatusCodeSame(422);
            self::assertSelectorTextContains('[role=alert]', 'Envoi trop lourd');
        }

        // Place totale du client atteinte
        $em = $this->service(EntityManagerInterface::class);
        $message = $em->getRepository(SupportMessage::class)->find(1);
        self::assertInstanceOf(SupportMessage::class, $message);
        $em->persist(new SupportAttachment($message, 'ancien.png', str_repeat('a', 32), Attachments::QUOTA_BYTES));
        $em->flush();
        $client->request('POST', '/support/1', $form->getPhpValues(), ['files' => [$this->upload('a.txt', 'x')]]);
        self::assertSelectorTextContains('[role=alert]', '50 Mo au total');
        self::assertSame([], $this->storedFiles());
        self::assertEmailCount(0);
    }

    public function testFileNamesAreCleaned(): void
    {
        self::assertSame('a.png', Attachments::cleanName('C:\\dossier\\a.png'));
        self::assertSame('photogpj.exe', Attachments::cleanName("photo\u{202E}gpj.exe"));
        self::assertSame('fichier', Attachments::cleanName("\0"));
        $long = Attachments::cleanName(str_repeat('é', 300) . '.pdf');
        self::assertSame(120, mb_strlen($long));
        self::assertStringEndsWith('.pdf', $long);
    }

    private function upload(string $name, string $content): UploadedFile
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'piece');
        file_put_contents($path, $content);

        return new UploadedFile($path, $name, test: true);
    }

    /** @return list<string> */
    private function storedFiles(): array
    {
        return glob($_SERVER['PORTAL_VAR_DIR'] . '/attachments/*') ?: [];
    }

    private function newTicket(User $user, string $subject = 'Clé refusée'): SupportTicket
    {
        $em = $this->service(EntityManagerInterface::class);
        $ticket = new SupportTicket($user, $subject);
        $em->persist($ticket);
        $em->persist(new SupportMessage($ticket, SupportMessage::CUSTOMER, 'La clé ne marche pas.'));
        $em->flush();

        return $ticket;
    }

    private function ticket(int $id): SupportTicket
    {
        $this->service(EntityManagerInterface::class)->clear();
        $ticket = $this->service(SupportTicketRepository::class)->find($id);
        self::assertInstanceOf(SupportTicket::class, $ticket);

        return $ticket;
    }

    private function onlyEmail(): Email
    {
        self::assertEmailCount(1);
        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);

        return $email;
    }
}
