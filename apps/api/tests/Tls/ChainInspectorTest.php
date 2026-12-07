<?php

declare(strict_types=1);

namespace Grichard\Api\Tests\Tls;

use Grichard\Api\Net\FetchError;
use Grichard\Api\Net\Url;
use Grichard\Api\Tests\Support\FakeResolver;
use Grichard\Api\Tls\ChainInspector;
use Grichard\Api\Tls\PeerChainFetcher;
use Grichard\Api\Tls\PeerHandshake;
use PHPUnit\Framework\TestCase;

/**
 * Chaînes de test (tests/Fixtures/tls, générées une fois, valables dix ans à partir de décembre 2026) :
 * racine « Test Root R2 » en P-384, intermédiaires E1 (P-256) et E2 (P-384), un intermédiaire P-384 émis par une
 * fausse « Amazon Root CA 3 » (même nom que la vraie racine P-256), et des certificats de site pour www.example.com.
 */
final class ChainInspectorTest extends TestCase
{
    private const NOW = 1_796_688_000; // 8 décembre 2026, 00:00 UTC

    /** @var \ArrayObject<int, string> connexions demandées (« hôte ip:port ») */
    private \ArrayObject $calls;

    protected function setUp(): void
    {
        $this->calls = new \ArrayObject();
    }

    private static function pem(string $name): string
    {
        return (string) file_get_contents(__DIR__ . '/../Fixtures/tls/' . $name . '.pem');
    }

    /**
     * @param list<string> $chain noms des fichiers de test
     *
     * @return array<string, mixed>
     */
    private function inspect(array $chain, string $host = 'www.example.com', int $now = self::NOW, ?string $protocol = 'TLSv1.3'): array
    {
        $pems = array_map(self::pem(...), $chain);
        $fetcher = new class ($pems, $protocol, $this->calls) implements PeerChainFetcher {
            /**
             * @param list<string>              $pems
             * @param \ArrayObject<int, string> $calls
             */
            public function __construct(private array $pems, private ?string $protocol, private \ArrayObject $calls) {}

            public function fetch(string $host, string $ip, int $port, float $timeout): PeerHandshake
            {
                $this->calls->append($host . ' ' . $ip . ':' . $port);

                return new PeerHandshake($this->pems, $this->protocol);
            }
        };
        $resolver = new FakeResolver([$host => ['2001:4860:4860::8888', '93.184.215.14']]);

        $report = new ChainInspector($resolver, $fetcher, static fn(): int => $now)->inspect(Url::fromInput($host) ?? throw new \LogicException());
        // Comme le reçoit le site : JSON, contrôles compris.
        $decoded = json_decode((string) json_encode($report), true);
        self::assertIsArray($decoded);

        /** @var array<string, mixed> $decoded */
        return $decoded;
    }

    /** Valeur à un chemin donné d'un tableau imbriqué (null si absente). */
    private static function at(mixed $value, int|string ...$path): mixed
    {
        foreach ($path as $key) {
            $value = \is_array($value) ? ($value[$key] ?? null) : null;
        }

        return $value;
    }

    /** @param array<string, mixed> $report */
    private static function check(array $report, string $id): mixed
    {
        foreach (\is_array($report['checks']) ? $report['checks'] : [] as $check) {
            if ($id === self::at($check, 'id')) {
                return $check;
            }
        }
        self::fail('contrôle absent : ' . $id);
    }

    public function testFlagsAP256IntermediateEvenWithAP256Leaf(): void
    {
        $report = $this->inspect(['leaf-p256-under-p256', 'inter-p256']);

        self::assertSame('affected', $report['verdict']);
        $ca = self::check($report, 'ca_p256');
        self::assertSame('fail', self::at($ca, 'status'));
        self::assertSame(['Test Issuing CA E1'], self::at($ca, 'data', 'cas'));
        self::assertFalse(self::at($ca, 'data', 'viaRoot'));
        self::assertFalse(self::at($ca, 'data', 'leafExpiresBefore'));
        self::assertSame('warn', self::at(self::check($report, 'leaf_key'), 'status'));
        self::assertLessThan(100, $report['score']);
    }

