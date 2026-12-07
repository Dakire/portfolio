// Vérificateur de chaîne TLS (P-256) : forme de la réponse de tools.php et rédaction de chaque contrôle (FR/EN).
// tests/unit/tools/tls.test.ts vérifie, en lisant ChainInspector.php, que chaque contrôle du serveur est rédigé.
import type { Lang } from '../../lib/i18n';
import { list, num, str } from '../server/types';
import type { CheckStatus, Described, ServerCheck, ServerReport } from '../server/types';

export interface ChainKey {
  type: 'RSA' | 'EC' | 'EdDSA' | 'other';
  bits: number;
  curve: string | null;
}

export interface ChainCert {
  position: number;
  role: 'leaf' | 'intermediate' | 'root' | 'other';
  subject: string;
  issuer: string;
  selfSigned: boolean;
  key: ChainKey;
  signature: string;
  notBefore: string;
  notAfter: string;
}

export interface TlsReport extends ServerReport {
  host: string;
  ip: string;
  protocol: string | null;
  verdict: 'affected' | 'leaf_p256' | 'ok';
  deadline: string;
  root: { name: string; served: boolean; p256: boolean; known: boolean } | null;
  chain: ChainCert[];
}

type Writer = (d: Record<string, unknown>, status: CheckStatus, lang: Lang) => Described;
const t = (lang: Lang, fr: string, en: string) => (lang === 'fr' ? fr : en);
const D = (title: string, detail = '', fix = ''): Described => ({ title, detail, fix });

