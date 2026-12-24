<?php

declare(strict_types=1);

namespace Grichard\Portal\Security;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Account\AccountMailer;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Audit\AuditLog;
use Grichard\Portal\Entity\User;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

/**
 * Verrouillage d'un compte après trop d'essais faux (mot de passe ou code), quelle que soit l'adresse IP : complète la limitation
 * de security.yaml, que des essais répartis sur beaucoup d'adresses contournent. Le verrou bloque les nouvelles connexions, pas
 * les sessions ouvertes, et tombe seul : un tiers ne peut donc pas mettre durablement le titulaire dehors (un nouveau mot de
 * passe choisi par e-mail le lève aussitôt).
 */
final readonly class AccountLock
{
    public const MAX_FAILURES = 10;
    private const DURATION = '+1 hour';

    public function __construct(
        private EntityManagerInterface $entityManager,
        private AuditLog $audit,
        private AccountMailer $mailer,
        #[Autowire(service: 'monolog.logger.portal')]
        private LoggerInterface $logger,
    ) {}

    public function recordFailure(User $user): void
    {
        if ($user->isDisabled() || !$user->isVerified()) {
            return; // ne peut pas se connecter de toute façon
        }
        $now = new \DateTimeImmutable();
        $connection = $this->entityManager->getConnection();
        // Comptage en base, et non par l'entité : des essais simultanés comptent tous
        $connection->executeStatement(
            'UPDATE app_user SET failed_logins = failed_logins + 1 WHERE id = ? AND (locked_until IS NULL OR locked_until <= ?)',
            [$user->getId(), $now],
            [Types::INTEGER, Types::DATETIME_IMMUTABLE],
        );
        $locked = $connection->executeStatement(
            'UPDATE app_user SET failed_logins = 0, locked_until = ? WHERE id = ? AND failed_logins >= ?',
            [$now->modify(self::DURATION), $user->getId(), self::MAX_FAILURES],
            [Types::DATETIME_IMMUTABLE, Types::INTEGER, Types::INTEGER],
        );
        if (0 === $locked) {
            return;
        }
        $this->audit->record(AuditAction::AccountLocked, $user->getId());
        $previous = $user->getLockedUntil(); // valeur d'avant ce verrou
        if (null !== $previous && $previous > $now->modify('-1 day')) {
            return; // attaque qui dure : un e-mail par jour suffit
        }
        try {
            $this->mailer->accountLocked($user);
        } catch (TransportExceptionInterface $exception) {
            $this->logger->error('avis de verrouillage non envoyé', ['user' => $user->getId(), 'erreur' => $exception::class]);
        }
    }
}
