<?php

declare(strict_types=1);

namespace Grichard\Portal\Account;

use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Entity\User;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;
use Twig\Environment;

/**
 * E-mails du compte : une version mise en forme (templates/email/*.html.twig) et la même en texte brut (*.txt.twig), sans
 * image, ressource distante ni suivi. Expéditeur et transport viennent de
 * private/portal.php (mail_from, mailer_dsn) ; sur l'hébergement, le transport par défaut est la fonction mail() de PHP.
 */
final readonly class AccountMailer
{
    public function __construct(
        private MailerInterface $mailer,
        private Environment $twig,
        #[Autowire('%env(PORTAL_MAIL_FROM)%')]
        private string $from,
    ) {}

    public function verification(User $user, string $link): void
    {
        $this->send($user, 'Confirmez votre adresse e-mail', 'verify', ['link' => $link]);
    }

    /** Inscription demandée avec une adresse déjà enregistrée : on prévient le titulaire au lieu de le révéler à l'écran. */
    public function alreadyRegistered(User $user, string $loginLink, string $resetLink): void
    {
        $this->send($user, 'Vous avez déjà un compte', 'already_registered', [
            'login_link' => $loginLink,
            'reset_link' => $resetLink,
        ]);
    }

    public function passwordReset(User $user, string $link): void
    {
        $this->send($user, 'Réinitialiser votre mot de passe', 'reset', ['link' => $link]);
    }

    /** Compte créé par un administrateur : le destinataire choisit lui-même son mot de passe. */
    public function invitation(User $user, string $link): void
    {
        $this->send($user, 'Votre accès à l\'espace client', 'invitation', ['link' => $link]);
    }

    public function passwordChanged(User $user): void
    {
        $this->send($user, 'Votre mot de passe a été modifié', 'password_changed', []);
    }

    public function accountLocked(User $user): void
    {
        $this->send($user, 'Connexion bloquée pendant une heure', 'account_locked', []);
    }

    /** Un client a écrit : prévient un administrateur. Le texte du message reste dans l'espace client. */
    public function supportRequest(User $admin, SupportTicket $ticket, string $link, bool $new): void
    {
        $subject = \sprintf($new ? 'Nouvelle demande de support n° %d' : 'Réponse du client, demande n° %d', $ticket->getId());
        $this->send($admin, $subject, 'support_request', ['link' => $link, 'ticket' => $ticket, 'new' => $new]);
    }

    /** Le support a répondu : prévient le client. */
    public function supportReply(SupportTicket $ticket, string $link): void
    {
        $this->send($ticket->getUser(), \sprintf('Réponse à votre demande n° %d', $ticket->getId()), 'support_reply', ['link' => $link, 'ticket' => $ticket]);
    }

    /** @param array<string, mixed> $context */
    private function send(User $user, string $subject, string $template, array $context): void
    {
        $context += ['email' => $user->getEmail()];
        $this->mailer->send(
            new Email()
                ->from(Address::create($this->from))
                ->to($user->getEmail())
                ->subject($subject . ' | grichard.eu')
                ->text($this->twig->render('email/' . $template . '.txt.twig', $context))
                ->html($this->twig->render('email/' . $template . '.html.twig', $context)),
        );
    }
}
