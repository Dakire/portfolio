// Textes du « Vérificateur P-256 » (FR/EN). La rédaction de chaque contrôle est dans checks.ts.
import { SEO_TOOL } from '../seo/text';

const fr = {
  ui: {
    meta: {
      title: 'Vérifier si un site utilise une chaîne P-256 (Chrome 2027)',
      description:
        'Testez gratuitement si le certificat d’un site dépend d’une autorité ECDSA P-256 que Chrome bloquera le 15 mars 2027 : chaîne, clés, nom, expiration.',
      appDescription:
        'Outil gratuit qui lit la chaîne de certificats servie par un site et signale toute autorité à clé ECDSA P-256, bloquée par Chrome à partir du 15 mars 2027.',
    },
    h1: 'Vérificateur de certificat P-256',
    intro:
      'Saisissez un nom de domaine : l’outil lit la chaîne de certificats que le site envoie et vous dit si une autorité à clé P-256 la signe, ce que Chrome refusera à partir du 15 mars 2027.',
    name: 'Vérificateur P-256',
    card: 'Le certificat d’un site dépend-il d’une autorité ECDSA P-256, bloquée par Chrome le 15 mars 2027 ? Chaîne, clés, nom et expiration.',
    keywords:
      'p256 p-256 secp256r1 ecdsa certificat chrome 2027 autorité de certification intermédiaire chaîne tls vérifier certificat ssl',
    form: {
      ...SEO_TOOL.fr.ui.form,
      url: 'Nom de domaine ou adresse du site',
      urlHint:
        'exemple.fr ou https://www.exemple.fr/ : seul le nom compte, la connexion se fait sur le port 443.',
      urlPlaceholder: 'www.exemple.fr',
      submit: 'Vérifier la chaîne',
      running: 'Lecture du certificat…',
    },
    results: {
      ...SEO_TOOL.fr.ui.results,
      title: 'Rapport',
      analysed: 'Adresse saisie',
      announce: (score: number, toFix: number) =>
        `Vérification terminée : score ${score} sur 100, ${toFix} point(s) à corriger.`,
    },
    severity: SEO_TOOL.fr.ui.severity,
    status: SEO_TOOL.fr.ui.status,
    errors: {
      ...SEO_TOOL.fr.ui.errors,
      empty: 'Saisissez un nom de domaine.',
      tls_error:
        'La connexion sécurisée a échoué : le site ne répond pas en HTTPS sur le port 443, ou refuse TLS 1.2 et 1.3.',
      rate_limited: 'Limite atteinte : 20 vérifications par heure. Réessayez plus tard.',
    } as Record<string, string>,
    chain: {
      title: 'Chaîne envoyée par le serveur',
      connected: (host: string, ip: string, protocol: string) =>
        `Connexion à ${host} (${ip}, port 443), protocole ${protocol}.`,
      position: 'Rang',
      certificate: 'Certificat',
      key: 'Clé',
      issuer: 'Émis par',
      expires: 'Expire le',
      blocked: 'visée par Chrome',
      roles: {
        leaf: 'Site',
        intermediate: 'Intermédiaire',
        root: 'Racine',
        other: 'Autre',
      },
      verdict: {
        affected: {
          title: 'Concerné',
          text: (date: string) =>
            `Une autorité à clé P-256 signe cette chaîne. À partir du ${date}, Chrome affichera une page d’alerte pour tout certificat qui en dépend : faites réémettre le certificat par une autorité P-384 ou RSA.`,
        },
        leaf_p256: {
          title: 'Pas concerné, mais à surveiller',
          text: (date: string) =>
            `Aucune autorité P-256 : la règle du ${date} ne bloque pas ce site. Sa propre clé est P-256, ce qui reste accepté ; Chrome conseille toutefois de passer à P-384 au prochain renouvellement.`,
        },
        ok: {
          title: 'Pas concerné',
          text: (date: string) =>
            `Aucune clé P-256 dans la chaîne servie : la règle de Chrome du ${date} ne touche pas ce certificat.`,
        },
      },
      rootP256: (name: string) =>
        `Racine (non envoyée, reconnue par son nom) : ${name}, à clé P-256. C’est elle qui rend la chaîne concernée.`,
      rootOther: (name: string) =>
        `Le dernier certificat envoyé est émis par ${name}, qui ne fait pas partie des trois racines P-256 du magasin de Chrome.`,
      limit:
        'L’outil juge la chaîne que le serveur envoie. Un navigateur construit sa propre chaîne et peut en choisir une autre (certificat croisé, cache) : en cas de doute, demandez à votre autorité de certification.',
    },
    breadcrumb: { home: 'Accueil', tools: 'Outils' },
    privacy:
      'Le nom saisi est envoyé à grichard.eu, qui ouvre une connexion TLS avec le site, lit les certificats envoyés puis referme la connexion sans rien demander d’autre. Rien n’est conservé : ni le nom, ni les certificats, ni le rapport. Seule une empreinte salée de votre adresse IP est gardée une heure pour limiter les abus.',
    seo: {
      whatTitle: 'Ce que vérifie l’outil',
      what: [
        [
          'Autorités P-256',
          'Chaque certificat d’autorité envoyé par le serveur (intermédiaires, certificats croisés, racine éventuelle) est examiné : une clé ECDSA P-256 (secp256r1) rend la chaîne concernée par la règle de Chrome. La racine, rarement envoyée, est reconnue par le nom de l’émetteur parmi les trois racines P-256 du magasin de Chrome.',
        ],
        [
          'Clé du certificat du site',
          'P-256, P-384, RSA et sa taille : une clé de site P-256 n’est pas bloquée, mais Chrome recommande déjà de la remplacer ; une clé RSA de 2 048 bits est signalée sous le seuil de 3 072 bits.',
        ],
        [
          'Chaîne, nom et dates',
          'Intermédiaire présent, nom de domaine couvert par le certificat (y compris un joker), dates de validité, et version de TLS négociée.',
        ],
      ],
      howTitle: 'Comment l’utiliser',
      how: 'Saisissez le nom de domaine de chaque site public, y compris les sous-domaines servis par un CDN, un hébergeur ou un service SaaS : chacun peut avoir sa propre chaîne. Un site « concerné » doit faire réémettre son certificat par une autre chaîne avant le 15 mars 2027 ; si le certificat est géré par un prestataire, c’est à lui de le faire, mais demandez-lui une date par écrit.',
      faq: [
        [
          'Mon site a un certificat P-256 : sera-t-il bloqué ?',
          'Pas pour cette raison. La règle de Chrome vise la clé des autorités de certification de la chaîne, pas celle du site. Un certificat de site P-256 émis par une autorité P-384 (c’est le cas de Let’s Encrypt) reste accepté ; à l’inverse, un certificat de site P-384 émis par une autorité P-256 sera bloqué.',
        ],
        [
          'Que se passe-t-il le 15 mars 2027 ?',
          'À partir de 00:00 UTC, Chrome 164 et ses versions suivantes refusent les certificats TLS publics dont la chaîne comporte une autorité à clé P-256, quelle que soit leur date d’émission ou d’expiration, avec une page d’alerte plein écran. Google précise que la date pourrait être avancée.',
        ],
        [
          'Firefox est-il concerné ?',
          'Mozilla n’a pas fixé de date. Elle étudie des mesures pour s’éloigner de P-256 dans la PKI du Web et privilégie déjà P-384 dans l’échange de clés quand l’hybride post-quantique n’est pas disponible.',
        ],
        [
          'Mon certificat expire avant le 15 mars 2027 : dois-je agir ?',
          'Oui, pour le suivant : un certificat de 90 jours émis par une autorité P-256 à partir du 15 décembre 2026 sera encore valable à l’échéance. Vérifiez que le renouvellement passe par une autre chaîne, puis relancez l’outil après le renouvellement.',
        ],
        [
          'Pourquoi le résultat peut-il différer de ce que voit mon navigateur ?',
          'L’outil juge la chaîne que le serveur envoie. Le navigateur peut construire un autre chemin (certificat croisé, intermédiaire déjà en cache). C’est rare, mais en cas de doute, la référence est la liste des autorités P-256 publiée par votre autorité de certification.',
        ],
        [
          'Les certificats internes (autorité d’entreprise) sont-ils visés ?',
          'Non : l’annonce de Chrome porte sur les chaînes qui mènent à une racine du Chrome Root Store. Les autorités privées ajoutées par une organisation à son propre magasin ne sont pas concernées par cette règle. L’outil ne teste de toute façon que des sites publics.',
        ],
      ],
    },
    related: 'Voir aussi',
    relatedLinks: [
      'fin-autorites-p256-chrome-mozilla-mars-2027',
      'certificats-tls-duree-de-vie-200-100-47-jours',
    ],
  },
};

