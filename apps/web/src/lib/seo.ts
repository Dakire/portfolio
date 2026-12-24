// Données structurées schema.org (JSON-LD) et petits utilitaires de balisage.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PROFILE } from '../data/content';
import { withBase } from './base';
import { ROUTES, SITE, type Lang } from './i18n';

export const OG_DEFAULT = {
  url: `${SITE}${withBase('/og-image.png')}`,
  width: 1200,
  height: 630,
  alt: 'Guillaume Richard, Technicien Informatique & Systèmes Numériques',
};

/** JSON embarqué dans une balise <script> : « < » échappé pour qu'aucune donnée ne puisse la refermer. */
export const jsonForScript = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Ajoute ?v=<empreinte> à un script de public/ : un script modifié n'est jamais servi depuis un ancien cache. */
export const versioned = (src: string) => {
  try {
    const hash = createHash('sha1')
      .update(readFileSync(resolve(process.cwd(), 'public', src.slice(1))))
      .digest('hex')
      .slice(0, 8);
    return `${withBase(src)}?v=${hash}`;
  } catch {
    return withBase(src);
  }
};

const person = { '@type': 'Person', '@id': `${SITE}/#person`, name: PROFILE.name, url: `${SITE}/` };

const KNOWS_ABOUT: Record<Lang, string[]> = {
  fr: [
    'Systèmes informatiques',
    'Réseaux informatiques',
    'Google Workspace',
    'Microsoft 365',
    'Active Directory',
    'Windows Server',
    'DNS, SPF, DKIM, DMARC',
    'Développement C#',
    'Python',
    'Java',
    'PowerShell',
    'Stormshield SNS',
    'Sécurité informatique',
    'Intelligence artificielle',
  ],
  en: [
    'IT systems',
    'Computer networks',
    'Google Workspace',
    'Microsoft 365',
    'Active Directory',
    'Windows Server',
    'DNS, SPF, DKIM, DMARC',
    'C# development',
    'Python',
    'Java',
    'PowerShell',
    'Stormshield SNS',
    'IT security',
    'Artificial intelligence',
  ],
};

const PERSON_DESCRIPTION: Record<Lang, string> = {
  fr: 'Technicien Informatique et Systèmes Numériques. Systèmes, réseau, migrations Cloud (Google Workspace, M365) et automatisation.',
  en: 'IT and Digital Systems Technician based in France. Systems, networks, Cloud migrations (Google Workspace, M365) and automation.',
};

/** Nœud Person complet (identité, lieu, employeur, formation, domaines) : repris tel quel par les pages qui parlent de moi. */
export function personNode(lang: Lang, role: string) {
  return {
    ...person,
    givenName: 'Guillaume',
    familyName: 'Richard',
    jobTitle: role,
    description: PERSON_DESCRIPTION[lang],
    email: PROFILE.email,
    image: `${SITE}${withBase('/icon-512.png')}`,
    homeLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressCountry: 'FR' },
    },
    knowsLanguage: ['fr', 'en'],
    sameAs: [PROFILE.linkedin, PROFILE.github],
    worksFor: {
      '@type': 'Organization',
      name: 'TIXIA Services numériques',
      address: { '@type': 'PostalAddress', addressCountry: 'FR' },
    },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Le Mans Université',
      address: { '@type': 'PostalAddress', addressLocality: 'Le Mans', addressCountry: 'FR' },
    },
    knowsAbout: KNOWS_ABOUT[lang],
  };
}

export const SITE_PERSON_REF = { '@id': `${SITE}/#person` };
export const SITE_WEBSITE_REF = { '@id': `${SITE}/#website` };

export function homeLd(lang: Lang, title: string, role: string) {
  const path = ROUTES[lang].home;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        url: `${SITE}/`,
        name: 'Guillaume Richard',
        alternateName: 'grichard.eu',
        inLanguage: ['fr-FR', 'en'],
        publisher: { '@id': `${SITE}/#person` },
      },
      {
        '@type': 'ProfilePage',
        '@id': `${SITE}${path}#profilepage`,
        url: `${SITE}${path}`,
        name: title,
        inLanguage: lang === 'fr' ? 'fr-FR' : 'en',
        isPartOf: { '@id': `${SITE}/#website` },
        mainEntity: { '@id': `${SITE}/#person` },
      },
      personNode(lang, role),
    ],
  };
}

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: `${SITE}${item.path}`,
  })),
});

export interface PostLdInput {
  lang: Lang;
  path: string;
  title: string;
  description: string;
  published: Date;
  modified?: Date;
  image: string;
  keywords: string[];
  crumbs: { name: string; path: string }[];
  /** Rubrique (articleSection), nombre de mots et durée de lecture : mesurés sur le texte, jamais saisis. */
  section?: string;
  wordCount?: number;
  minutes?: number;
}

export const postLd = (p: PostLdInput) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BlogPosting',
      headline: p.title,
      description: p.description,
      url: `${SITE}${p.path}`,
      mainEntityOfPage: `${SITE}${p.path}`,
      inLanguage: p.lang === 'fr' ? 'fr-FR' : 'en',
      datePublished: p.published.toISOString(),
      dateModified: (p.modified ?? p.published).toISOString(),
      image: p.image,
      keywords: p.keywords.join(', '),
      author: person,
      publisher: person,
      isPartOf: { '@id': `${SITE}${ROUTES[p.lang].blog}#blog` },
      ...(p.section && { articleSection: p.section }),
      ...(p.wordCount && { wordCount: p.wordCount }),
      ...(p.minutes && { timeRequired: `PT${p.minutes}M` }),
    },
    breadcrumbLd(p.crumbs),
  ],
});

/** Nœud Blog, à poser dans un « @graph » avec le fil d'Ariane de la page. */
export const blogLd = (
  lang: Lang,
  name: string,
  posts: { title: string; path: string; date: Date }[],
) => ({
  '@type': 'Blog',
  '@id': `${SITE}${ROUTES[lang].blog}#blog`,
  url: `${SITE}${ROUTES[lang].blog}`,
  name,
  inLanguage: lang === 'fr' ? 'fr-FR' : 'en',
  author: person,
  blogPost: posts.map((p) => ({
    '@type': 'BlogPosting',
    headline: p.title,
    url: `${SITE}${p.path}`,
    datePublished: p.date.toISOString(),
  })),
});

/** Titre de page : au-delà de 60 caractères, le suffixe « | Guillaume Richard » est retiré (Google tronquerait le titre). */
export const fitTitle = (title: string, max = 60) => {
  const bare = title.replace(/\s+\|\s+[^|]+$/, '');
  return title.length > max ? bare : title;
};

/** Description de page : la phrase d'origine, coupée proprement à 157 caractères au plus. */
export const shortDescription = (text: string, max = 157) =>
  text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
