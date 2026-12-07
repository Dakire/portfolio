<?php

declare(strict_types=1);

namespace Grichard\Api\Tls;

use Grichard\Api\Net\FetchError;

/**
 * Poignée de main TLS par les flux de PHP (extension openssl). La connexion vise l'IP déjà validée (pas de seconde
 * résolution DNS, donc pas de rebinding) ; le nom n'est utilisé que pour le SNI.
 *
 * La vérification de la chaîne est volontairement désactivée : l'outil doit pouvoir décrire une chaîne expirée ou
 * incomplète. Aucune donnée applicative n'est envoyée : la connexion est fermée juste après la poignée de main.
 */
final class StreamPeerChainFetcher implements PeerChainFetcher
{
    public function fetch(string $host, string $ip, int $port, float $timeout): PeerHandshake
    {
        if (!\function_exists('openssl_x509_export')) {
            throw new FetchError(FetchError::UNAVAILABLE, 'extension openssl absente');
        }
        $context = stream_context_create(['ssl' => [
            'peer_name' => $host,
            'SNI_enabled' => true,
            'verify_peer' => false,
            'verify_peer_name' => false,
            'allow_self_signed' => true,
            'capture_peer_cert_chain' => true,
            'crypto_method' => STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT,
        ]]);
        $target = str_contains($ip, ':') ? '[' . $ip . ']' : $ip;
        $start = microtime(true);
        $socket = @stream_socket_client('tcp://' . $target . ':' . $port, $errno, $errstr, $timeout, STREAM_CLIENT_CONNECT, $context);
        if (false === $socket) {
            throw new FetchError(microtime(true) - $start >= $timeout - 0.05 ? FetchError::TIMEOUT : FetchError::CONNECTION, (string) $errno);
        }
        try {
            $left = max(1.0, $timeout - (microtime(true) - $start));
            stream_set_timeout($socket, (int) ceil($left));
            $ok = @stream_socket_enable_crypto($socket, true);
            if (true !== $ok) {
                $meta = stream_get_meta_data($socket);
                throw new FetchError($meta['timed_out'] ? FetchError::TIMEOUT : FetchError::TLS);
            }
            $meta = stream_get_meta_data($socket);
            $protocol = isset($meta['crypto']) ? $meta['crypto']['protocol'] : null;
            $ssl = stream_context_get_options($context)['ssl'] ?? null;
            $raw = \is_array($ssl) ? ($ssl['peer_certificate_chain'] ?? null) : null;
            $chain = [];
            foreach (\is_array($raw) ? $raw : [] as $certificate) {
                if ($certificate instanceof \OpenSSLCertificate && openssl_x509_export($certificate, $pem) && \is_string($pem)) {
                    $chain[] = $pem;
                }
            }
            if ([] === $chain) {
                throw new FetchError(FetchError::TLS, 'chaîne vide');
            }

            return new PeerHandshake($chain, $protocol);
        } finally {
            fclose($socket);
        }
    }
}
