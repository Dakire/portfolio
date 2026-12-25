<?php

declare(strict_types=1);

namespace Grichard\Portal\Repository;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\SupportTicket;

/** @extends ServiceEntityRepository<SupportMessage> */
final class SupportMessageRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SupportMessage::class);
    }

    /** @return list<SupportMessage> ce que le client peut lire : jamais les notes internes */
    public function visibleToCustomer(SupportTicket $ticket): array
    {
        return $this->findBy(['ticket' => $ticket, 'kind' => [SupportMessage::CUSTOMER, SupportMessage::SUPPORT]], ['id' => 'ASC']);
    }

    /** @return list<SupportMessage> notes internes comprises : administration seulement */
    public function all(SupportTicket $ticket): array
    {
        return $this->findBy(['ticket' => $ticket], ['id' => 'ASC']);
    }
}
