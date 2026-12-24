<?php

declare(strict_types=1);

namespace Grichard\Portal\Entity;

use Doctrine\ORM\Mapping as ORM;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Repository\AuditEventRepository;

/**
 * Ligne du journal d'audit, écrite par Audit\AuditLog et jamais modifiée. Seulement des identifiants internes, sans clé étrangère :
 * ni adresse e-mail ni adresse IP, et la trace d'une action d'administration survit au compte concerné.
 */
#[ORM\Entity(repositoryClass: AuditEventRepository::class, readOnly: true)]
#[ORM\Table(name: 'audit_event')]
#[ORM\Index(name: 'idx_audit_event_created', columns: ['created_at'])]
#[ORM\Index(name: 'idx_audit_event_subject', columns: ['subject_id'])]
class AuditEvent
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    public function __construct(
        #[ORM\Column(length: 32)]
        private string $action,
        /** Compte concerné */
        #[ORM\Column(nullable: true)]
        private ?int $subjectId = null,
        /** Administrateur qui a agi ; null : le titulaire du compte, ou le système */
        #[ORM\Column(nullable: true)]
        private ?int $actorId = null,
        #[ORM\Column(length: 120, nullable: true)]
        private ?string $detail = null,
    ) {
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getLabel(): string
    {
        return AuditAction::tryFrom($this->action)?->label() ?? $this->action;
    }

    public function getSubjectId(): ?int
    {
        return $this->subjectId;
    }

    public function getActorId(): ?int
    {
        return $this->actorId;
    }

    public function getDetail(): ?string
    {
        return $this->detail;
    }
}
