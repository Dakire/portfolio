// Rapport fictif de démonstration : domaine et adresses réservés à la documentation (RFC 2606 et 5737).
interface Row {
  ip: string;
  count: number;
  dkim: [string, string] | null;
  spf: [string, string];
  aligned: [boolean, boolean];
  reason?: string;
}
const ROWS: Row[] = [
  {
    ip: '192.0.2.10',
    count: 1240,
    dkim: ['example.com', 'pass'],
    spf: ['example.com', 'pass'],
    aligned: [true, true],
  },
  {
    ip: '198.51.100.24',
    count: 86,
    dkim: ['sendgrid.net', 'pass'],
    spf: ['sendgrid.net', 'pass'],
    aligned: [false, false],
  },
  {
    ip: '203.0.113.77',
    count: 41,
    dkim: null,
    spf: ['example.com', 'fail'],
    aligned: [false, false],
  },
  {
    ip: '198.51.100.90',
    count: 6,
    dkim: ['example.com', 'fail'],
    spf: ['lists.example.org', 'pass'],
    aligned: [false, false],
    reason: 'mailing_list',
  },
];

const word = (ok: boolean) => (ok ? 'pass' : 'fail');

/** Rapport de la veille, pour que les dates restent crédibles. */
export function sampleReport(): File {
  const end = Math.floor(Date.now() / 86_400_000) * 86_400 - 1;
  const rows = ROWS.map(
    ({ ip, count, dkim, spf, aligned, reason }) =>
      `<record><row><source_ip>${ip}</source_ip><count>${count}</count><policy_evaluated><disposition>none</disposition><dkim>${word(aligned[0])}</dkim><spf>${word(aligned[1])}</spf>${reason ? `<reason><type>${reason}</type></reason>` : ''}</policy_evaluated></row><identifiers><header_from>example.com</header_from></identifiers><auth_results>${dkim ? `<dkim><domain>${dkim[0]}</domain><result>${dkim[1]}</result></dkim>` : ''}<spf><domain>${spf[0]}</domain><result>${spf[1]}</result></spf></auth_results></record>`,
  );
  return new File(
    [
      `<?xml version="1.0"?><feedback><report_metadata><org_name>mail.example.net</org_name><report_id>demo</report_id><date_range><begin>${end - 86_399}</begin><end>${end}</end></date_range></report_metadata><policy_published><domain>example.com</domain><p>none</p></policy_published>${rows.join('')}</feedback>`,
    ],
    'example.net!example.com.xml',
    { type: 'text/xml' },
  );
}
