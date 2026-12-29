import { deflateRawSync, gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  causeOf,
  CSV_COLUMNS,
  parseDmarcReport,
  percent,
  readReports,
  reportsToCsv,
  summarizeReports,
} from '../src/mail/dmarc-report.js';
import { zipEntries } from '../src/unzip.js';
import { readXml } from '../src/xml.js';
import { zipStore } from '../src/zip.js';

const auth = (kind, domain, result) =>
  `<${kind}><domain>${domain}</domain><result>${result}</result></${kind}>`;
const row = ({
  ip = '192.0.2.1',
  count = 1,
  disposition = 'none',
  dkim = 'fail',
  spf = 'fail',
  reason = '',
  raw = '',
} = {}) =>
  `<record><row><source_ip>${ip}</source_ip><count>${count}</count><policy_evaluated><disposition>${disposition}</disposition><dkim>${dkim}</dkim><spf>${spf}</spf>${reason && `<reason><type>${reason}</type></reason>`}</policy_evaluated></row><identifiers><header_from>example.com</header_from></identifiers><auth_results>${raw}</auth_results></record>`;
const report = (
  rows = [row()],
  {
    id = '1',
    org = 'google.com',
    policy = '<p>none</p>',
    begin = 1735689600,
    domain = 'example.com',
  } = {},
) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<feedback><report_metadata><org_name>${org}</org_name><report_id>${id}</report_id><date_range><begin>${begin}</begin><end>${begin + 86399}</end></date_range></report_metadata><policy_published><domain>${domain}</domain>${policy}</policy_published>${rows.join('')}</feedback>`;
const bytes = (x) => new Uint8Array(Buffer.from(x));
const file = (name, data) => ({ name, read: async () => bytes(data) });

/** Archive compressée (deflate), comme celles qu'envoient les destinataires. */
function zipDeflate(name, content, { flags = 0, method = 8, crc } = {}) {
  const stored = Buffer.from(zipStore([{ name, data: content }]));
  const packed = deflateRawSync(Buffer.from(content));
  const n = Buffer.byteLength(name);
  const local = Buffer.from(stored.subarray(0, 30 + n));
  const central = Buffer.from(stored.subarray(30 + n + Buffer.byteLength(content), -22));
  const end = Buffer.from(stored.subarray(-22));
  central.writeUInt16LE(flags, 8);
  central.writeUInt16LE(method, 10);
  if (crc !== undefined) central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(packed.length, 20);
  end.writeUInt32LE(local.length + packed.length, 16);
  return Buffer.concat([local, packed, central, end]);
}
const one = (xml) => summarizeReports([parseDmarcReport(xml)])[0];
const codes = (xml) => one(xml).findings.map((f) => f.code);

describe('lecture XML', () => {
  it('décode entités et CDATA, ignore préfixes et commentaires, refuse le mal formé', () => {
    const tree = readXml('<n:a><b>x &amp; y&#233;<!-- non --></b><c><![CDATA[<z>]]></c></n:a>');
    expect(tree.name).toBe('a');
    expect(tree.children.map((c) => c.text)).toEqual(['x & yé', '<z>']);
    expect(readXml('<a><b></a>')).toBeNull();
  });

  it('ne développe pas les entités déclarées par le document', () => {
    const tree = readXml('<!DOCTYPE a [<!ENTITY z "zzzz">]><a>&z;</a>');
    expect(tree.text).toBe('&z;');
  });
});

describe('fichiers', () => {
  it('lit XML, GZIP, ZIP et une archive de rapports déjà compressés', async () => {
    const zip = zipStore([
      { name: 'a/google.zip', data: bytes(zipDeflate('r.xml', report([row()], { id: 'z' }))) },
      { name: 'yahoo.xml.gz', data: bytes(gzipSync(report([row()], { id: 'g' }))) },
      { name: '__MACOSX/._r.xml', data: 'x' },
    ]);
    const r = await readReports([
      file('tout.zip', zip),
      file('x.xml', report([row()], { id: 'x' })),
    ]);
    expect(r.reports.map((x) => x.id)).toEqual(['z', 'g', 'x']);
    expect(r.problems).toEqual([]);
  });

  it('ne compte un rapport en double qu’une fois', async () => {
    const r = await readReports([file('a.xml', report()), file('b.xml', report())]);
    expect(r.reports).toHaveLength(1);
    expect(r.duplicates).toBe(1);
  });

  it('dit pourquoi un fichier est écarté, sans perdre les autres', async () => {
    const good = zipDeflate('r.xml', report());
    const r = await readReports([
      file('photo.xml', '<html></html>'),
      file('secret.zip', zipDeflate('r.xml', report(), { flags: 1 })),
      file('abime.zip', zipDeflate('r.xml', report(), { crc: 1 })),
      file('coupe.zip', good.subarray(0, 80)),
      file('coupe.gz', gzipSync(report()).subarray(0, 60)),
      file('lzma.zip', zipDeflate('r.xml', report(), { method: 14 })),
      file('ok.zip', good),
    ]);
    expect(r.problems.map((p) => p.code)).toEqual([
      'notDmarc',
      'encrypted',
      'corrupt',
      'corrupt',
      'corrupt',
      'unsupported',
    ]);
    expect(r.reports).toHaveLength(1);
  });

  it('arrête une bombe de décompression, quelle que soit la taille annoncée', async () => {
    const bomb = zipDeflate('r.xml', 'a'.repeat(5_000_000));
    expect(bomb.length).toBeLessThan(20_000);
    const r = await readReports(
      [file('b.zip', bomb), file('b.gz', gzipSync('a'.repeat(5_000_000)))],
      {
        maxUnpacked: 1_000_000,
      },
    );
    expect(r.problems.map((p) => p.code)).toEqual(['tooBig', 'tooBig']);
  });

  it('lit le répertoire malgré un commentaire de fin', () => {
    const zip = Buffer.concat([zipDeflate('r.xml', 'x'), Buffer.from('commentaire')]);
    expect(zipEntries(bytes(zip)).map((e) => e.name)).toEqual(['r.xml']);
  });
});

describe('rapport', () => {
  it('lit les métadonnées, la politique et ses valeurs par défaut', () => {
    const r = parseDmarcReport(report([], { policy: '<p>reject</p><sp>none</sp>' }));
    expect(r).toMatchObject({ org: 'google.com', domain: 'example.com', begin: 1735689600000 });
    expect(r.policy).toEqual({
      p: 'reject',
      sp: 'none',
      adkim: 'r',
      aspf: 'r',
      pct: 100,
      testing: false,
    });
    expect(parseDmarcReport('<feedback></feedback>')).toBeNull();
  });

  it('distingue les causes d’échec', () => {
    const cause = (o) => causeOf(parseDmarcReport(report([row(o)])).records[0]);
    expect(cause({ spf: 'pass' })).toBeNull();
    expect(cause({ reason: 'mailing_list' })).toBe('forwarded');
    expect(
      cause({ raw: auth('dkim', 'mail.example.com', 'fail') + auth('spf', 'list.org', 'pass') }),
    ).toBe('broken');
    expect(cause({ raw: auth('spf', 'sendgrid.net', 'pass') })).toBe('misaligned');
    expect(cause({ raw: auth('spf', 'example.com', 'fail') })).toBe('unauthenticated');
  });

  it('additionne par adresse et par domaine, échecs en tête', () => {
    const list = [
      report([
        row({ count: 90, dkim: 'pass', spf: 'pass', raw: auth('dkim', 'example.com', 'pass') }),
        row({ ip: '198.51.100.7', count: 10, raw: auth('dkim', 'sendgrid.net', 'pass') }),
      ]),
      report([row({ count: 5, spf: 'pass' })], { id: '2', org: 'Yahoo', begin: 1735776000 }),
      report([row({ count: 1 })], { id: '3', domain: 'example.org' }),
    ].map(parseDmarcReport);
    const [main, other] = summarizeReports(list);
    expect(other).toMatchObject({ domain: 'example.org', total: 1, pass: 0 });
    expect(main).toMatchObject({ total: 105, pass: 95, dkim: 90, spf: 95, begin: 1735689600000 });
    expect(main.end).toBe((1735776000 + 86399) * 1000);
    expect(main.sources.map((s) => [s.ip, s.count, s.cause, s.sender])).toEqual([
      ['198.51.100.7', 10, 'misaligned', 'SendGrid'],
      ['192.0.2.1', 95, null, null],
    ]);
    expect(main.reporters.map((r) => r.org)).toEqual(['google.com', 'Yahoo']);
  });

  it('conseille selon la politique et les échecs', () => {
    const good = row({ count: 100, dkim: 'pass', spf: 'pass' });
    const foreign = row({ count: 20, disposition: 'reject', raw: auth('spf', 'mta.net', 'pass') });
    expect(codes(report([good]))).toEqual(['readyQuarantine', 'allPass']);
    expect(codes(report([good, row({ count: 50 })]))).toEqual([
      'unauthenticated',
      'readyQuarantine',
    ]);
    expect(codes(report([good, foreign]))).toContain('stayNone');
    const strict = { policy: '<p>reject</p><sp>none</sp><testing>y</testing>' };
    expect(codes(report([good, foreign], strict))).toEqual([
      'blocked',
      'misaligned',
      'subdomainsOpen',
      'partial',
      'policyReject',
    ]);
    expect(codes(report([row({ count: 3, spf: 'pass' })]))).toContain('noDkim');
    expect(codes(report([]))).toEqual([]);
  });

  it('n’arrondit jamais à 100 %', () => {
    expect(percent(99999, 100000)).toBe(99.9);
    expect(percent(1, 1)).toBe(100);
    expect(percent(0, 0)).toBe(0);
  });

  it('exporte en CSV sans formule active', () => {
    const labels = Object.fromEntries(CSV_COLUMNS.map((c) => [c, c]));
    const csv = reportsToCsv(
      [parseDmarcReport(report([row({ count: 2 })], { org: '=1+1;x' }))],
      labels,
      ';',
    );
    expect(csv.split('\r\n')[1]).toBe(
      `example.com;"'=1+1;x";2025-01-01 00:00;2025-01-01 23:59;192.0.2.1;2;fail;fail;fail;none;example.com;;;`,
    );
  });
});
