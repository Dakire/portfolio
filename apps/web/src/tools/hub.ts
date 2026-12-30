// Page « Outils » (liste des outils) et libellés communs à toutes les pages d'outil (FR/EN).
export const HUB = {
  fr: {
    meta: {
      title: 'Outils en ligne pour techniciens IT : DNS, e-mail, réseau',
      description:
        "Outils gratuits pour techniciens IT : DNS Lookup (SPF, DKIM, DMARC), propagation DNS, en-têtes d'e-mail, calculatrice réseau, fichiers ICS, audit SEO.",
    },
    h1: 'Outils pour techniciens IT',
    intro:
      "Des outils pratiques, gratuits et sans inscription, nés de problèmes que j'ai rencontrés en support et en administration.",
    open: "Ouvrir l'outil",
    breadcrumb: { home: 'Accueil', tools: 'Outils' },
    privacyTitle: 'Confidentialité',
    privacy: 'Rien de ce que vous saisissez n’est conservé.',
    privacyLink: 'Le détail, outil par outil',
    schemaName: 'Outils pour techniciens IT',
    groupsLabel: 'Catégories d’outils',
    tasksTitle: 'Besoins fréquents',
    tasksMeta: 'aller droit à l’outil',
    filterLabel: 'Rechercher un outil',
    filterHint: 'Un mot suffit : spam, calendrier, masque, JWT, mot de passe…',
    filterNone:
      'Aucun outil ne correspond. Essayez un mot plus court, ou écrivez-moi : l’outil qui vous manque existera peut-être bientôt.',
    filterOne: '1 outil',
    filterMany: '{n} outils',
    local: 'dans votre navigateur',
    server: 'via le serveur du site',
    resolvers: 'depuis votre navigateur, via des résolveurs DNS publics',
    measured: 'depuis votre navigateur, vers les serveurs mesurés',
  },
  en: {
    meta: {
      title: 'Online tools for IT technicians: DNS, email, networking',
      description:
        'Free tools for IT technicians: DNS Lookup (SPF, DKIM, DMARC), DNS propagation, email headers, subnet calculator, ICS files and SEO audit.',
    },
    h1: 'Tools for IT technicians',
    intro:
      'Practical tools, free and without sign-up, born from problems I ran into in support and administration.',
    open: 'Open the tool',
    breadcrumb: { home: 'Home', tools: 'Tools' },
    privacyTitle: 'Privacy',
    privacy: 'Nothing you type is kept.',
    privacyLink: 'The details, tool by tool',
    schemaName: 'Tools for IT technicians',
    groupsLabel: 'Tool categories',
    tasksTitle: 'Common needs',
    tasksMeta: 'straight to the tool',
    filterLabel: 'Search for a tool',
    filterHint: 'One word is enough: spam, calendar, subnet, JWT, password…',
    filterNone:
      'No tool matches. Try a shorter word, or write to me: the tool you need may exist soon.',
    filterOne: '1 tool',
    filterMany: '{n} tools',
    local: 'in your browser',
    server: 'through the site’s server',
    resolvers: 'from your browser, through public DNS resolvers',
    measured: 'from your browser, to the measured servers',
  },
};

