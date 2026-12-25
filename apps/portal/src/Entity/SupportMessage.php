<?php

declare(strict_types=1);

namespace Grichard\Portal\Entity;

use Doctrine\ORM\Mapping as ORM;
use Grichard\Portal\Repository\SupportMessageRepository;

/** Message d'une demande de support : du client, du support, ou note interne que le client ne voit jamais. */
#[ORM\Entity(repositoryClass: SupportMessageRepository::class, readOnly: true)]
#[ORM\Table(name: 'support_message')]
#[ORM\Index(name: 'idx_support_message_ticket', columns: ['ticket_id'])]
class SupportMessage
{
    public const CUSTOMER = 'customer';
    public const SUPPORT = 'support';
    public const NOTE = 'note';

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    /** @param self::CUSTOMER|self::SUPPORT|self::NOTE $kind */
    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private SupportTicket $ticket,
        #[ORM\Column(length: 16)]
        private string $kind,
        #[ORM\Column(type: 'text')]
        private string $body,
    ) {
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getTicket(): SupportTicket
    {
        return $this->ticket;
    }

    public function getKind(): string
    {
        return $this->kind;
    }

    public function getBody(): string
    {
        return $this->body;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