    public function testAP384ChainPasses(): void
    {
        $report = $this->inspect(['leaf-p384-under-p384', 'inter-p384']);

        self::assertSame('ok', $report['verdict']);
        foreach (['ca_p256', 'leaf_key', 'chain_complete', 'hostname', 'validity', 'protocol'] as $id) {
            self::assertSame('pass', self::at(self::check($report, $id), 'status'), $id);
        }
        self::assertSame(100, $report['score']);
        self::assertSame('leaf', self::at($report, 'chain', 0, 'role'));
        self::assertSame('intermediate', self::at($report, 'chain', 1, 'role'));
        self::assertSame(['type' => 'EC', 'bits' => 384, 'curve' => 'P-384'], self::at($report, 'chain', 1, 'key'));
        self::assertNull(self::at($report, 'chain', 0, 'notAfterTs'));
        self::assertSame(['name' => 'Test Root R2', 'served' => false, 'p256' => false, 'known' => false], $report['root']);
    }

    public function testAP256LeafUnderAP384CaIsNotBlocked(): void
    {
        $report = $this->inspect(['leaf-p256-under-p384', 'inter-p384']);

        self::assertSame('leaf_p256', $report['verdict']);
        self::assertSame('pass', self::at(self::check($report, 'ca_p256'), 'status'));
        self::assertSame('warn', self::at(self::check($report, 'leaf_key'), 'status'));
    }

    public function testRecognisesAP256RootThatIsNotServed(): void
    {
        $report = $this->inspect(['leaf-p384-under-amazon', 'inter-under-amazon']);

        $ca = self::check($report, 'ca_p256');
        self::assertSame('fail', self::at($ca, 'status'));
        self::assertSame([], self::at($ca, 'data', 'cas'));
        self::assertTrue(self::at($ca, 'data', 'viaRoot'));
        self::assertSame('Amazon Root CA 3', self::at($ca, 'data', 'root'));
        self::assertSame('affected', $report['verdict']);
    }

    public function testServedRootIsDescribed(): void
    {
        $report = $this->inspect(['leaf-rsa2048-under-p384', 'inter-p384', 'root-p384']);

        self::assertSame(['name' => 'Test Root R2', 'served' => true, 'p256' => false, 'known' => true], $report['root']);
        self::assertSame('root', self::at($report, 'chain', 2, 'role'));
        $leaf = self::check($report, 'leaf_key');
        self::assertSame('info', self::at($leaf, 'status'));
        self::assertSame(['type' => 'RSA', 'bits' => 2048, 'curve' => null], self::at($leaf, 'data'));
    }

    public function testMissingIntermediateAndWrongName(): void
    {
        $report = $this->inspect(['leaf-p384-under-p384'], 'autre.example.org');

        self::assertSame('fail', self::at(self::check($report, 'chain_complete'), 'status'));
        $host = self::check($report, 'hostname');
        self::assertSame('fail', self::at($host, 'status'));
        self::assertSame(['example.com', 'www.example.com'], self::at($host, 'data', 'names'));
    }

    public function testExpiredCertificateAndOldProtocol(): void
    {
        $report = $this->inspect(['leaf-p384-under-p384', 'inter-p384'], now: self::NOW + 11 * 365 * 86400, protocol: 'TLSv1');

        self::assertSame('fail', self::at(self::check($report, 'validity'), 'status'));
        self::assertSame('warn', self::at(self::check($report, 'protocol'), 'status'));
    }

    public function testConnectsToTheIpv4WithSni(): void
    {
        $this->inspect(['leaf-p384-under-p384', 'inter-p384']);

        self::assertSame(['www.example.com 93.184.215.14:443'], $this->calls->getArrayCopy());
    }

    public function testRefusesANameWithAPrivateAddress(): void
    {
        $fetcher = new class implements PeerChainFetcher {
            public function fetch(string $host, string $ip, int $port, float $timeout): PeerHandshake
            {
                throw new \LogicException('aucune connexion ne doit partir');
            }
        };
        $resolver = new FakeResolver(['interne.example.com' => ['93.184.215.14', '10.0.0.5']]);

        $this->expectExceptionObject(new FetchError(FetchError::BLOCKED, 'interne.example.com'));
        new ChainInspector($resolver, $fetcher, static fn(): int => self::NOW)->inspect(Url::fromInput('interne.example.com') ?? throw new \LogicException());
    }

    public function testUnknownNameIsADnsFailure(): void
    {
        $fetcher = new class implements PeerChainFetcher {
            public function fetch(string $host, string $ip, int $port, float $timeout): PeerHandshake
            {
                throw new \LogicException('aucune connexion ne doit partir');
            }
        };

        $this->expectExceptionObject(new FetchError(FetchError::DNS, 'inconnu.example.com'));
        new ChainInspector(new FakeResolver([]), $fetcher, static fn(): int => self::NOW)->inspect(Url::fromInput('inconnu.example.com') ?? throw new \LogicException());
    }
}