const en: typeof fr = {
  ui: {
    meta: {
      title: 'Check if a Site Uses a P-256 Certificate Chain (Chrome 2027)',
      description:
        'Free test: does a site’s certificate depend on an ECDSA P-256 authority that Chrome will block on 15 March 2027? Chain, keys, name and expiry.',
      appDescription:
        'Free tool that reads the certificate chain a site serves and flags any ECDSA P-256 authority, blocked by Chrome from 15 March 2027.',
    },
    h1: 'P-256 certificate checker',
    intro:
      'Enter a domain name: the tool reads the certificate chain the site sends and tells you whether a P-256 authority signs it, which Chrome will reject from 15 March 2027.',
    name: 'P-256 checker',
    card: 'Does a site’s certificate depend on an ECDSA P-256 authority, blocked by Chrome on 15 March 2027? Chain, keys, name and expiry.',
    keywords:
      'p256 p-256 secp256r1 ecdsa certificate chrome 2027 certificate authority intermediate tls chain check ssl certificate',
    form: {
      ...SEO_TOOL.en.ui.form,
      url: 'Domain name or site address',
      urlHint:
        'example.com or https://www.example.com/: only the name matters, the connection uses port 443.',
      urlPlaceholder: 'www.example.com',
      submit: 'Check the chain',
      running: 'Reading the certificate…',
    },
    results: {
      ...SEO_TOOL.en.ui.results,
      title: 'Report',
      analysed: 'Address entered',
      announce: (score: number, toFix: number) =>
        `Check complete: score ${score} out of 100, ${toFix} item(s) to fix.`,
    },
    severity: SEO_TOOL.en.ui.severity,
    status: SEO_TOOL.en.ui.status,
    errors: {
      ...SEO_TOOL.en.ui.errors,
      empty: 'Enter a domain name.',
      tls_error:
        'The secure connection failed: the site does not answer HTTPS on port 443, or refuses TLS 1.2 and 1.3.',
      rate_limited: 'Limit reached: 20 checks per hour. Try again later.',
    },
    chain: {
      title: 'Chain sent by the server',
      connected: (host: string, ip: string, protocol: string) =>
        `Connected to ${host} (${ip}, port 443), protocol ${protocol}.`,
      position: 'Rank',
      certificate: 'Certificate',
      key: 'Key',
      issuer: 'Issued by',
      expires: 'Expires',
      blocked: 'targeted by Chrome',
      roles: {
        leaf: 'Site',
        intermediate: 'Intermediate',
        root: 'Root',
        other: 'Other',
      },
      verdict: {
        affected: {
          title: 'Affected',
          text: (date: string) =>
            `A P-256 authority signs this chain. From ${date}, Chrome will show a full-page warning for any certificate that depends on it: have the certificate reissued by a P-384 or RSA authority.`,
        },
        leaf_p256: {
          title: 'Not affected, but worth watching',
          text: (date: string) =>
            `No P-256 authority: the ${date} rule does not block this site. Its own key is P-256, which is still accepted; Chrome nevertheless advises moving to P-384 at the next renewal.`,
        },
        ok: {
          title: 'Not affected',
          text: (date: string) =>
            `No P-256 key in the served chain: Chrome’s ${date} rule does not affect this certificate.`,
        },
      },
      rootP256: (name: string) =>
        `Root (not sent, recognised by name): ${name}, with a P-256 key. This is what makes the chain affected.`,
      rootOther: (name: string) =>
        `The last certificate sent is issued by ${name}, which is not one of the three P-256 roots in Chrome’s store.`,
      limit:
        'The tool assesses the chain the server sends. A browser builds its own chain and may pick another (cross-certificate, cache): if in doubt, ask your certificate authority.',
    },
    breadcrumb: { home: 'Home', tools: 'Tools' },
    privacy:
      'The name you enter is sent to grichard.eu, which opens a TLS connection to the site, reads the certificates it sends and closes the connection without requesting anything else. Nothing is kept: not the name, the certificates or the report. Only a salted hash of your IP address is kept for an hour to prevent abuse.',
    seo: {
      whatTitle: 'What the tool checks',
      what: [
        [
          'P-256 authorities',
          'Every authority certificate the server sends (intermediates, cross-certificates, any root) is examined: an ECDSA P-256 (secp256r1) key makes the chain subject to Chrome’s rule. The root, rarely sent, is recognised by the issuer name among the three P-256 roots in Chrome’s store.',
        ],
        [
          'Site certificate key',
          'P-256, P-384, RSA and its size: a P-256 site key is not blocked, but Chrome already recommends replacing it; a 2,048-bit RSA key is flagged as below the 3,072-bit threshold.',
        ],
        [
          'Chain, name and dates',
          'Intermediate present, domain name covered by the certificate (wildcards included), validity dates, and negotiated TLS version.',
        ],
      ],
      howTitle: 'How to use it',
      how: 'Enter the domain name of each public site, including subdomains served by a CDN, a host or a SaaS service: each may have its own chain. An “affected” site must have its certificate reissued from another chain before 15 March 2027; if a provider manages the certificate, it is their job, but ask them for a date in writing.',
      faq: [
        [
          'My site has a P-256 certificate: will it be blocked?',
          'Not for that reason. Chrome’s rule targets the key of the certificate authorities in the chain, not the site’s key. A P-256 site certificate issued by a P-384 authority (as Let’s Encrypt does) is still accepted; conversely, a P-384 site certificate issued by a P-256 authority will be blocked.',
        ],
        [
          'What happens on 15 March 2027?',
          'From 00:00 UTC, Chrome 164 and later reject public TLS certificates whose chain includes a P-256 authority, whatever their issue or expiry date, with a full-page warning. Google says the date could be brought forward.',
        ],
        [
          'Is Firefox affected?',
          'Mozilla has not set a date. It is evaluating measures to move the Web PKI away from P-256 and already favours P-384 for key exchange when hybrid post-quantum is unavailable.',
        ],
        [
          'My certificate expires before 15 March 2027: do I need to act?',
          'Yes, for the next one: a 90-day certificate issued by a P-256 authority from 15 December 2026 will still be valid on the deadline. Make sure the renewal goes through another chain, then run the tool again after renewing.',
        ],
        [
          'Why might the result differ from what my browser sees?',
          'The tool assesses the chain the server sends. The browser may build another path (cross-certificate, cached intermediate). It is rare, but if in doubt, the reference is the list of P-256 authorities published by your certificate authority.',
        ],
        [
          'Are internal certificates (enterprise CA) affected?',
          'No: Chrome’s announcement covers chains that lead to a root in the Chrome Root Store. Private authorities an organisation adds to its own store are not covered by this rule. The tool only tests public sites anyway.',
        ],
      ],
    },
    related: 'See also',
    relatedLinks: [
      'fin-autorites-p256-chrome-mozilla-mars-2027',
      'certificats-tls-duree-de-vie-200-100-47-jours',
    ],
  },
};

export const TLS_TOOL = { fr, en };
