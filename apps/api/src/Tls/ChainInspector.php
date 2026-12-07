<?php

declare(strict_types=1);

namespace Grichard\Api\Tls;

use Closure;
use Grichard\Api\Net\FetchError;
use Grichard\Api\Net\IpPolicy;
use Grichard\Api\Net\Resolver;
use Grichard\Api\Net\Url;
use Grichard\Api\Seo\Check;

/**
 * Vérificateur de chaîne TLS, centré sur la fin de confiance de Chrome envers les autorités à clé ECDSA P-256
 * (annonce du Chrome Root Program du 3 décembre 2026, effective le 15 mars 2027 à 00:00 UTC, Chrome 164 et suivants).
 *
 * La règle vise la clé de toute autorité de la chaîne (intermédiaire, certificat croisé ou racine), pas la clé du
 * certificat du site. La racine n'est en général pas envoyée par le serveur : elle est reconnue par le nom de
 * l'émetteur du dernier certificat reçu, parmi les trois racines P-256 du Chrome Root Store.
 *
 * Limite assumée : le navigateur construit sa propre chaîne et peut en choisir une autre que celle servie.
 */
final class ChainInspector
{
    /** Date d'effet de la règle de Chrome (UTC). */
    public const DEADLINE = '2027-03-15T00:00:00Z';

    /** Racines du Chrome Root Store dont la clé est P-256 (nom commun ou unité d'organisation de leur sujet). */
    public const P256_ROOTS = ['Amazon Root CA 3', 'GlobalSign ECC Root CA - R4', 'e-Szigno Root CA 2017'];

    private const CURVES = [
        'prime256v1' => 'P-256', 'secp256r1' => 'P-256',
        'secp384r1' => 'P-384', 'secp521r1' => 'P-521',
    ];

    /** @var list<Check> */
    private array $checks = [];

    /** @param Closure(): int $clock horodatage Unix courant */
    public function __construct(
        private readonly Resolver $resolver,
        private readonly PeerChainFetcher $fetcher,
        private readonly Closure $clock,
        private readonly float $timeout = 10.0,
    ) {}

    /** @return array<string, mixed> */
    public function inspect(Url $url): array
    {
        if (!\function_exists('openssl_x509_parse')) {
            throw new FetchError(FetchError::UNAVAILABLE, 'extension openssl absente');
        }
        $this->checks = [];
        $ip = $this->publicIp($url->host);
        $handshake = $this->fetcher->fetch($url->host, $ip, 443, $this->timeout);

        $chain = [];
        foreach ($handshake->chain as $position => $pem) {
            $chain[] = self::describe($pem, $position);
        }
        if ([] === $chain) {
            throw new FetchError(FetchError::TLS, 'chaîne illisible');
        }
        $leaf = $chain[0];
        $last = $chain[\count($chain) - 1];
        $root = self::root($last);
        $now = ($this->clock)();
        $deadline = (int) strtotime(self::DEADLINE);

        // 1. Règle de Chrome : une autorité P-256 dans la chaîne (servie ou racine reconnue).
        $p256Cas = [];
        foreach (\array_slice($chain, 1) as $cert) {
            if ('P-256' === $cert['key']['curve']) {
                $p256Cas[] = $cert['subject'];
            }
        }
        if (1 === \count($chain) && $leaf['selfSigned'] && 'P-256' === $leaf['key']['curve']) {
            $p256Cas[] = $leaf['subject'];
        }
        $viaRoot = null !== $root && $root['p256'];
        $affected = [] !== $p256Cas || $viaRoot;
        $this->add('ca_p256', 'chrome', Check::CRITICAL, $affected ? Check::FAIL : Check::PASS, [
            'cas' => $p256Cas,
            'root' => $root['name'] ?? null,
            'viaRoot' => $viaRoot,
            'deadline' => self::DEADLINE,
            'leafNotAfter' => $leaf['notAfter'],
            'leafExpiresBefore' => $leaf['notAfterTs'] < $deadline,
        ]);

        // 2. Clé du certificat du site : non visée aujourd'hui, mais Chrome recommande de quitter P-256.
        $key = $leaf['key'];
        $leafStatus = match (true) {
            'P-256' === $key['curve'] => Check::WARN,
            'RSA' === $key['type'] && $key['bits'] < 3072 => Check::INFO,
            default => Check::PASS,
        };
        $this->add('leaf_key', 'chrome', Check::IMPORTANT, $leafStatus, ['type' => $key['type'], 'bits' => $key['bits'], 'curve' => $key['curve']]);

        // 3. Chaîne complète : un certificat seul (non auto-signé) signifie que l'intermédiaire n'est pas envoyé.
        $incomplete = 1 === \count($chain) && !$leaf['selfSigned'];
        $this->add('chain_complete', 'chain', Check::IMPORTANT, $incomplete ? Check::FAIL : Check::PASS, ['count' => \count($chain)]);

        // 4. Nom couvert par le certificat.
        $names = $leaf['names'];
        $this->add('hostname', 'chain', Check::CRITICAL, self::matches($url->host, $names) ? Check::PASS : Check::FAIL, ['host' => $url->host, 'names' => \array_slice($names, 0, 20)]);

        // 5. Validité dans le temps.
        $days = (int) floor(($leaf['notAfterTs'] - $now) / 86400);
        $validity = match (true) {
            $leaf['notBeforeTs'] > $now, $leaf['notAfterTs'] <= $now => Check::FAIL,
            $days < 14 => Check::WARN,
            default => Check::PASS,
        };
        $this->add('validity', 'chain', Check::CRITICAL, $validity, ['notBefore' => $leaf['notBefore'], 'notAfter' => $leaf['notAfter'], 'days' => $days]);

        // 6. Version de TLS négociée.
        $protocol = $handshake->protocol;
        $this->add('protocol', 'chain', Check::MINOR, null === $protocol ? Check::INFO : (\in_array($protocol, ['TLSv1.3', 'TLSv1.2'], true) ? Check::PASS : Check::WARN), ['protocol' => $protocol]);

        return [
            'url' => $url->toString(),
            'host' => $url->host,
            'ip' => $ip,
            'protocol' => $protocol,
            'verdict' => $affected ? 'affected' : ('P-256' === $key['curve'] ? 'leaf_p256' : 'ok'),
            'deadline' => self::DEADLINE,
            'root' => $root,
            'chain' => array_map(static fn(array $c): array => array_diff_key($c, ['notBeforeTs' => 0, 'notAfterTs' => 0, 'names' => 0]), $chain),
            'score' => $this->score(),
            'summary' => $this->summary(),
            'checks' => $this->checks,
        ];
    }

