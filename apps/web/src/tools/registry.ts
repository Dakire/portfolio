// Registre des outils : un identifiant, un segment d'URL par langue, une icône et les textes. Une seule liste alimente la page « Outils »,
// l'accueil, le sitemap, llms.txt et l'index de recherche.
// Pour ajouter un outil : un dossier src/tools/<id>/ (text.ts, Tool.tsx), une entrée ci-dessous et son composant dans components.ts.
import { withBase } from '../lib/base';
import type { Lang } from '../lib/i18n';
import { DMARC_REPORT } from './dmarc-report/text';
import { DNS_TOOL } from './dns/text';
import { EMAIL_HEADERS } from './email-headers/text';
import { ENCODER } from './encoder/text';
import { ICS_COMPARE } from './ics-compare/text';
import { ICS_MERGE } from './ics-merge/text';
import { ICS_REPAIR } from './ics-repair/text';
import { ICS_SPLIT } from './ics-split/text';
import { ICS_TABLE } from './ics-table/text';
import { JSON_TOOL } from './json/text';
import { LATENCY } from './latency/text';
import { MAIL_RECORDS } from './mail-records/text';
import { PASSWORD } from './password/text';
import { PASSWORD_STRENGTH } from './password-strength/text';
import { BLOCKLIST } from './blocklist/text';
import { PROPAGATION } from './propagation/text';
import { BEAUTIFIER } from './beautifier/text';
import { CSV_ICS } from './csv-ics/text';
import { CSV_JSON } from './csv-json/text';
import { TEXT_DIFF } from './text-diff/text';
import { QR_TOOL } from './qr/text';
import { REGEX_TOOL } from './regex/text';
import { SUBNET } from './subnet/text';
import type { ToolPageUi, ToolIcon, ToolTexts } from './types';
import { SEO_TOOL } from './seo/text';
import { SPEED } from './speed/text';
import { SITEMAP_TOOL } from './sitemap/text';
import { TLS_TOOL } from './tls/text';
import { UNITS_TOOL } from './units/text';

export const TOOLS_BASE: Record<Lang, string> = {
  fr: withBase('/outils/'),
  en: withBase('/en/tools/'),
};

export interface ToolDef {
  id: string;
  slug: Record<Lang, string>;
  icon: ToolIcon;
  text: ToolTexts;
}

