// Générateur du .htaccess (Apache, OVH hosting-free) : en-têtes de sécurité, CSP, cache, redirections, fichiers non publics.
// Produit à chaque build à partir des empreintes SHA-256 des scripts en ligne (.cache/csp-hashes.json) : la CSP n'a jamais besoin
// de « 'unsafe-inline' » pour les scripts. Production : base « » ; préproduction : base « /preprod » (voir ADR 0002).

/** Résolveurs DNS-over-HTTPS interrogés par le navigateur (outils DNS) : à garder alignés avec tools-core, vérifié par tests/unit/htaccess.test.ts. */
export const DOH_ORIGINS = [
  'https://cloudflare-dns.com',
  'https://dns.google',
  'https://dns.quad9.net',
  'https://doh.dns.sb',
  'https://dnsforge.de',
  'https://odvr.nic.cz',
  'https://freedns.controld.com',
  'https://public.dns.iij.jp',
  'https://dns.alidns.com',
];

/** Fuites de mots de passe connues (testeur de mot de passe, sur demande du visiteur) : même origine que tools-core/pwned. */
export const PWNED_ORIGIN = 'https://api.pwnedpasswords.com';

/**
 * Serveurs mesurés par le test de latence et le test de débit, à la demande du visiteur : une adresse par serveur, jamais de joker
 * (« *.amazonaws.com » autoriserait n'importe quel espace de stockage). Alignés avec tools-core, vérifié par tests/unit/htaccess.test.ts.
 */
export const MEASURE_ORIGINS = [
  'https://www.google.com',
  'https://www.youtube.com',
  'https://www.amazon.fr',
  'https://www.cloudflare.com',
  'https://www.microsoft.com',
  'https://www.apple.com',
  'https://www.netflix.com',
  'https://github.com',
  'https://discord.com',
  'https://dynamodb.eu-west-3.amazonaws.com',
  'https://dynamodb.eu-central-1.amazonaws.com',
  'https://dynamodb.eu-west-2.amazonaws.com',
  'https://dynamodb.eu-west-1.amazonaws.com',
  'https://dynamodb.eu-north-1.amazonaws.com',
  'https://dynamodb.us-east-1.amazonaws.com',
  'https://dynamodb.us-east-2.amazonaws.com',
  'https://dynamodb.us-west-2.amazonaws.com',
  'https://dynamodb.sa-east-1.amazonaws.com',
  'https://dynamodb.ap-south-1.amazonaws.com',
  'https://dynamodb.ap-southeast-1.amazonaws.com',
  'https://dynamodb.ap-northeast-1.amazonaws.com',
  'https://dynamodb.ap-southeast-2.amazonaws.com',
  'https://dynamodb.ap-northeast-2.amazonaws.com',
  'https://dynamodb.me-central-1.amazonaws.com',
  'https://ams-nl-ping.vultr.com',
  'https://il-us-ping.vultr.com',
  'https://tx-us-ping.vultr.com',
  'https://fl-us-ping.vultr.com',
  'https://scl-cl-ping.vultr.com',
  'https://mad-es-ping.vultr.com',
  'https://waw-pl-ping.vultr.com',
  'https://ga-us-ping.vultr.com',
  'https://lax-ca-us-ping.vultr.com',
  'https://wa-us-ping.vultr.com',
  'https://jnb-za-ping.vultr.com',
  'https://dynamodb.us-west-1.amazonaws.com',
  'https://dynamodb.mx-central-1.amazonaws.com',
  'https://dynamodb.ap-east-1.amazonaws.com',
  'https://store.steampowered.com',
  'https://euw1.api.riotgames.com',
  'https://eu.battle.net',
  'https://public-ubiservices.ubi.com',
  'https://www.xbox.com',
  'https://www.playstation.com',
  'https://www.nintendo.com',
  'https://www.roblox.com',
  'https://speed.cloudflare.com',
];

/**
 * Redirections permanentes (301) d'anciennes URL publiques : { de, vers } en chemins sans le préfixe de base, avec « / » final.
 * « de » désigne un dossier et tout ce qu'il contient (« /reference/gam/ » -> « /cheatsheets/gam/ »). Toute URL publique renommée s'ajoute ici,
 * et dans la clé « redirects » de tests/contract/contract.json.
 */
export const REDIRECTS = [
  { de: '/reference/', vers: '/cheatsheets/' },
  // Les articles « touches BIOS/UEFI » sont devenus des cheatsheets (avec recherche) ; leurs étiquettes et images de partage suivent.
  { de: '/blog/touches-bios-uefi-boot-menu-par-marque/', vers: '/cheatsheets/bios-uefi/' },
  { de: '/blog/tag/bios/', vers: '/cheatsheets/bios-uefi/' },
  { de: '/blog/tag/uefi/', vers: '/cheatsheets/bios-uefi/' },
  { de: '/en/blog/bios-uefi-boot-menu-keys-by-brand/', vers: '/en/cheatsheets/bios-uefi-keys/' },
  { de: '/en/blog/tag/bios/', vers: '/en/cheatsheets/bios-uefi-keys/' },
  { de: '/en/blog/tag/uefi/', vers: '/en/cheatsheets/bios-uefi-keys/' },
  { de: '/og/touches-bios-uefi-boot-menu-par-marque.png', vers: '/og-image.png' },
  { de: '/og/bios-uefi-boot-menu-keys-by-brand.png', vers: '/og-image.png' },
];

