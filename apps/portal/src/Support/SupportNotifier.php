<?php

declare(strict_types=1);

namespace Grichard\Portal\Support;

use Grichard\Portal\Account\AccountMailer;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Repository\UserRepository;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Notifications des demandes de support : un lien vers la conversation, jamais le texte du message. Le message est déjà
 * enregistré quand elles partent : un envoi raté est journalisé, il ne fait pas échouer la page (le client renverrait son texte).
 */
final readonly class SupportNotifier
{
    public function __construct(
        private AccountMailer $mailer,
        private UserRepository $users,
        private UrlGeneratorInterface $urls,
        #[Autowire(service: 'monolog.logger.portal')]
        private LoggerInterface $logger,
    ) {}

    /** Demande ou réponse d'un client : tous les administrateurs actifs sont prévenus. */
    public function customerWrote(SupportTicket $ticket, bool $new): void
    {
        $link = $this->urls->generate('app_admin_support_show', ['id' => $ticket->getId()], UrlGeneratorInterface::ABSOLUTE_URL);
        foreach ($this->users->activeAdmins() as $admin) {
            $this->attempt($ticket, fn() => $this->mailer->supportRequest($admin, $ticket, $link, $new));
        }
    }

    /** @return bool faux : le client n'a pas pu être prévenu (envoi raté, ou compte désactivé) */
    public function supportReplied(SupportTicket $ticket): bool
    {
        if ($ticket->getUser()->isDisabled()) {
            return false;
        }
        $link = $this->urls->generate('app_support_show', ['id' => $ticket->getId()], UrlGeneratorInterface::ABSOLUTE_URL);

        return $this->attempt($ticket, fn() => $this->mailer->supportReply($ticket, $link));
    }

    /** @param \Closure(): void $send */
    private function attempt(SupportTicket $ticket, \Closure $send): bool
    {
        try {
            $send();

            return true;
        } catch (TransportExceptionInterface $error) {
            $this->logger->error('notification de support non envoyée', ['demande' => $ticket->getId(), 'erreur' => $error::class]);

            return false;
        }
    }
}
