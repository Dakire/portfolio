<?php

declare(strict_types=1);

namespace Grichard\Api\Tls;

/** Ce qu'une poignée de main TLS a montré : la chaîne envoyée par le serveur (dans l'ordre reçu) et la version négociée. */
final readonly class PeerHandshake
{
    /** @param list<string> $chain certificats au format PEM, le certificat du site en premier */
    public function __construct(
        public array $chain,
        public ?string $protocol,
    ) {}
}
