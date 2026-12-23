<?php

declare(strict_types=1);

namespace Grichard\Portal\Controller;

use Grichard\Portal\Security\UserChecker;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Core\Exception\CustomUserMessageAccountStatusException;
use Symfony\Component\Security\Http\Authentication\AuthenticationUtils;

final class SecurityController extends AbstractController
{
    #[Route('/login', name: 'app_login', methods: ['GET', 'POST'])]
    public function login(AuthenticationUtils $authenticationUtils): Response
    {
        if ($this->getUser() instanceof \Symfony\Component\Security\Core\User\UserInterface) {
            return $this->redirectToRoute('app_home');
        }

        $error = $authenticationUtils->getLastAuthenticationError();
        // Signalé seulement après un mot de passe correct (Security\UserChecker) : adresse non confirmée, compte désactivé
        $status = $error instanceof CustomUserMessageAccountStatusException ? $error->getMessageKey() : null;

        return $this->render('security/login.html.twig', [
            'last_username' => $authenticationUtils->getLastUsername(),
            // Un seul message pour « inconnu » et « mauvais mot de passe » : ne pas révéler quels comptes existent.
            'error' => null !== $error,
            'unverified' => UserChecker::UNVERIFIED === $status,
            'disabled' => UserChecker::DISABLED === $status,
        ], new Response(status: null !== $error ? Response::HTTP_UNAUTHORIZED : Response::HTTP_OK));
    }

    #[Route('/logout', name: 'app_logout', methods: ['GET'])]
    public function logout(): never
    {
        throw new \LogicException('Intercepté par le pare-feu (security.yaml).');
    }
}
