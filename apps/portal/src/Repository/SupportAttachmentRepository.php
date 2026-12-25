<?php

declare(strict_types=1);

namespace Grichard\Portal\Repository;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Grichard\Portal\Entity\SupportAttachment;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\User;

/** @extends ServiceEntityRepository<SupportAttachment> */
final class SupportAttachmentRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, SupportAttachment::class);
    }

    /**
     * @param list<SupportMessage> $messages
     * @return array<int, list<SupportAttachment>> pièces jointes par identifiant de message
     */
    public function byMessage(array $messages): array
    {
        $byMessage = [];
        foreach ($this->findBy(['message' => $messages], ['id' => 'ASC']) as $attachment) {
            $byMessage[(int) $attachment->getMessage()->getId()][] = $attachment;
        }

        return $byMessage;
    }

    /** Place prise par les fichiers qu'un client a envoyés, en octets (ceux du support ne comptent pas). */
    public function bytesSentBy(User $user): int
    {
        return (int) $this->getEntityManager()->getConnection()->fetchOne(
            'SELECT COALESCE(SUM(a.size), 0) FROM support_attachment a
             JOIN support_message m ON m.id = a.message_id JOIN support_ticket t ON t.id = m.ticket_id
             WHERE t.user_id = ? AND m.kind = ?',
            [$user->getId(), SupportMessage::CUSTOMER],
        );
    }

    /** @return list<string> fichiers de toutes les demandes d'un client, à effacer avec son compte */
    public function storageKeysFor(User $user): array
    {
        /** @var list<string> $keys */
        $keys = $this->getEntityManager()->getConnection()->fetchFirstColumn(
            'SELECT a.storage_key FROM support_attachment a
             JOIN support_message m ON m.id = a.message_id JOIN support_ticket t ON t.id = m.ticket_id WHERE t.user_id = ?',
            [$user->getId()],
        );

        return $keys;
    }
}
