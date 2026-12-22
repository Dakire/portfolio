import { describe, expect, it } from 'vitest';
import {
  buildDmarc,
  buildSpf,
  hostLabels,
  NO_MAIL_SPF,
  parseReportAddresses,
  parseSenders,
  reviewMailRecords,
  SENDERS,
  toMechanism,
  txtChunks,
} from '../src/dns/mail-records.js';
import { analyzeDmarcRecord } from '../src/dns/dmarc.js';
import { parseSpf } from '../src/dns/spf.js';
import { fakeResolver } from './helpers/fake-dns.js';

const codes = (list) => list.map((f) => f.code);

describe('saisie des expéditeurs', () => {
  it('reconnaît adresses, plages, domaines et mécanismes complets', () => {
    expect(toMechanism('203.0.113.5')).toBe('ip4:203.0.113.5');
    expect(toMechanism('203.0.113.0/24')).toBe('ip4:203.0.113.0/24');
    expect(toMechanism('2001:db8::/32')).toBe('ip6:2001:db8::/32');
    expect(toMechanism('mx.ovh.com')).toBe('include:mx.ovh.com'); // pas le mécanisme « mx »
    expect(toMechanism('a.example.com')).toBe('include:a.example.com');
    expect(toMechanism('_spf.example.com')).toBe('include:_spf.example.com');
    expect(toMechanism('+a:Mail.example.com')).toBe('a:mail.example.com');
    expect(toMechanism('mx')).toBe('mx');
  });

  it('refuse ce qui casserait ou ouvrirait le SPF', () => {
    for (const bad of [
      '0.0.0.0/0',
      '::/0',
      '203.0.113.5/33',
      '+all',
      '-all',
      'all',
      'ptr',
      '-mx',
      'bonjour',
      'moi@example.com',
      '300.1.1.1',
      'https://example.com',
      'include:',
      'redirect=x.fr',
    ])
      expect(toMechanism(bad), bad).toBeNull();
  });

  it('sépare, dédoublonne et signale les saisies refusées', () => {
    expect(parseSenders('203.0.113.5, mx.ovh.com;\n203.0.113.5 zut')).toEqual({
      terms: ['ip4:203.0.113.5', 'include:mx.ovh.com'],
      invalid: ['zut'],
    });
  });
});

describe('construction', () => {
  it('place les adresses IP devant et termine par all', () => {
    expect(buildSpf(['include:_spf.google.com', 'ip4:203.0.113.5', 'mx'], '~all')).toBe(
      'v=spf1 ip4:203.0.113.5 include:_spf.google.com mx ~all',
    );
    expect(buildSpf([], '-all')).toBeNull();
  });

  it('produit des enregistrements que l’analyseur juge sans erreur', () => {
    const spf = buildSpf(
      SENDERS.map((s) => `include:${s.include}`),
      '-all',
    );
    for (const record of [spf, NO_MAIL_SPF])
      expect(parseSpf(record).findings.filter((f) => f.severity === 'error')).toEqual([]);
    for (const policy of ['none', 'quarantine', 'reject'] as const) {
      const record = buildDmarc({
        policy,
        subdomains: 'reject',
        reports: ['a@example.com', 'b@example.com'],
        test: true,
        strict: true,
      });
      expect(
        analyzeDmarcRecord(record).findings.filter(
          (f) => ['error'].includes(f.severity) || f.code === 'dmarc.unknownTag',
        ),
      ).toEqual([]);
    }
  });

  it('n’écrit que les balises DMARC utiles', () => {
    expect(buildDmarc({ policy: 'none', test: true, subdomains: 'none' })).toBe('v=DMARC1; p=none');
    expect(buildDmarc({ policy: 'reject', test: true, reports: ['d@example.com'] })).toBe(
      'v=DMARC1; p=reject; t=y; rua=mailto:d@example.com',
    );
  });

  it('valide les adresses de rapport', () => {
    expect(parseReportAddresses('d@example.com, mailto:e@example.com zut')).toEqual({
      addresses: ['d@example.com', 'e@example.com'],
      invalid: ['zut'],
    });
  });

  it('donne le nom à saisir, sous-domaine compris', () => {
    expect(hostLabels('')).toEqual({ spf: '@', dmarc: '_dmarc' });
    expect(hostLabels('example.co.uk')).toEqual({ spf: '@', dmarc: '_dmarc' });
    expect(hostLabels('news.example.com')).toEqual({ spf: 'news', dmarc: '_dmarc.news' });
  });

  it('découpe une valeur de plus de 255 caractères sans rien perdre', () => {
    const long = `v=spf1 ${'ip4:203.0.113.5 '.repeat(20)}~all`;
    const parts = [...txtChunks(long).matchAll(/"([^"]*)"/g)].map((m) => m[1]);
    expect(parts.every((p) => p.length <= 255)).toBe(true);
    expect(parts.join('')).toBe(long);
  });
});