    /** Première adresse publique du nom ; refus si une seule des adresses n'est pas publique (comme SafeHttpClient). */
    private function publicIp(string $host): string
    {
        $ips = $this->resolver->resolve($host);
        if ([] === $ips) {
            throw new FetchError(FetchError::DNS, $host);
        }
        foreach ($ips as $ip) {
            if (!IpPolicy::isPublic($ip)) {
                throw new FetchError(FetchError::BLOCKED, $host);
            }
        }
        // IPv4 d'abord : l'hébergement n'a pas toujours de route IPv6.
        usort($ips, static fn(string $a, string $b): int => (int) str_contains($a, ':') <=> (int) str_contains($b, ':'));

        return $ips[0];
    }

    /**
     * @return array{position: int, role: string, subject: string, issuer: string, selfSigned: bool, key: array{type: string, bits: int, curve: ?string}, signature: string, notBefore: string, notAfter: string, notBeforeTs: int, notAfterTs: int, names: list<string>, issuerNames: list<string>}
     */
    private static function describe(string $pem, int $position): array
    {
        $info = openssl_x509_parse($pem);
        $public = openssl_pkey_get_public($pem);
        $details = false !== $public ? openssl_pkey_get_details($public) : false;
        if (false === $info || false === $details) {
            throw new FetchError(FetchError::TLS, 'certificat illisible');
        }
        $subject = \is_array($info['subject'] ?? null) ? $info['subject'] : [];
        $issuer = \is_array($info['issuer'] ?? null) ? $info['issuer'] : [];
        $extensions = \is_array($info['extensions'] ?? null) ? $info['extensions'] : [];
        $isCa = str_contains(self::text($extensions['basicConstraints'] ?? ''), 'CA:TRUE');
        $selfSigned = $subject === $issuer;

        $type = match ($details['type'] ?? null) {
            OPENSSL_KEYTYPE_RSA => 'RSA',
            OPENSSL_KEYTYPE_EC => 'EC',
            default => 'other',
        };
        $curveName = \is_array($details['ec'] ?? null) ? self::text($details['ec']['curve_name'] ?? '') : '';
        $curve = 'EC' === $type ? (self::CURVES[$curveName] ?? ('' === $curveName ? null : $curveName)) : null;
        $bits = \is_int($details['bits'] ?? null) ? $details['bits'] : 0;
        if ('other' === $type && preg_match('/ED25519|ED448/i', self::text($info['signatureTypeSN'] ?? ''))) {
            $type = 'EdDSA';
        }

        $notBefore = \is_int($info['validFrom_time_t'] ?? null) ? $info['validFrom_time_t'] : 0;
        $notAfter = \is_int($info['validTo_time_t'] ?? null) ? $info['validTo_time_t'] : 0;
        $names = [];
        foreach (explode(',', self::text($extensions['subjectAltName'] ?? '')) as $entry) {
            $entry = trim($entry);
            if (str_starts_with($entry, 'DNS:')) {
                $names[] = strtolower(substr($entry, 4));
            } elseif (str_starts_with($entry, 'IP Address:')) {
                $names[] = strtolower(substr($entry, 11));
            }
        }

        return [
            'position' => $position,
            'role' => 0 === $position ? 'leaf' : ($selfSigned ? 'root' : ($isCa ? 'intermediate' : 'other')),
            'subject' => self::name($subject),
            'issuer' => self::name($issuer),
            'selfSigned' => $selfSigned,
            'key' => ['type' => $type, 'bits' => $bits, 'curve' => $curve],
            'signature' => self::text($info['signatureTypeSN'] ?? ''),
            'notBefore' => gmdate('Y-m-d\TH:i:s\Z', $notBefore),
            'notAfter' => gmdate('Y-m-d\TH:i:s\Z', $notAfter),
            'notBeforeTs' => $notBefore,
            'notAfterTs' => $notAfter,
            'names' => $names,
            'issuerNames' => self::names($issuer),
        ];
    }

