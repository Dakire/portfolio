<?php

declare(strict_types=1);

namespace Grichard\Portal\Security;

use Grichard\Portal\Entity\User;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;

/**
 * Compte désactivé pendant une session ouverte : la session est coupée à la requête suivante (l'utilisateur est relu en base à
 * chaque requête). Juste après le pare-feu (priorité 8), donc avant tout contrôleur.
 */
final readonly class DisabledUserListener
{
    public function __construct(
        private TokenStorageInterface $tokenStorage,
        private UrlGeneratorInterface $urls,
    ) {}

    #[AsEventListener(event: KernelEvents::REQUEST, priority: 7)]
    public function onRequest(RequestEvent $event): void
    {
        if (!$event->isMainRequest()) {
            return;
        }
        $user = $this->tokenStorage->getToken()?->getUser();
        if (!$user instanceof User || !$user->isDisabled()) {
            return;
        }
        $this->tokenStorage->setToken(null);
        $event->getRequest()->getSession()->invalidate();
        $event->setResponse(new RedirectResponse($this->urls->generate('app_login')));
    }
}
