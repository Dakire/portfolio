import { describe, expect, it } from 'vitest';
import {
  BLOCKLISTS,
  checkBlocklists,
  domainTargets,
  listPage,
  listsFor,
  lookupName,
  MANUAL_LISTS,
  MAX_ADDRESSES,
  parseTarget,
  type Blocklist,
  type Target,
} from '../src/dns/blocklists.js';
import { createResolver, DnsUnavailableError, RCODE } from '../src/dns/resolver.js';
import { fakeResolver } from './helpers/fake-dns.js';

const IP: Blocklist = {
  id: 'l',
  name: 'L',
  zone: 'l.test',
  kind: 'ip',
  page: 'https://l.test/{q}',
};
const ip = (value: string): Target => ({ kind: 'ipv4', value, source: 'input' });
const healthy = { '2.0.0.127.l.test': { A: ['127.0.0.2'] } };
const states = async (zones: object[], targets = [ip('8.8.8.8')], lists = [IP]) =>
  (await checkBlocklists({ targets, lists, resolvers: zones.map((z) => fakeResolver(z)) })).map(
    (r) => r.state,
  );

describe('parseTarget', () => {
  it('reconnaît adresses et domaines', () => {
    expect(parseTarget(' [8.8.8.8] ')).toMatchObject({ kind: 'ipv4', value: '8.8.8.8' });
    expect(parseTarget('2606:4700:4700:0:0:0:0:1111')).toMatchObject({
      kind: 'ipv6',
      value: '2606:4700:4700::1111',
    });
    expect(parseTarget('contact@Exemple.fr')).toMatchObject({
      kind: 'domain',
      value: 'exemple.fr',
    });
    expect(parseTarget('127.0.0.2')).toMatchObject({ kind: 'ipv4' });
  });
  it('refuse le vide, le privé, les plages et le reste', () => {
    const error = (s: string) => (parseTarget(s) as { error?: string }).error;
    expect(error('')).toBe('empty');
    expect(error('192.168.1.1')).toBe('private');
    expect(error('127.0.0.1')).toBe('private');
    expect(error('fe80::1')).toBe('private');
    expect(error('8.8.8.0/24')).toBe('range');
    expect(error('999.1.1.1')).toBe('invalid');
    expect(error('bonjour')).toBe('invalid');
  });
});

describe('lookupName', () => {
  it('inverse les octets et les chiffres hexadécimaux (RFC 5782)', () => {
    expect(lookupName('ipv4', '192.0.2.99', 'l.test')).toBe('99.2.0.192.l.test');
    expect(lookupName('ipv6', '2001:db8:1:2:3:4:567:89ab', 'l.test')).toBe(
      'b.a.9.8.7.6.5.0.4.0.0.0.3.0.0.0.2.0.0.0.1.0.0.0.8.b.d.0.1.0.0.2.l.test',
    );
    expect(lookupName('ipv6', '::ffff:7f00:2', 'l.test')).toBe(
      '2.0.0.0.0.0.f.7.f.f.f.f.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.l.test',
    );
    expect(lookupName('ipv6', '2606:4700::', 'l.test')).toMatch(
      /^(0\.){24}0\.0\.7\.4\.6\.0\.6\.2\./,
    );
    expect(lookupName('domain', 'exemple.fr', 'l.test')).toBe('exemple.fr.l.test');
  });
});

