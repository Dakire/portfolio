<?php

declare(strict_types=1);

namespace Grichard\Portal\Repository;

use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Entity\AuditEvent;

/** @extends ServiceEntityRepository<AuditEvent> */
class AuditEventRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, AuditEvent::class);
    }

    /** @return list<AuditEvent> les plus récents d'abord */
    public function page(int $page, int $size, ?AuditAction $action, ?int $subjectId): array
    {
        return $this->findBy($this->criteria($action, $subjectId), ['id' => 'DESC'], $size, ($page - 1) * $size);
    }

    public function countMatching(?AuditAction $action, ?int $subjectId): int
    {
        return $this->count($this->criteria($action, $subjectId));
    }

    /** @return array<string, int|string> */
    private function criteria(?AuditAction $action, ?int $subjectId): array
    {
        return array_filter(['action' => $action?->value, 'subjectId' => $subjectId], static fn(mixed $value): bool => null !== $value);
    }
}
