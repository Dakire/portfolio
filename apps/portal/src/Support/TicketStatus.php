<?php

declare(strict_types=1);

namespace Grichard\Portal\Support;

/** Qui doit agir sur une demande de support. La valeur est enregistrée en base : ne jamais la renommer. */
enum TicketStatus: string
{
    /** Le client a écrit en dernier (ou l'administrateur a remis la demande à traiter) */
    case Open = 'open';
    /** Le support a répondu */
    case Waiting = 'waiting';
    case Resolved = 'resolved';

    public function adminLabel(): string
    {
        return match ($this) {
            self::Open => 'à traiter',
            self::Waiting => 'en attente du client',
            self::Resolved => 'résolue',
        };
    }

    public function customerLabel(): string
    {
        return match ($this) {
            self::Open => 'en attente du support',
            self::Waiting => 'réponse reçue',
            self::Resolved => 'résolue',
        };
    }
}