// Les URL (slugs) sont figées par tests/contract/contract.json : ne jamais les modifier sans redirection 301.
export const TOOLS = [
  { id: 'dns', slug: { fr: 'dns', en: 'dns' }, icon: 'network', text: DNS_TOOL },
  {
    id: 'propagation',
    slug: { fr: 'propagation-dns', en: 'dns-propagation' },
    icon: 'globe',
    text: PROPAGATION,
  },
  {
    id: 'ics-split',
    slug: { fr: 'ics-decouper', en: 'ics-splitter' },
    icon: 'scissors',
    text: ICS_SPLIT,
  },
  {
    id: 'ics-merge',
    slug: { fr: 'ics-fusionner', en: 'ics-merge' },
    icon: 'merge',
    text: ICS_MERGE,
  },
  {
    id: 'ics-compare',
    slug: { fr: 'ics-comparer', en: 'ics-compare' },
    icon: 'diff',
    text: ICS_COMPARE,
  },
  {
    id: 'ics-repair',
    slug: { fr: 'ics-reparer', en: 'ics-validator' },
    icon: 'repair',
    text: ICS_REPAIR,
  },
  {
    id: 'ics-table',
    slug: { fr: 'ics-vers-excel-csv', en: 'ics-to-csv' },
    icon: 'spreadsheet',
    text: ICS_TABLE,
  },
  {
    id: 'csv-ics',
    slug: { fr: 'csv-vers-ics', en: 'csv-to-ics' },
    icon: 'calendar-plus',
    text: CSV_ICS,
  },
  {
    id: 'email-headers',
    slug: { fr: 'en-tetes-email', en: 'email-headers' },
    icon: 'mail',
    text: EMAIL_HEADERS,
  },
  {
    id: 'subnet',
    slug: { fr: 'calculateur-reseau', en: 'subnet-calculator' },
    icon: 'calculator',
    text: SUBNET,
  },
  {
    id: 'encoder',
    slug: { fr: 'encodeur-decodeur', en: 'encoder-decoder' },
    icon: 'binary',
    text: ENCODER,
  },
  {
    id: 'password',
    slug: { fr: 'generateur-mot-de-passe', en: 'password-generator' },
    icon: 'key',
    text: PASSWORD,
  },
  {
    id: 'json',
    slug: { fr: 'formateur-json', en: 'json-formatter' },
    icon: 'braces',
    text: JSON_TOOL,
  },
  {
    id: 'units',
    slug: { fr: 'convertisseur-unites', en: 'unit-converter' },
    icon: 'ruler',
    text: UNITS_TOOL,
  },
  {
    id: 'latency',
    slug: { fr: 'test-latence', en: 'latency-test' },
    icon: 'activity',
    text: LATENCY,
  },
  {
    id: 'speed',
    slug: { fr: 'test-debit', en: 'speed-test' },
    icon: 'transfer',
    text: SPEED,
  },
  { id: 'seo', slug: { fr: 'seo', en: 'seo' }, icon: 'search', text: SEO_TOOL },
  { id: 'sitemap', slug: { fr: 'sitemap', en: 'sitemap' }, icon: 'sitemap', text: SITEMAP_TOOL },
  {
    id: 'qr',
    slug: { fr: 'generateur-qr-code', en: 'qr-code-generator' },
    icon: 'qr',
    text: QR_TOOL,
  },
  {
    id: 'tls',
    slug: { fr: 'verificateur-p256', en: 'p256-checker' },
    icon: 'certificate',
    text: TLS_TOOL,
  },
  {
    id: 'regex',
    slug: { fr: 'testeur-regex', en: 'regex-tester' },
    icon: 'regex',
    text: REGEX_TOOL,
  },
  {
    id: 'password-strength',
    slug: { fr: 'force-mot-de-passe', en: 'password-strength' },
    icon: 'gauge',
    text: PASSWORD_STRENGTH,
  },
  {
    id: 'mail-records',
    slug: { fr: 'generateur-spf-dmarc', en: 'spf-dmarc-generator' },
    icon: 'mail-check',
    text: MAIL_RECORDS,
  },
  {
    id: 'dmarc-report',
    slug: { fr: 'analyseur-rapport-dmarc', en: 'dmarc-report-analyzer' },
    icon: 'mail-search',
    text: DMARC_REPORT,
  },
  {
    id: 'blocklist',
    slug: { fr: 'verificateur-liste-noire', en: 'blocklist-checker' },
    icon: 'shield-x',
    text: BLOCKLIST,
  },
  {
    id: 'text-diff',
    slug: { fr: 'comparateur-textes', en: 'text-compare' },
    icon: 'file-diff',
    text: TEXT_DIFF,
  },
  {
    id: 'csv-json',
    slug: { fr: 'convertisseur-csv-json', en: 'csv-json-converter' },
    icon: 'table',
    text: CSV_JSON,
  },
  {
    id: 'beautifier',
    slug: { fr: 'beautifier-code', en: 'code-beautifier' },
    icon: 'code',
    text: BEAUTIFIER,
  },
] as const satisfies readonly ToolDef[];

export type ToolId = (typeof TOOLS)[number]['id'];

export const toolPath = (tool: ToolDef, lang: Lang): string =>
  `${TOOLS_BASE[lang]}${tool.slug[lang]}/`;
/** Outils qui ont aussi une page en allemand, hors du menu et sans hub : le reste du site n'existe qu'en français et en anglais. */
export const GERMAN = {
  'ics-split': { path: withBase('/de/tools/ics-datei-aufteilen/'), ui: ICS_SPLIT.de.ui },
} as const;
export const germanPage = (id: string): { path: string; ui: ToolPageUi } | undefined =>
  (GERMAN as Record<string, { path: string; ui: ToolPageUi }>)[id];
export const toolUi = (tool: ToolDef, lang: Lang) => tool.text[lang].ui;
export const findTool = (id: string): ToolDef | undefined => TOOLS.find((t) => t.id === id);
