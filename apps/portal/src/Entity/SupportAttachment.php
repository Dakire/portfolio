<?php

declare(strict_types=1);

namespace Grichard\Portal\Entity;

use Doctrine\ORM\Mapping as ORM;
use Grichard\Portal\Repository\SupportAttachmentRepository;

/** Fichier joint à un message de support. Le contenu est hors du web, sous un nom aléatoire (Support\Attachments). */
#[ORM\Entity(repositoryClass: SupportAttachmentRepository::class, readOnly: true)]
#[ORM\Table(name: 'support_attachment')]
#[ORM\Index(name: 'idx_support_attachment_message', columns: ['message_id'])]
class SupportAttachment
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    public function __construct(
        #[ORM\ManyToOne]
        #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
        private SupportMessage $message,
        /** Nom d'origine, nettoyé : affiché et proposé au téléchargement, jamais utilisé comme chemin */
        #[ORM\Column(length: 120)]
        private string $name,
        #[ORM\Column(length: 32)]
        private string $storageKey,
        #[ORM\Column]
        private int $size,
    ) {}

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getMessage(): SupportMessage
    {
        return $this->message;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function getStorageKey(): string
    {
        return $this->storageKey;
    }

    public function getSize(): int
    {
        return $this->size;
    }
}