describe('contrôle dans le DNS', () => {
  const zone = {
    'example.com': {
      TXT: ['v=spf1 include:_spf.google.com include:old.test ip4:203.0.113.9 -all'],
    },
    '_dmarc.example.com': { TXT: ['v=DMARC1; p=reject'] },
    '_spf.google.com': { TXT: ['v=spf1 include:n1.test include:n2.test ~all'] },
    'n1.test': { TXT: ['v=spf1 a:h.test ~all'] },
    'n2.test': { TXT: ['v=spf1 ip4:203.0.113.0/24 ~all'] },
    'h.test': { A: ['203.0.113.1'] },
  };
  const review = (over = {}, z = zone) =>
    reviewMailRecords({
      domain: 'example.com',
      spf: 'v=spf1 ip4:203.0.113.9 include:_spf.google.com ~all',
      dmarc: 'v=DMARC1; p=none; rua=mailto:d@example.com',
      resolver: fakeResolver(z),
      ...over,
    });

  it('compte les requêtes, include imbriqués compris, et les attribue à chaque expéditeur', async () => {
    const r = await review();
    expect(r.lookups).toBe(4);
    expect(r.costs).toEqual([
      { term: 'ip4:203.0.113.9', lookups: 0 },
      { term: 'include:_spf.google.com', lookups: 4 },
    ]);
  });

  it('signale le remplacement, les expéditeurs oubliés et une politique affaiblie', async () => {
    const r = await review();
    expect(r.lost).toEqual(['include:old.test']);
    expect(codes(r.spf)).toEqual(expect.arrayContaining(['gen.spfReplace', 'gen.spfLost']));
    expect(codes(r.dmarc)).toEqual(expect.arrayContaining(['gen.dmarcReplace', 'gen.dmarcWeaker']));
    expect(r.dmarc.find((f) => f.code === 'dmarc.policyNone')?.severity).toBe('info');
  });

  it('tait les remarques sur les include tiers, garde leurs erreurs', async () => {
    const wide = { ...zone, 'n2.test': { TXT: ['v=spf1 ip4:52.0.0.0/8 ~all'] } };
    expect(codes((await review({}, wide)).spf)).not.toContain('spf.wideRange');
    const { 'n2.test': _, ...broken } = zone;
    expect(codes((await review({}, broken)).spf)).toContain('spf.includeNxdomain');
  });

  it('signale un domaine inconnu, un double SPF, et reconnaît un enregistrement identique', async () => {
    expect(codes((await review({ domain: 'inconnu.test' })).spf)).toContain('gen.noDomain');
    const twice = { ...zone, 'example.com': { TXT: ['v=spf1 mx -all', 'v=spf1 -all'] } };
    expect(codes((await review({}, twice)).spf)).toContain('gen.spfSeveral');
    const same = await review({ spf: zone['example.com'].TXT[0], dmarc: 'v=DMARC1; p=reject' });
    expect(codes(same.spf)).toContain('gen.same');
    expect(codes(same.dmarc)).toContain('gen.same');
    expect(same.lost).toEqual([]);
  });

  it('dépasse la limite de 10 requêtes : erreur', async () => {
    const many = Object.fromEntries(
      Array.from({ length: 11 }, (_, i) => [
        `s${i}.test`,
        { TXT: ['v=spf1 ip4:203.0.113.1 -all'] },
      ]),
    );
    const spf = buildSpf(
      Object.keys(many).map((d) => `include:${d}`),
      '~all',
    );
    const r = await review({ spf }, { ...zone, ...many });
    expect(r.lookups).toBe(11);
    expect(codes(r.spf)).toContain('spf.tooManyLookups');
  });

  it('vérifie l’autorisation d’une adresse de rapport hébergée ailleurs', async () => {
    const dmarc = 'v=DMARC1; p=none; rua=mailto:d@ailleurs.test';
    expect(codes((await review({ dmarc })).dmarc)).toContain('dmarc.externalNotAuthorized');
  });

  it('une panne du DNS n’est pas prise pour une absence d’enregistrement', async () => {
    const down = {
      stats: { queries: 0 },
      query: async (name) => ({
        name,
        qtype: 16,
        status: 2,
        ad: false,
        endpoint: '',
        answers: [],
        authority: [],
      }),
    };
    await expect(review({ resolver: down })).rejects.toThrow();
  });
});
