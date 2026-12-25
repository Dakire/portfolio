// Langues et URL du site. Les URL françaises et anglaises existantes sont figées par tests/contract/contract.json :
// ne jamais en modifier une sans redirection 301 et mise à jour du contrat.

import { withBase } from './base';

export type Lang = 'fr' | 'en';
export const LANGS: Lang[] = ['fr', 'en'];
export const SITE = 'https://grichard.eu';

export type RouteKey =
  | 'home'
  | 'about'
  | 'career'
  | 'resources'
  | 'skills'
  | 'projects'
  | 'contact'
  | 'blog'
  | 'tools'
  | 'legal'
  | 'privacy'
  | 'accessibility'
  | 'search'
  | 'terminal'
  | 'rss';

const mapRoutes = (routes: Record<RouteKey, string>): Record<RouteKey, string> =>
  Object.fromEntries(Object.entries(routes).map(([key, path]) => [key, withBase(path)])) as Record<
    RouteKey,
    string
  >;

const RAW_ROUTES: Record<Lang, Record<RouteKey, string>> = {
  fr: {
    home: '/',
    about: '/a-propos/',
    career: '/parcours/',
    resources: '/ressources/',
    skills: '/competences/',
    projects: '/projets/',
    contact: '/contact/',
    blog: '/blog/',
    tools: '/outils/',
    legal: '/mentions-legales/',
    privacy: '/confidentialite/',
    accessibility: '/accessibilite/',
    search: '/search/',
    terminal: '/terminal/',
    rss: '/rss.xml',
  },
  en: {
    home: '/en/',
    about: '/en/about/',
    career: '/en/career/',
    resources: '/en/resources/',
    skills: '/en/skills/',
    projects: '/en/projects/',
    contact: '/en/contact/',
    blog: '/en/blog/',
    tools: '/en/tools/',
    legal: '/en/legal-notice/',
    privacy: '/en/privacy/',
    accessibility: '/en/accessibility/',
    search: '/en/search/',
    terminal: '/en/terminal/',
    rss: '/en/rss.xml',
  },
};

/** Routes publiques, préfixées par la base du site (vide en production). */
export const ROUTES: Record<Lang, Record<RouteKey, string>> = {
  fr: mapRoutes(RAW_ROUTES.fr),
  en: mapRoutes(RAW_ROUTES.en),
};

/** Page de détail d'une réalisation ; le slug est le même dans les deux langues. */
export const projectPath = (lang: Lang, slug: string) => `${ROUTES[lang].projects}${slug}/`;

export const otherLang = (lang: Lang): Lang => (lang === 'fr' ? 'en' : 'fr');

/** Tout ce qui varie d'une langue à l'autre et n'est pas du contenu éditorial. */
export const UI = {
  fr: {
    locale: 'fr-FR',
    ogLocale: 'fr_FR',
    skip: 'Aller au contenu',
    toTop: 'Haut de page',
    home: "Retour à l'accueil",
    mainNav: 'Navigation principale',
    menu: 'Menu',
    subMenu: 'Sous-menu {name}',
    toolsByGroup: 'Par catégorie',
    toolsDirect: 'Accès direct',
    allTools: 'Tous les outils →',
    search: 'Rechercher',
    searchPlaceholder: 'Rechercher un article, un outil, une page…',
    searchHint: 'Suggestions, ou tapez pour chercher dans les pages, projets et articles du site.',
    searchTitle: 'Recherche',
    searchPageDescription: 'Rechercher dans les pages, projets, compétences et articles du site.',
    searchNone: 'Aucun résultat.',
    searchCount: '{n} résultat(s).',
    searchError: 'La recherche est indisponible pour le moment.',
    close: 'Fermer',
    langSwitch: 'Read this site in English',
    langName: 'English',
    tagline: 'technicien informatique',
    reading: 'Réglages de lecture',
    theme: 'Thème',
    themeLabels: { auto: 'système', light: 'clair', dark: 'sombre' },
    cursor: 'Curseur',
    cursorLabels: { on: 'violet', off: 'système' },
    nav: {
      profile: 'Profil',
      about: 'À propos',
      career: 'Parcours',
      skills: 'Compétences',
      projects: 'Réalisations',
      resources: 'Ressources',
      blog: 'Blog',
      tools: 'Outils',
      cheatsheets: 'Cheatsheets',
      terminal: 'Terminal',
      contact: 'Contact',
      portal: 'Espace client',
    },
    footerLinks: {
      legal: 'Mentions légales',
      privacy: 'Confidentialité',
      accessibility: 'Accessibilité',
      rss: 'Flux RSS',
    },
    cookies: 'Gérer les cookies',
    rights: 'Tous droits réservés.',
    breadcrumb: "Fil d'Ariane",
    crumbHome: 'Accueil',
    external: '(nouvelle fenêtre)',
  },
  en: {
    locale: 'en-GB',
    ogLocale: 'en_US',
    skip: 'Skip to content',
    toTop: 'Back to top',
    home: 'Back to home',
    mainNav: 'Main navigation',
    menu: 'Menu',
    subMenu: '{name} submenu',
    toolsByGroup: 'By category',
    toolsDirect: 'Quick access',
    allTools: 'All tools →',
    search: 'Search',
    searchPlaceholder: 'Search an article, a tool, a page…',
    searchHint: 'Suggestions, or type to search the site’s pages, projects and articles.',
    searchTitle: 'Search',
    searchPageDescription: 'Search the site’s pages, projects, skills and articles.',
    searchNone: 'No results.',
    searchCount: '{n} result(s).',
    searchError: 'Search is unavailable right now.',
    close: 'Close',
    langSwitch: 'Lire ce site en français',
    langName: 'Français',
    tagline: 'IT technician',
    reading: 'Reading settings',
    theme: 'Theme',
    themeLabels: { auto: 'system', light: 'light', dark: 'dark' },
    cursor: 'Cursor',
    cursorLabels: { on: 'violet', off: 'system' },
    nav: {
      profile: 'Profile',
      about: 'About',
      career: 'Career',
      skills: 'Skills',
      projects: 'Projects',
      resources: 'Resources',
      blog: 'Blog',
      tools: 'Tools',
      cheatsheets: 'Cheatsheets',
      terminal: 'Terminal',
      contact: 'Contact',
      portal: 'Customer area',
    },
    footerLinks: {
      legal: 'Legal notice',
      privacy: 'Privacy',
      accessibility: 'Accessibility',
      rss: 'RSS feed',
    },
    cookies: 'Cookie settings',
    rights: 'All rights reserved.',
    breadcrumb: 'Breadcrumb',
    crumbHome: 'Home',
    external: '(opens in a new window)',
  },
} as const;

/** Page équivalente dans l'autre langue (hreflang et sélecteur de langue). */
export interface Alternates {
  fr: string;
  en: string;
  /** Quelques pages seulement (voir GERMAN dans tools/registry.ts). */
  de?: string;
}

export const routeAlternates = (key: RouteKey): Alternates => ({
  fr: ROUTES.fr[key],
  en: ROUTES.en[key],
});
