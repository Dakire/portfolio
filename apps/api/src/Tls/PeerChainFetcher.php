<?php

declare(strict_types=1);

namespace Grichard\Api\Tls;

use Grichard\Api\Net\FetchError;

/** Poignée de main TLS avec un serveur (interface : les tests ne contactent aucun serveur). */
interface PeerChainFetcher
{
    /**
     * Se connecte à $ip (déjà validée comme publique), annonce $host en SNI et renvoie la chaîne servie.
     *
     * @throws FetchError connexion impossible, délai dépassé ou poignée de main TLS en échec
     */
    public function fetch(string $host, string $ip, int $port, float $timeout): PeerHandshake;
}
