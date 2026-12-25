<?php

declare(strict_types=1);

namespace Grichard\Portal\Repository;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Support\TicketStatus;

/** @extends ServiceEntityRepository<SupportTicket> */
final class SupportTicketRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SupportTicket::class);
    }

    /** @return list<SupportTicket> */
    public function forUser(User $user): array
    {
        return $this->findBy(['user' => $user], ['updatedAt' => 'DESC', 'id' => 'DESC']);
    }

    /** @return list<SupportTicket> à traiter d'abord, puis en attente du client, puis résolues ; les plus récentes en tête */
    public function page(?TicketStatus $status, int $page, int $size): array
    {
        $query = $this->createQueryBuilder('t')
            ->addSelect('u')
            ->addSelect('CASE WHEN t.status = :open THEN 0 WHEN t.status = :waiting THEN 1 ELSE 2 END AS HIDDEN rang')
            ->join('t.user', 'u')
            ->setParameter('open', TicketStatus::Open)
            ->setParameter('waiting', TicketStatus::Waiting)
            ->orderBy('rang', 'ASC')
            ->addOrderBy('t.updatedAt', 'DESC')
            ->addOrderBy('t.id', 'DESC')
            ->setFirstResult(($page - 1) * $size)
            ->setMaxResults($size);
        if (null !== $status) {
            $query->andWhere('t.status = :status')->setParameter('status', $status);
        }
        /** @var list<SupportTicket> $tickets */
        $tickets = $query->getQuery()->getResult();

        return $tickets;
    }

    public function countByStatus(?TicketStatus $status = null): int
    {
        return $this->count(null === $status ? [] : ['status' => $status]);
    }

    /** Compte supprimé : ses demandes le sont aussi, messages, notes et pièces jointes compris (les fichiers : Support\Attachments::remove ; SQLite n'applique pas les suppressions en cascade). */
    public function deleteFor(User $user): void
    {
        $connection = $this->getEntityManager()->getConnection();
        $connection->executeStatement('DELETE FROM support_attachment WHERE message_id IN (SELECT m.id FROM support_message m JOIN support_ticket t ON t.id = m.ticket_id WHERE t.user_id = ?)', [$user->getId()]);
        $connection->executeStatement('DELETE FROM support_message WHERE ticket_id IN (SELECT id FROM support_ticket WHERE user_id = ?)', [$user->getId()]);
        $connection->executeStatement('DELETE FROM support_ticket WHERE user_id = ?', [$user->getId()]);
    }
}
