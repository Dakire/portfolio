<?php

declare(strict_types=1);

namespace Grichard\Portal\Security;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Audit\AuditLog;
use Grichard\Portal\Entity\User;
use Psr\Log\LoggerInterface;
use Scheb\TwoFactorBundle\Security\Authentication\Token\TwoFactorTokenInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\BadCredentialsException;
use Symfony\Component\Security\Http\Authenticator\Passport\Badge\UserBadge;
use Symfony\Component\Security\Http\Event\LoginFailureEvent;
use Symfony\Component\Security\Http\Event\LoginSuccessEvent;

/**
 * Journal des connexions. Jamais d'e-mail ni d'adresse IP en clair : un identifiant interne pour les réussites, une empreinte
 * courte de l'identifiant saisi pour les échecs (assez pour repérer une attaque sur un compte, pas pour le retrouver).
 */
final readonly class LoginSubscriber
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private AuditLog $audit,
        private AccountLock $lock,
        #[Autowire(service: 'monolog.logger.portal')]
        private LoggerInterface $logger,
    ) {}

    #[AsEventListener]
    public function onSuccess(LoginSuccessEvent $event): void
    {
        $user = $event->getUser();
        if (!$user instanceof User || $event->getAuthenticatedToken() instanceof TwoFactorTokenInterface) {
            return; // mot de passe accepté mais code encore attendu : ni connexion, ni remise à zéro des essais faux
        }
        $user->recordLogin();
        $this->entityManager->flush();
        $this->audit->record(AuditAction::Login, $user->getId());
    }

    #[AsEventListener]
    public function onFailure(LoginFailureEvent $event): void
    {
        $identifier = (string) $event->getRequest()->request->get('_username', '');
        $this->logger->warning('connexion refusée', [
            'identifiant' => substr(hash('sha256', strtolower($identifier)), 0, 12),
            'raison' => new \ReflectionClass($event->getException())->getShortName(),
        ]);
        $user = $this->attackedUser($event);
        if (null !== $user) {
            $this->lock->recordFailure($user);
        }
    }

    /** Compte visé par un mot de passe ou un code faux ; null si rien n'a été comparé (limite atteinte, jeton CSRF, compte inconnu ou verrouillé). */
    private function attackedUser(LoginFailureEvent $event): ?User
    {
        $exception = $event->getException();
        $badge = $event->getPassport()?->getBadge(UserBadge::class);
        if (!$exception instanceof BadCredentialsException || null !== $exception->getPrevious() || !$badge instanceof UserBadge) {
            return null;
        }
        try {
            $user = $badge->getUser();
        } catch (AuthenticationException) {
            return null;
        }

        return $user instanceof User ? $user : null;
    }
}