/** Catégories de la page « Outils » : chaque outil du registre figure dans un seul groupe (vérifié par tests/unit/tool-groups.test.ts). */
export const TOOL_GROUPS = [
  {
    id: 'dns-email',
    tools: ['dns', 'propagation', 'email-headers', 'mail-records', 'dmarc-report', 'blocklist'],
    fr: {
      title: 'DNS et messagerie',
      text: 'Lire une zone, suivre une modification, écrire SPF et DMARC, lire les rapports DMARC, chercher une adresse sur les listes noires, comprendre pourquoi un e-mail arrive en spam.',
    },
    en: {
      title: 'DNS and email',
      text: 'Read a zone, follow a change, write SPF and DMARC, read DMARC reports, look up an address on blocklists, understand why an email lands in spam.',
    },
  },
  {
    id: 'web',
    tools: ['seo', 'sitemap', 'tls'],
    fr: {
      title: 'Sites web et SEO',
      text: 'Auditer une page ou un sitemap comme le ferait un moteur de recherche, vérifier la chaîne de certificats d’un site.',
    },
    en: {
      title: 'Websites and SEO',
      text: 'Audit a page or a sitemap the way a search engine would, check a site’s certificate chain.',
    },
  },
  {
    id: 'calendars',
    tools: ['ics-split', 'ics-merge', 'ics-repair', 'ics-table', 'csv-ics', 'ics-compare'],
    fr: {
      title: 'Calendriers (ICS)',
      text: 'Découper un export trop lourd pour être importé, réunir plusieurs calendriers en un seul, réparer un fichier refusé, passer d’Excel à l’agenda et inversement, vérifier qu’une migration n’a rien perdu.',
    },
    en: {
      title: 'Calendars (ICS)',
      text: 'Split an export too large to import, combine several calendars into one, repair a refused file, go from Excel to a calendar and back, check that a migration lost nothing.',
    },
  },
  {
    id: 'network',
    tools: ['latency', 'speed', 'subnet', 'units'],
    fr: {
      title: 'Réseau et débits',
      text: 'Mesurer sa latence et son débit, découper un réseau en sous-réseaux, estimer un temps de téléchargement, convertir Go et Gio.',
    },
    en: {
      title: 'Networking and bandwidth',
      text: 'Measure your latency and speed, split a network into subnets, estimate a download time, convert GB and GiB.',
    },
  },
  {
    id: 'data',
    tools: ['beautifier', 'text-diff', 'csv-json', 'json', 'regex', 'encoder'],
    fr: {
      title: 'Données et code',
      text: 'Remettre du code en forme, comparer deux textes, convertir un CSV en JSON, corriger un JSON, mettre au point une expression régulière, décoder du Base64 ou un jeton JWT.',
    },
    en: {
      title: 'Data and code',
      text: 'Format code, compare two texts, convert CSV to JSON, fix a JSON document, build a regular expression, decode Base64 or a JWT.',
    },
  },
  {
    id: 'generators',
    tools: ['password', 'password-strength', 'qr'],
    fr: {
      title: 'Mots de passe et QR codes',
      text: 'Créer un mot de passe solide, tester le vôtre, ou faire un QR code (lien, Wi-Fi, carte de visite), dans votre navigateur.',
    },
    en: {
      title: 'Passwords and QR codes',
      text: 'Create a strong password, test your own, or make a QR code (link, Wi-Fi, business card), in your browser.',
    },
  },
] as const;

/** Accès direct du menu « Outils » : quelques outils variés, pas la liste entière (elle est sur la page Outils, à un clic). */
export const MENU_TOOLS = [
  'dns',
  'email-headers',
  'subnet',
  'ics-split',
  'json',
  'password',
] as const;

/** Outils dont le travail passe par le serveur du site (apps/api/tools.php). */
export const SERVER_TOOLS: readonly string[] = ['seo', 'sitemap', 'tls'];

/** Outils qui interrogent, depuis le navigateur, des résolveurs DNS publics (DNS over HTTPS : Cloudflare, Google, Quad9…). */
export const RESOLVER_TOOLS: readonly string[] = [
  'dns',
  'propagation',
  'mail-records',
  'blocklist',
];

/** Outils qui mesurent la connexion du visiteur : requêtes de son navigateur vers des serveurs tiers (liste fermée, voir ADR 0021). */
export const MEASURE_TOOLS: readonly string[] = ['latency', 'speed'];

/** Où s'exécute un outil : mention affichée sur la page « Outils » et dans llms.txt. */
export const toolMode = (id: string, lang: 'fr' | 'en'): string =>
  SERVER_TOOLS.includes(id)
    ? HUB[lang].server
    : RESOLVER_TOOLS.includes(id)
      ? HUB[lang].resolvers
      : MEASURE_TOOLS.includes(id)
        ? HUB[lang].measured
        : HUB[lang].local;

/**
 * Besoins fréquents, formulés comme le visiteur les pense (et non par technologie) : liens directs en tête de la page « Outils »
 * et mots ajoutés au filtre. Chaque entrée renvoie à un outil du registre (vérifié par tests/unit/tool-groups.test.ts).
 */
