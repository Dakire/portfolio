// Écriture d'un fichier iCalendar : repliement des lignes à 75 octets (RFC 5545 §3.1), en-tête de calendrier, fuseaux utiles.
import { param, propValue, type IcsComponent } from './parse.js';

const isHigh = (code: number): boolean => code >= 0xd800 && code <= 0xdbff;
const isLow = (code: number): boolean => code >= 0xdc00 && code <= 0xdfff;

/**
 * Octets UTF-8 de l'unité UTF-16 en position `i` : une paire de substitution compte 4 octets, portés par sa première moitié
 * (la seconde compte 0) ; une moitié isolée est écrite U+FFFD (3 octets), comme le fait TextEncoder.
 */
function unitBytes(s: string, i: number): number {
  const code = s.charCodeAt(i);
  if (code < 0x80) return 1;
  if (code < 0x800) return 2;
  if (isHigh(code)) return isLow(s.charCodeAt(i + 1)) ? 4 : 3;
  if (isLow(code)) return isHigh(s.charCodeAt(i - 1)) ? 0 : 3;
  return 3;
}

/** Taille en octets UTF-8 d'un texte, calculée sans l'encoder (aucune allocation : appelée pour chaque ligne). */
export function byteLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i += 1) n += unitBytes(s, i);
  return n;
}

/** Replie une ligne à 75 octets maximum, sans couper un caractère multi-octets ; les suites commencent par une espace. */
export function foldLine(line: string): string {
  // Une unité UTF-16 vaut au plus 3 octets : une ligne de 25 unités ou moins tient toujours.
  if (line.length <= 25 || byteLength(line) <= 75) return line;
  const parts: string[] = [];
  let start = 0;
  let size = 0;
  let limit = 75;
  for (let i = 0; i < line.length; i += 1) {
    const n = unitBytes(line, i);
    if (n === 0) continue; // seconde moitié d'une paire : déjà comptée, ne jamais couper avant elle
    if (size + n > limit) {
      parts.push(line.slice(start, i));
      start = i;
      size = 0;
      limit = 74; // l'espace de continuation compte dans les 75 octets
    }
    size += n;
  }
  parts.push(line.slice(start));
  return parts.join('\r\n ');
}

/** Identifiants de fuseaux (TZID) utilisés par un ensemble d'événements : paramètres TZID de toutes leurs propriétés. */
export function usedTzids(events: IcsComponent[]): Set<string> {
  const ids = new Set<string>();
  for (const event of events)
    for (const p of event.props) {
      const tzid = param(p, 'TZID');
      if (tzid) ids.add(tzid);
    }
  return ids;
}

const DEFAULT_HEADER: [string, string][] = [
  ['VERSION', '2.0'],
  ['PRODID', '-//grichard.eu//Outils ICS//FR'],
  ['CALSCALE', 'GREGORIAN'],
];

/**
 * `calendar` : VCALENDAR d'origine (VERSION, PRODID, CALSCALE, X-WR-CALNAME… sont repris) ;
 * `events` : composants VEVENT (leurs lignes d'origine sont écrites telles quelles) ;
 * `timezones` : VTIMEZONE disponibles, seuls ceux qu'utilisent les événements sont écrits ;
 * `method` : METHOD à écrire (par défaut : aucun, un import n'en a pas besoin).
 */
export function buildCalendar({
  calendar,
  events,
  timezones = [],
  method,
}: {
  calendar?: IcsComponent | null;
  events: IcsComponent[];
  timezones?: IcsComponent[];
  method?: string;
}): string {
  const header: string[] = [];
  const kept = new Set([
    'VERSION',
    'PRODID',
    'CALSCALE',
    'X-WR-CALNAME',
    'X-WR-TIMEZONE',
    'X-WR-CALDESC',
  ]);
  const fromSource = (calendar?.props ?? []).filter((p) => kept.has(p.name));
  if (!fromSource.some((p) => p.name === 'VERSION')) header.push('VERSION:2.0');
  for (const p of fromSource)
    header.push(
      `${p.name}${p.params.map(([k, v]) => `;${k}=${/[;:,]/.test(v) ? `"${v}"` : v}`).join('')}:${p.value}`,
    );
  if (!fromSource.some((p) => p.name === 'PRODID')) header.push(`PRODID:${DEFAULT_HEADER[1]?.[1]}`);
  if (method) header.push(`METHOD:${method}`);

  const wanted = usedTzids(events);
  const zones = timezones.filter((z) => wanted.has(propValue(z, 'TZID')));
  const seen = new Set<string>();
  const uniqueZones = zones.filter((z) => {
    const id = propValue(z, 'TZID');
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const lines = [
    'BEGIN:VCALENDAR',
    ...header,
    ...uniqueZones.flatMap((z) => z.lines),
    ...events.flatMap((e) => e.lines),
    'END:VCALENDAR',
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}

/** Texte brut -> valeur texte iCalendar. */
export const escapeText = (s: string): string =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** Nom de fichier sûr (sans extension) à partir d'un nom de fichier saisi par l'utilisateur. */
export const baseName = (filename: string): string =>
  filename
    .replace(/\.[^.]+$/, '')
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'calendrier';