const GA_CONNECT = [
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
  'https://*.googletagmanager.com',
  'https://stats.g.doubleclick.net',
];
const TURNSTILE = 'https://challenges.cloudflare.com';

/** @param {{ script?: string[]; style?: string[] }} hashes */
export function buildCsp({ script = [], style = [] } = {}) {
  const quoted = (list) => list.map((hash) => `'${hash}'`);
  const directives = {
    'default-src': ["'self'"],
    // Google Analytics n'est chargé par /js/consent.js qu'après consentement ; Turnstile par le formulaire de contact.
    // 'wasm-unsafe-eval' : le moteur de recherche Pagefind (WebAssembly, fichiers locaux de /pagefind/) et moteurs Python et PowerShell du beautifier (/_astro/) ; ne permet aucun eval.
    'script-src': [
      "'self'",
      "'wasm-unsafe-eval'",
      ...quoted(script),
      'https://www.googletagmanager.com',
      TURNSTILE,
    ],
    'style-src': ["'self'", ...quoted(style)],
    // Attributs style="" : produits par la coloration syntaxique (Shiki) ; aucun script ne peut s'en servir (voir ADR 0005).
    'style-src-attr': ["'unsafe-inline'"],
    'connect-src': [
      "'self'",
      ...DOH_ORIGINS,
      PWNED_ORIGIN,
      ...MEASURE_ORIGINS,
      ...GA_CONNECT,
      TURNSTILE,
    ],
    'frame-src': [TURNSTILE],
    'img-src': [
      "'self'",
      'data:',
      'https://*.google-analytics.com',
      'https://*.googletagmanager.com',
    ],
    'font-src': ["'self'"],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'"],
    'frame-ancestors': ["'self'"],
    'upgrade-insecure-requests': [],
  };
  return Object.entries(directives)
    .map(([name, values]) => [name, ...values].join(' '))
    .join('; ');
}

/**
 * @param {object} options
 * @param {{ script?: string[]; style?: string[] }} options.hashes empreintes des scripts et styles en ligne
 * @param {string} [options.base] « » en production, « /preprod » en préproduction
 * @param {string} [options.authFile] chemin absolu d'un .htpasswd : protège la préproduction par mot de passe
 */