export const TOOL_TASKS = [
  {
    tool: 'email-headers',
    fr: 'Comprendre pourquoi un e-mail arrive en spam',
    en: 'Understand why an email lands in spam',
  },
  {
    tool: 'dns',
    fr: 'Vérifier SPF, DKIM et DMARC d’un domaine',
    en: 'Check a domain’s SPF, DKIM and DMARC',
  },
  {
    tool: 'mail-records',
    fr: 'Créer les enregistrements SPF et DMARC d’un domaine',
    en: 'Create a domain’s SPF and DMARC records',
  },
  {
    tool: 'dmarc-report',
    fr: 'Comprendre un rapport DMARC reçu en ZIP ou en XML',
    en: 'Understand a DMARC report received as ZIP or XML',
  },
  {
    tool: 'blocklist',
    fr: 'Savoir si une adresse IP ou un domaine est sur une liste noire',
    en: 'Find out if an IP address or domain is on a blocklist',
  },
  {
    tool: 'text-diff',
    fr: 'Voir ce qui a changé entre deux textes ou deux fichiers',
    en: 'See what changed between two texts or files',
  },
  {
    tool: 'beautifier',
    fr: 'Rendre lisible du code minifié ou mal indenté',
    en: 'Make minified or badly indented code readable',
  },
  {
    tool: 'csv-json',
    fr: 'Convertir un export Excel (CSV) en JSON, ou l’inverse',
    en: 'Convert an Excel export (CSV) to JSON, or back',
  },
  {
    tool: 'propagation',
    fr: 'Savoir si un changement DNS est visible partout',
    en: 'Find out whether a DNS change is visible everywhere',
  },
  {
    tool: 'ics-split',
    fr: 'Importer un calendrier trop gros dans Outlook ou Google',
    en: 'Import a calendar too large for Outlook or Google',
  },
  {
    tool: 'ics-merge',
    fr: 'Réunir plusieurs agendas en un seul fichier',
    en: 'Combine several calendars into one file',
  },
  {
    tool: 'ics-repair',
    fr: 'Comprendre pourquoi un fichier .ics est refusé à l’import',
    en: 'Understand why an .ics file is refused on import',
  },
  {
    tool: 'ics-table',
    fr: 'Mettre un agenda dans un tableau Excel',
    en: 'Turn a calendar into an Excel table',
  },
  {
    tool: 'csv-ics',
    fr: 'Mettre un planning Excel dans son agenda',
    en: 'Put an Excel schedule into a calendar',
  },
  {
    tool: 'ics-compare',
    fr: 'Vérifier qu’une migration d’agenda n’a rien perdu',
    en: 'Check that a calendar migration lost nothing',
  },
  {
    tool: 'latency',
    fr: 'Connaître son ping vers un site ou une région de serveurs',
    en: 'Find out your ping to a website or server region',
  },
  {
    tool: 'speed',
    fr: 'Mesurer le débit de sa connexion internet',
    en: 'Measure your internet connection speed',
  },
  {
    tool: 'subnet',
    fr: 'Calculer un masque ou découper un réseau',
    en: 'Work out a mask or split a network',
  },
  {
    tool: 'units',
    fr: 'Estimer le temps de téléchargement d’un fichier',
    en: 'Estimate how long a file takes to download',
  },
  { tool: 'encoder', fr: 'Décoder un jeton JWT ou du Base64', en: 'Decode a JWT or Base64' },
  {
    tool: 'json',
    fr: 'Trouver l’erreur dans un fichier JSON',
    en: 'Find the error in a JSON file',
  },
  { tool: 'password', fr: 'Créer un mot de passe solide', en: 'Create a strong password' },
  {
    tool: 'qr',
    fr: 'Faire un QR code pour un Wi-Fi ou un lien',
    en: 'Make a QR code for a Wi-Fi network or a link',
  },
  { tool: 'seo', fr: 'Vérifier le référencement d’une page', en: 'Check a page’s SEO' },
] as const;