describe('checkBlocklists', () => {
  it('distingue listé (avec motif) et absent', async () => {
    const zone = {
      ...healthy,
      '8.8.8.8.l.test': { A: ['127.0.0.4'], TXT: ['Spam reçu, voir https://l.test'] },
    };
    const seen: string[] = [];
    const results = await checkBlocklists({
      targets: [ip('8.8.8.8'), ip('9.9.9.9')],
      lists: [IP],
      resolvers: [fakeResolver(zone)],
      onResult: (r) => seen.push(`${r.target.value} ${r.state}`),
    });
    expect(results.map((r) => [r.state, r.reason])).toEqual([
      ['listed', 'Spam reçu, voir https://l.test'],
      ['clean', ''],
    ]);
    expect(seen).toEqual(['8.8.8.8 listed', '9.9.9.9 clean']);
  });

  it('ne dit jamais « absent » quand la liste ne reconnaît pas son entrée de test', async () => {
    expect(await states([{}])).toEqual(['unknown']); // Spamhaus vu par Google : tout est « inexistant »
  });
  it('ne dit jamais « listé » quand la liste répond la même chose à tout', async () => {
    const all = (code: string) => ({
      '2.0.0.127.l.test': { A: [code] },
      '1.0.0.127.l.test': { A: [code] },
      '8.8.8.8.l.test': { A: [code] },
    });
    expect(await states([all('127.255.255.254')])).toEqual(['unknown']); // Spamhaus vu par Cloudflare
    expect(await states([all('127.0.0.1')])).toEqual(['unknown']); // URIBL
    expect(await states([all('203.0.113.7')])).toEqual(['unknown']); // domaine repris par un tiers
  });
  it('un code d’erreur sur la seule cible n’est pas une inscription', async () => {
    expect(await states([{ ...healthy, '8.8.8.8.l.test': { A: ['127.255.255.255'] } }])).toEqual([
      'unknown',
    ]);
  });
  it('un code descriptif (SPFBL : pas de serveur d’e-mail) n’est ni une inscription ni une absence', async () => {
    const list = { ...IP, neutral: ['127.0.0.4'] };
    const zone = (codes: string[]) => ({ ...healthy, '8.8.8.8.l.test': { A: codes } });
    expect(await states([zone(['127.0.0.4'])], undefined, [list])).toEqual(['neutral']);
    expect(await states([zone(['127.0.0.4', '127.0.0.2'])], undefined, [list])).toEqual(['listed']);
  });
  it('passe au second résolveur si le premier est refusé, avec ses propres contrôles', async () => {
    const listed = { ...healthy, '8.8.8.8.l.test': { A: ['127.0.0.2'] } };
    expect(await states([{}, listed])).toEqual(['listed']);
    expect(await states([{}, {}])).toEqual(['unknown']);
  });
  it('SERVFAIL et panne réseau : sans réponse, sans interrompre les autres listes', async () => {
    const down = createResolver({
      endpoints: [{ name: 'x', url: 'https://x.test' }],
      fetchImpl: () => Promise.reject(new TypeError('réseau')),
    });
    const base = fakeResolver(healthy);
    const servfail = {
      stats: base.stats,
      query: async (name: string, type: 'A') => {
        const r = await base.query(name, type);
        return name.startsWith('8.') ? { ...r, status: RCODE.SERVFAIL } : r;
      },
    };
    for (const resolver of [down, servfail]) {
      const [r] = await checkBlocklists({
        targets: [ip('8.8.8.8')],
        lists: [IP],
        resolvers: [resolver],
      });
      expect(r?.state).toBe('unknown');
    }
  });
  it('une annulation remonte', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      checkBlocklists({ targets: [ip('8.8.8.8')], lists: [IP], signal: controller.signal }),
    ).rejects.toThrow();
  });
  it('n’interroge que les listes adaptées à la cible', async () => {
    const resolver = fakeResolver({});
    await checkBlocklists({
      targets: [{ kind: 'domain', value: 'exemple.fr', source: 'input' }],
      resolvers: [resolver],
    });
    expect(resolver.log.length).toBeGreaterThan(0);
    expect(resolver.log.every((q: string) => /\.dbl\./.test(q))).toBe(true);
    expect(listsFor('ipv6').every((l) => l.ipv6)).toBe(true);
    expect(listsFor('ipv4').length).toBeGreaterThan(listsFor('ipv6').length);
  });
});

describe('domainTargets', () => {
  it('prend les adresses isolées du SPF puis celles des MX, sans doublon', async () => {
    const result = await domainTargets(
      'exemple.fr',
      fakeResolver({
        'exemple.fr': {
          TXT: [
            'autre',
            'v=spf1 ip4:93.184.216.34 ip4:93.184.216.40/32 ip4:10.0.0.1 -ip4:9.9.9.9 -all',
          ],
          MX: ['20 mx2.test.', '10 mx1.test.'],
        },
        'mx1.test': { A: ['93.184.216.34'], AAAA: ['2606:4700:4700::1111'] },
        'mx2.test': { A: ['93.184.216.41'] },
      }),
    );
    expect(result.targets.map((t) => [t.value, t.source, t.host])).toEqual([
      ['exemple.fr', 'input', undefined],
      ['93.184.216.34', 'spf', undefined],
      ['93.184.216.40', 'spf', undefined],
      ['2606:4700:4700::1111', 'mx', 'mx1.test'],
      ['93.184.216.41', 'mx', 'mx2.test'],
    ]);
    expect(result).toMatchObject({ exists: true, skipped: 0, indirect: false });
  });
  it('signale les services et plages du SPF, et ce qui dépasse la limite', async () => {
    const spf = (s: string) =>
      domainTargets('exemple.fr', fakeResolver({ 'exemple.fr': { TXT: [`v=spf1 ${s} ~all`] } }));
    expect((await spf('include:_spf.google.com')).indirect).toBe(true);
    expect(await spf('ip4:93.184.216.0/24')).toMatchObject({ indirect: true, skipped: 0 });
    const many = Array.from({ length: MAX_ADDRESSES + 2 }, (_, i) => `ip4:93.184.216.${i + 1}`);
    const result = await spf(many.join(' '));
    expect(result.targets).toHaveLength(MAX_ADDRESSES + 1);
    expect(result.skipped).toBe(2);
  });
  it('null MX, domaine inexistant, DNS en panne', async () => {
    const nullMx = await domainTargets('a.fr', fakeResolver({ 'a.fr': { MX: ['0 .'] } }));
    expect(nullMx.targets).toHaveLength(1);
    expect((await domainTargets('b.fr', fakeResolver({}))).exists).toBe(false);
    const base = fakeResolver({});
    const broken = {
      stats: base.stats,
      query: async (n: string, t: 'A') => ({ ...(await base.query(n, t)), status: RCODE.SERVFAIL }),
    };
    await expect(domainTargets('c.fr', broken)).rejects.toBeInstanceOf(DnsUnavailableError);
  });
});

it('registre des listes : identifiants uniques, pages en HTTPS, listes fermées exclues', () => {
  expect(new Set(BLOCKLISTS.map((l) => l.id)).size).toBe(BLOCKLISTS.length);
  expect(BLOCKLISTS.every((l) => l.page.startsWith('https://'))).toBe(true);
  expect(BLOCKLISTS.some((l) => /spamhaus|uribl|barracuda|surbl/.test(l.zone))).toBe(false);
  expect(MANUAL_LISTS.map((l) => l.name)).toContain('Spamhaus');
  expect(listPage(BLOCKLISTS[0]!, '2606::1')).toContain('2606%3A%3A1');
});
