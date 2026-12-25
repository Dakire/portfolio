<?php

declare(strict_types=1);

namespace Grichard\Portal\Entity;

use Doctrine\ORM\Mapping as ORM;
use Grichard\Portal\Repository\SupportTicketRepository;
use Grichard\Portal\Support\TicketStatus;

/** Demande de support d'un client. Les échanges sont dans SupportMessage ; le statut dit qui doit agir. */
#[ORM\Entity(repositoryClass: SupportTicketRepository::class)]
#[ORM\Table(name: 'support_ticket')]
#[ORM\Index(name: 'idx_support_ticket_user', columns: ['user_id'])]
#[ORM\Index(name: 'idx_support_ticket_status', columns: ['status', 'updated_at'])]
class SupportTicket
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 16, enumType: TicketStatus::class)]
    private TicketStatus $status = TicketStatus::Open;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    /** Dernier message visible du client (une note interne ou un changement de statut n'y touche pas) */
    #[ORM\Column]
    private \DateTimeImmutable $updatedAt;

    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private User $user,
        #[ORM\Column(length: 120)]
        private string $subject,
        /** Produit ou licence concernés, tels qu'ils étaient au moment de la demande ; null : question générale */
        #[ORM\Column(length: 160, nullable: true)]
        private ?string $about = null,
    ) {
        $this->createdAt = $this->updatedAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function getSubject(): string
    {
        return $this->subject;
    }

    public function getAbout(): ?string
    {
        return $this->about;
    }

    public function getStatus(): TicketStatus
    {
        return $this->status;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    public function setStatus(TicketStatus $status): void
    {
        $this->status = $status;
    }

    /** Message du client : la demande est à traiter, même si elle était résolue. */
    public function customerReplied(): void
    {
        $this->status = TicketStatus::Open;
        $this->updatedAt = new \DateTimeImmutable();
    }

    public function supportReplied(bool $resolved): void
    {
        $this->status = $resolved ? TicketStatus::Resolved : TicketStatus::Waiting;
        $this->updatedAt = new \DateTimeImmutable();
    }
}
