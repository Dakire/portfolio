<?php

declare(strict_types=1);

namespace Grichard\Portal\Security;

use Grichard\Portal\Entity\User;
use Symfony\Component\Security\Core\Exception\CustomUserMessageAccountStatusException;
use Symfony\Component\Security\Core\Exception\LockedException;
use Symfony\Component\Security\Core\User\UserCheckerInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * Connexion refusée tant que l'adresse e-mail n'est pas confirmée, ou si un administrateur a désactivé le compte. Contrôle fait APRÈS la vérification du mot de passe : le
 * message particulier ne révèle donc l'existence d'un compte qu'à qui en connaît déjà le mot de passe. Un compte verrouillé, lui,
 * reçoit la réponse d'un mauvais mot de passe : dire « verrouillé » confirmerait à l'attaquant qu'il a trouvé le bon.
 */
final class UserChecker implements UserCheckerInterface
{
    public const UNVERIFIED = 'unverified';
    public const DISABLED = 'disabled';

    public function checkPreAuth(UserInterface $user): void {}

    public function checkPostAuth(UserInterface $user, ?\Symfony\Component\Security\Core\Authentication\Token\TokenInterface $token = null): void
    {
        if ($user instanceof User && $user->isDisabled()) {
            throw new CustomUserMessageAccountStatusException(self::DISABLED);
        }
        if ($user instanceof User && !$user->isVerified()) {
            throw new CustomUserMessageAccountStatusException(self::UNVERIFIED);
        }
        if ($user instanceof User && $user->isLocked()) {
            throw new LockedException(); // devient « identifiants incorrects » (vérifié par tests/AccountLockTest.php)
        }
    }
}
