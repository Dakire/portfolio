<?php

declare(strict_types=1);

namespace Grichard\Portal\Repository;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\DBAL\Exception\TableNotFoundException;
use Doctrine\Persistence\ManagerRegistry;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Entity\UserToken;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\PasswordUpgraderInterface;

/** @extends ServiceEntityRepository<User> */
class UserRepository extends ServiceEntityRepository implements PasswordUpgraderInterface
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, User::class);
    }

    /**
     * Nombre d'utilisateurs ; 0 aussi tant que la base n'est pas initialisée (table absente ; une
     * panne de la base, elle, remonte : elle ne doit jamais passer pour une première installation).
     *
     * @phpstan-impure
     */
    public function countAll(): int
    {
        try {
            return $this->count([]);
        } catch (TableNotFoundException) {
            return 0;
        }
    }

    public function findByEmail(string $email): ?User
    {
        return $this->findOneBy(['email' => strtolower(trim($email))]);
    }

    /** @return list<User> les plus récents d'abord */
    public function page(int $page, int $size): array
    {
        return $this->findBy([], ['createdAt' => 'DESC', 'id' => 'DESC'], $size, ($page - 1) * $size);
    }

    /**
     * @param list<int> $ids
     * @return array<int, string> adresse par identifiant ; les comptes supprimés n'y sont pas
     */
    public function emailsById(array $ids): array
    {
        $emails = [];
        foreach ($this->findBy(['id' => $ids]) as $user) {
            $emails[(int) $user->getId()] = $user->getEmail();
        }

        return $emails;
    }

    /** Administrateurs qui peuvent se connecter : il doit toujours en rester un. */
    public function countActiveAdmins(): int
    {
        return \count($this->activeAdmins());
    }

    /** @return list<User> */
    public function activeAdmins(): array
    {
        return array_values(array_filter($this->findAll(), static fn(User $u): bool => $u->isAdmin() && !$u->isDisabled()));
    }

    /**
     * Ménage opportuniste (aucune tâche planifiée sur l'hébergement) : comptes jamais vérifiés après 7 jours, sauf s'ils ont un
     * lien encore valable (invitation renvoyée) ou s'ils sont désactivés (les effacer lèverait la désactivation).
     *
     * @return int nombre de comptes supprimés
     */
    public function deleteStaleUnverified(): int
    {
        $limit = new \DateTimeImmutable('-7 days');
        $stale = $this->createQueryBuilder('u')
            ->where('u.verifiedAt IS NULL AND u.disabledAt IS NULL AND u.createdAt < :limit')
            ->andWhere(\sprintf('NOT EXISTS (SELECT t.id FROM %s t WHERE t.user = u AND t.expiresAt > :now)', UserToken::class))
            ->setParameter('limit', $limit)
            ->setParameter('now', new \DateTimeImmutable())
            ->getQuery()
            ->getResult();
        $em = $this->getEntityManager();
        foreach ($stale as $user) {
            \assert($user instanceof User);
            $em->getConnection()->executeStatement('DELETE FROM user_token WHERE user_id = ?', [$user->getId()]);
            $em->getConnection()->executeStatement('DELETE FROM audit_event WHERE subject_id = ? AND actor_id IS NULL', [$user->getId()]);
            $em->remove($user);
        }
        $em->flush();

        return \count($stale);
    }

    public function upgradePassword(PasswordAuthenticatedUserInterface $user, string $newHashedPassword): void
    {
        if (!$user instanceof User) {
            throw new UnsupportedUserException(\sprintf('Instance de "%s" attendue.', User::class));
        }

        $user->setPassword($newHashedPassword);
        $this->getEntityManager()->flush();
    }
}