    /**
     * Racine présumée : le dernier certificat s'il est auto-signé, sinon son émetteur (reconnu par son nom).
     *
     * @param array{selfSigned: bool, subject: string, issuer: string, key: array{type: string, bits: int, curve: ?string}, issuerNames: list<string>} $last
     *
     * @return array{name: string, served: bool, p256: bool, known: bool}|null
     */
    private static function root(array $last): ?array
    {
        if ($last['selfSigned']) {
            return ['name' => $last['subject'], 'served' => true, 'p256' => 'P-256' === $last['key']['curve'], 'known' => true];
        }
        foreach ($last['issuerNames'] as $candidate) {
            if (\in_array($candidate, self::P256_ROOTS, true)) {
                return ['name' => $candidate, 'served' => false, 'p256' => true, 'known' => true];
            }
        }

        return '' === $last['issuer'] ? null : ['name' => $last['issuer'], 'served' => false, 'p256' => false, 'known' => false];
    }

    /** @param list<string> $names */
    private static function matches(string $host, array $names): bool
    {
        foreach ($names as $name) {
            if ($name === $host) {
                return true;
            }
            // Joker : une seule étiquette, jamais sur une IP.
            if (str_starts_with($name, '*.') && false === filter_var($host, FILTER_VALIDATE_IP)) {
                $dot = strpos($host, '.');
                if (false !== $dot && substr($host, $dot) === substr($name, 1)) {
                    return true;
                }
            }
        }

        return false;
    }

    /** @param array<mixed> $dn */
    private static function name(array $dn): string
    {
        foreach (['CN', 'OU', 'O'] as $field) {
            $value = self::text($dn[$field] ?? '');
            if ('' !== $value) {
                return $value;
            }
        }

        return '';
    }

    /**
     * @param array<mixed> $dn
     *
     * @return list<string>
     */
    private static function names(array $dn): array
    {
        $out = [];
        foreach (['CN', 'OU'] as $field) {
            $value = $dn[$field] ?? null;
            foreach (\is_array($value) ? $value : [$value] as $item) {
                $text = self::text($item);
                if ('' !== $text) {
                    $out[] = $text;
                }
            }
        }

        return $out;
    }

    private static function text(mixed $value): string
    {
        if (\is_array($value)) {
            $value = reset($value);
        }

        return \is_scalar($value) ? (string) $value : '';
    }

    private function score(): int
    {
        $earned = 0.0;
        $total = 0;
        foreach ($this->checks as $check) {
            if (Check::INFO === $check->status) {
                continue;
            }
            $total += $check->weight();
            $earned += match ($check->status) {
                Check::PASS => $check->weight(),
                Check::WARN => $check->weight() / 2,
                default => 0,
            };
        }

        return 0 === $total ? 0 : (int) round(100 * $earned / $total);
    }

    /** @return array<string, int> */
    private function summary(): array
    {
        $summary = ['critical' => 0, 'important' => 0, 'info' => 0, 'passed' => 0];
        foreach ($this->checks as $check) {
            if (Check::PASS === $check->status) {
                ++$summary['passed'];
            } elseif (Check::INFO !== $check->status) {
                ++$summary[$check->severity];
            }
        }

        return $summary;
    }

    /** @param array<string, mixed> $data */
    private function add(string $id, string $category, string $severity, string $status, array $data = []): void
    {
        $this->checks[] = new Check($id, $category, $severity, $status, $data);
    }
}
