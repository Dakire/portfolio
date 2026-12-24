// Domaines de compétence, fil conducteur visuel du site (ADR 0020) : chaque domaine a sa couleur de câble (tokens --d-…), posée par
// l'attribut data-d et toujours accompagnée de son nom écrit. Ici, le rattachement des rubriques du blog et des catégories d'outils.
import type { SkillId } from '../data/profile';
import type { Lang } from './i18n';

export const DOMAIN_NAME: Record<Lang, Record<SkillId, string>> = {
  fr: {
    support: 'Support',
    network: 'Réseau',
    messaging: 'Messagerie',
    dev: 'Développement',
    security: 'Sécurité',
  },
  en: {
    support: 'Support',
    network: 'Network',
    messaging: 'Email',
    dev: 'Development',
    security: 'Security',
  },
};

/** Rubrique d'article -> domaine. Une rubrique absente (actualités) garde une prise neutre. */
const CATEGORY_DOMAIN: Record<string, SkillId> = {
  messagerie: 'messaging',
  migration: 'messaging',
  dns: 'network',
  securite: 'security',
  'poste-de-travail': 'support',
  web: 'dev',
  ia: 'dev',
};
export const categoryDomain = (category: string): SkillId | undefined => CATEGORY_DOMAIN[category];

/** Catégorie d'outils (tools/hub.ts) -> domaine. */
const TOOL_GROUP_DOMAIN: Record<string, SkillId> = {
  'dns-email': 'messaging',
  web: 'dev',
  calendars: 'support',
  network: 'network',
  data: 'dev',
  generators: 'security',
};
export const toolGroupDomain = (group: string): SkillId | undefined => TOOL_GROUP_DOMAIN[group];