/** Date lisible (jour mois année, UTC) à partir d'une date ISO. */
export function formatDate(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Clé décrite en clair : « ECDSA P-256 », « RSA 2048 bits ». */
export function describeKey(key: Partial<ChainKey>, lang: Lang): string {
  if (key.type === 'EC') return `ECDSA ${key.curve ?? '?'}`;
  if (key.type === 'RSA') return `RSA ${num(key.bits)} ${t(lang, 'bits', 'bits')}`;
  if (key.type === 'EdDSA') return 'EdDSA';
  return t(lang, 'type inconnu', 'unknown type');
}

export const WRITERS: Record<string, Writer> = {
  ca_p256: (d, s, l) => {
    const cas = list(d.cas).map(str);
    const via = d.viaRoot ? [t(l, `racine ${str(d.root)}`, `root ${str(d.root)}`)] : [];
    const deadline = formatDate(str(d.deadline) || '2027-03-15T00:00:00Z', l);
    const expiresBefore = Boolean(d.leafExpiresBefore);
    return D(
      s === 'pass'
        ? t(
            l,
            'Aucune autorité P-256 dans la chaîne : rien à faire pour le 15 mars 2027',
            'No P-256 authority in the chain: nothing to do for 15 March 2027',
          )
        : t(
            l,
            'Une autorité à clé P-256 signe cette chaîne : Chrome la bloquera',
            'A P-256 authority signs this chain: Chrome will block it',
          ),
      s === 'pass'
        ? ''
        : [
            [...cas, ...via].join(' · '),
            expiresBefore
              ? t(
                  l,
                  `Ce certificat expire le ${formatDate(str(d.leafNotAfter), l)}, avant l’échéance : c’est son remplaçant qui doit venir d’une autre chaîne.`,
                  `This certificate expires on ${formatDate(str(d.leafNotAfter), l)}, before the deadline: its replacement must come from another chain.`,
                )
              : t(
                  l,
                  `Ce certificat est encore valable le ${deadline} : Chrome affichera une page d’alerte à partir de cette date.`,
                  `This certificate is still valid on ${deadline}: Chrome will show a full-page warning from that date.`,
                ),
          ]
            .filter(Boolean)
            .join(' '),
      t(
        l,
        'Faites réémettre le certificat par une autorité dont aucune clé n’est P-256 (P-384 ou RSA 3072 bits et plus). Si le certificat est géré par l’hébergeur, un CDN ou un service cloud, demandez-lui par écrit quand il change de chaîne.',
        'Have the certificate reissued by an authority with no P-256 key (P-384 or RSA 3072 bits or more). If the certificate is managed by your host, a CDN or a cloud service, ask them in writing when they switch chains.',
      ),
    );
  },
  leaf_key: (d, s, l) => {
    const key = describeKey(
      { type: str(d.type) as ChainKey['type'], bits: num(d.bits), curve: str(d.curve) || null },
      l,
    );
    return D(
      s === 'warn'
        ? t(l, `Clé du certificat du site en ${key}`, `Site certificate key is ${key}`)
        : s === 'info'
          ? t(l, `Clé du certificat du site : ${key}`, `Site certificate key: ${key}`)
          : t(
              l,
              `Clé du certificat du site robuste : ${key}`,
              `Strong site certificate key: ${key}`,
            ),
      s === 'warn'
        ? t(
            l,
            'Pas bloquée par la règle du 15 mars 2027, qui ne vise que les autorités ; mais Chrome conseille déjà de quitter P-256 et pourrait restreindre ces clés avec un préavis plus court.',
            'Not blocked by the 15 March 2027 rule, which only targets authorities; but Chrome already advises moving off P-256 and could restrict these keys at shorter notice.',
          )
        : s === 'info'
          ? t(
              l,
              'Accepté, mais en dessous des 3 072 bits que recommandent Chrome (CNSA 1.0) et Let’s Encrypt.',
              'Accepted, but below the 3,072 bits recommended by Chrome (CNSA 1.0) and Let’s Encrypt.',
            )
          : '',
      t(
        l,
        'Au prochain renouvellement, demandez une clé P-384 ou RSA 3072 (certbot : --key-type ecdsa --elliptic-curve secp384r1 ; acme.sh : --keylength ec-384).',
        'At the next renewal, request a P-384 or RSA 3072 key (certbot: --key-type ecdsa --elliptic-curve secp384r1; acme.sh: --keylength ec-384).',
      ),
    );
  },
  chain_complete: (d, s, l) =>
    D(
      s === 'pass'
        ? t(
            l,
            `Chaîne envoyée : ${num(d.count)} certificat(s)`,
            `Chain sent: ${num(d.count)} certificate(s)`,
          )
        : t(l, 'Certificat intermédiaire absent', 'Intermediate certificate missing'),
      s === 'pass'
        ? ''
        : t(
            l,
            'Le serveur n’envoie que le certificat du site : certains clients ne pourront pas reconstruire la chaîne, et l’outil ne peut pas juger les autorités.',
            'The server only sends the site certificate: some clients won’t be able to rebuild the chain, and the tool cannot assess the authorities.',
          ),
      t(
        l,
        'Installez la chaîne complète (fichier « fullchain » plutôt que « cert ») dans la configuration du serveur.',
        'Install the full chain (the “fullchain” file rather than “cert”) in the server configuration.',
      ),
    ),
  hostname: (d, s, l) =>
    D(
      s === 'pass'
        ? t(l, `Le certificat couvre ${str(d.host)}`, `The certificate covers ${str(d.host)}`)
        : t(
            l,
            `Le certificat ne couvre pas ${str(d.host)}`,
            `The certificate does not cover ${str(d.host)}`,
          ),
      list(d.names).map(str).join(' · '),
      t(
        l,
        'Faites émettre un certificat qui inclut ce nom (ou un joker *.domaine), ou vérifiez que le nom pointe vers le bon serveur.',
        'Get a certificate that includes this name (or a *.domain wildcard), or check that the name points to the right server.',
      ),
    ),
  validity: (d, s, l) =>
    D(
      s === 'pass'
        ? t(
            l,
            `Valable jusqu’au ${formatDate(str(d.notAfter), l)} (${num(d.days)} jours)`,
            `Valid until ${formatDate(str(d.notAfter), l)} (${num(d.days)} days)`,
          )
        : s === 'warn'
          ? t(
              l,
              `Expire dans ${num(d.days)} jour(s), le ${formatDate(str(d.notAfter), l)}`,
              `Expires in ${num(d.days)} day(s), on ${formatDate(str(d.notAfter), l)}`,
            )
          : t(l, 'Certificat expiré ou pas encore valable', 'Certificate expired or not yet valid'),
      s === 'fail' ? `${formatDate(str(d.notBefore), l)} → ${formatDate(str(d.notAfter), l)}` : '',
      t(
        l,
        'Renouvelez le certificat et vérifiez que le renouvellement automatique fonctionne (tâche planifiée, client ACME, alertes).',
        'Renew the certificate and check that automatic renewal works (scheduled task, ACME client, alerts).',
      ),
    ),
  protocol: (d, s, l) =>
    D(
      s === 'info'
        ? t(l, 'Version de TLS non communiquée', 'TLS version not reported')
        : s === 'pass'
          ? t(
              l,
              `Protocole négocié : ${str(d.protocol)}`,
              `Negotiated protocol: ${str(d.protocol)}`,
            )
          : t(l, `Protocole ancien : ${str(d.protocol)}`, `Old protocol: ${str(d.protocol)}`),
      '',
      t(
        l,
        'Désactivez TLS 1.0 et 1.1 ; gardez TLS 1.2 et 1.3.',
        'Disable TLS 1.0 and 1.1; keep TLS 1.2 and 1.3.',
      ),
    ),
};

export function describeCheck(check: ServerCheck, lang: Lang): Described {
  const writer = WRITERS[check.id];
  return writer ? writer(check.data ?? {}, check.status, lang) : D(check.id);
}