export function buildHtaccess({ hashes, base = '', authFile } = {}) {
  const preprod = base !== '';
  const prefix = base.replace(/\/$/, '');
  const csp = buildCsp(hashes);

  const lines = [
    '# Fichier généré par apps/web/scripts/lib/htaccess.mjs : ne pas modifier à la main (modifier le générateur).',
    `# Cible : ${preprod ? `préproduction (${prefix}/)` : 'production (racine du site)'}.`,
    '',
    '# ----------------------------------------------------------------------',
    '# 1. Base',
    '# ----------------------------------------------------------------------',
    'Options -Indexes',
    'DirectoryIndex index.html',
    'AddDefaultCharset UTF-8',
    'AddType application/manifest+json .webmanifest',
    'AddType application/json .json',
    'AddType application/rss+xml .rss',
    '# Moteurs Python et PowerShell du beautifier de code',
    'AddType application/wasm .wasm',
    '',
  ];

  if (preprod) {
    lines.push(
      '# ----------------------------------------------------------------------',
      '# Préproduction : jamais indexée, protégée par mot de passe si un .htpasswd est fourni.',
      '# ----------------------------------------------------------------------',
      '<IfModule mod_headers.c>',
      '    Header always set X-Robots-Tag "noindex, nofollow, noarchive"',
      '</IfModule>',
    );
    if (authFile) {
      lines.push(
        'AuthType Basic',
        'AuthName "Préproduction"',
        `AuthUserFile ${authFile}`,
        'Require valid-user',
      );
    }
    lines.push('');
  }

  lines.push(
    '# ----------------------------------------------------------------------',
    '# 2. Cache',
    '#    /_astro/ : noms hachés par le build, donc cache longue durée sans risque.',
    "#    HTML et fichiers de données : toujours revalidés, pour qu'un nouveau déploiement soit visible tout de suite.",
    '# ----------------------------------------------------------------------',
    '<IfModule mod_expires.c>',
    '    ExpiresActive On',
    ...[
      ['image/jpeg', '1 year'],
      ['image/png', '1 year'],
      ['image/webp', '1 year'],
      ['image/avif', '1 year'],
      ['image/svg+xml', '1 year'],
      ['image/x-icon', '1 month'],
      ['image/vnd.microsoft.icon', '1 month'],
      ['application/manifest+json', '1 month'],
      ['font/woff2', '1 year'],
      ['text/css', '1 month'],
      ['application/pdf', '1 month'],
      ['text/javascript', '1 month'],
      ['application/javascript', '1 month'],
    ].map(([type, delay]) => `    ExpiresByType ${type} "access plus ${delay}"`),
    '</IfModule>',
    '',
    '<IfModule mod_headers.c>',
    `    <If "%{REQUEST_URI} =~ m#^${prefix}/_astro/#">`,
    '        Header set Cache-Control "public, max-age=31536000, immutable"',
    '    </If>',
    '    <FilesMatch "\\.(html|xml|json|txt)$">',
    '        Header set Cache-Control "no-cache"',
    '    </FilesMatch>',
    '</IfModule>',
    '',
    '# ----------------------------------------------------------------------',
    '# 3. En-têtes de sécurité',
    '# ----------------------------------------------------------------------',
    '<IfModule mod_headers.c>',
    '    Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
    '    Header always set X-Content-Type-Options "nosniff"',
    '    Header always set X-Frame-Options "SAMEORIGIN"',
    '    Header always set Cross-Origin-Opener-Policy "same-origin"',
    '    Header always set Cross-Origin-Resource-Policy "same-site"',
    '    Header always set Referrer-Policy "strict-origin-when-cross-origin"',
    '    Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"',
    `    Header always set Content-Security-Policy "${csp}"`,
    '    # Les images de partage doivent pouvoir être affichées par les réseaux sociaux et les messageries.',
    `    <If "%{REQUEST_URI} =~ m#^${prefix}/(og/|og-image\\.png)#">`,
    '        Header always set Cross-Origin-Resource-Policy "cross-origin"',
    '    </If>',
    '    Header always unset X-Powered-By',
    '</IfModule>',
    '',
    '# ----------------------------------------------------------------------',
    '# 4. Compression',
    '# ----------------------------------------------------------------------',
    '<IfModule mod_deflate.c>',
    '    AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/javascript text/javascript application/json application/ld+json application/xml application/rss+xml image/svg+xml application/wasm',
    '</IfModule>',
    '',
    '# ----------------------------------------------------------------------',
    '# 5. Fichiers non publics',
    '# ----------------------------------------------------------------------',
    "# Sauvegardes, journaux, fichiers de dépendances et d'éditeur oubliés sur le serveur",
    '<FilesMatch "(\\.(bak|old|orig|save|swp|sql|log|ini|lock|dist)|~)$">',
    '    Require all denied',
    '</FilesMatch>',
    '<FilesMatch "^(composer\\.(json|lock)|contact\\.config\\.php)$">',
    '    Require all denied',
    '</FilesMatch>',
    '',
    '# Fichiers et dossiers cachés (.git, .env, …) : 404, sauf /.well-known/ (security.txt)',
    '<IfModule mod_alias.c>',
    '    RedirectMatch 404 "/\\.(?!well-known/)"',
    ...(preprod
      ? []
      : [
          "    # Ancienne préproduction (www/preprod/, supprimée à la main par FTP) : 410, retirée de l'index même si des fichiers subsistent",
          '    RedirectMatch 410 "^/preprod(/|$)"',
        ]),
    '</IfModule>',
    '',
    '# ----------------------------------------------------------------------',
    '# 6. URL canonique et page 404',
    "#    Une URL inconnue doit renvoyer un vrai 404 (pas l'accueil en 200 : « soft 404 »).",
    '# ----------------------------------------------------------------------',
    '<IfModule mod_rewrite.c>',
    '    RewriteEngine On',
    `    RewriteBase ${prefix}/`,
    '',
    "    # HTTP -> HTTPS (l'en-tête X-Forwarded-Proto évite toute boucle derrière un proxy)",
    '    RewriteCond %{HTTPS} !=on',
    '    RewriteCond %{HTTP:X-Forwarded-Proto} !https',
    '    RewriteRule ^ https://grichard.eu%{REQUEST_URI} [L,R=301]',
    '',
    '    # www -> domaine nu',
    '    RewriteCond %{HTTP_HOST} ^www\\. [NC]',
    '    RewriteRule ^ https://grichard.eu%{REQUEST_URI} [L,R=301]',
    '',
    ...REDIRECTS.flatMap(({ de, vers }) => [
      `    # ${de} -> ${vers} (URL renommée : 301 permanente, le reste du chemin et la requête sont conservés)`,
      `    RewriteRule ^${de.replace(/^\/|\/$/g, '')}(?:/(.*))?$ ${prefix}${vers}$1 [L,R=301]`,
      '',
    ]),
    "    # /dossier/index.html -> /dossier/ (évite les doublons d'URL)",
    '    RewriteCond %{THE_REQUEST} \\s/+(?:.*/)?index\\.html[\\s?]',
    `    RewriteRule ^(.*/)?index\\.html$ ${prefix}/$1 [L,R=301]`,
    '</IfModule>',
    '',
    `ErrorDocument 404 ${prefix}/404.html`,
    `ErrorDocument 403 ${prefix}/404.html`,
    '',
  );
  return lines.join('\n');
}
