// Fusion de plusieurs calendriers en un seul fichier .ics. Les événements, tâches et journaux sont recopiés ligne à ligne ; un
// élément présent dans plusieurs fichiers (même UID et même RECURRENCE-ID) n'est gardé qu'une fois, dans sa version la plus récente.
import { buildCalendar, byteLength } from './build.js';
import { eventKey, eventUid, propValue, type IcsComponent, type ParsedIcs } from './parse.js';

const ITEMS = ['VEVENT', 'VTODO', 'VJOURNAL'];

export interface MergeResult {
  text: string;
  bytes: number;
  events: number;
  /** Tâches (VTODO) et journaux (VJOURNAL). */
  others: number;
  /** Copies identiques retirées. */
  duplicates: number;
  /** Versions plus anciennes d'un même élément, retirées. */
  outdated: number;
  /** Fuseaux de même nom mais de règles différentes, renommés pour ne décaler aucun événement. */
  renamedZones: string[];
}

function items(component: IcsComponent): IcsComponent[] {
  return component.children.flatMap((c) => (ITEMS.includes(c.type) ? [c] : items(c)));
}

/** Contenu sans la date d'export (DTSTAMP change à chaque export chez Google). */
const content = (c: IcsComponent): string =>
  c.lines.filter((l) => !/^DTSTAMP[;:]/i.test(l)).join('\n');

/** Version d'un élément : SEQUENCE, puis LAST-MODIFIED, puis DTSTAMP (dates UTC de même forme : l'ordre du texte suffit). */
function isNewer(a: IcsComponent, b: IcsComponent): boolean {
  const sequence = (c: IcsComponent) => Number(propValue(c, 'SEQUENCE')) || 0;
  if (sequence(a) !== sequence(b)) return sequence(a) > sequence(b);
  for (const name of ['LAST-MODIFIED', 'DTSTAMP']) {
    const [x, y] = [propValue(a, name).trim(), propValue(b, name).trim()];
    if (x !== y) return x > y;
  }
  return false;
}

/** Un nom IANA (« Europe/Paris ») désigne le même fuseau dans tous les fichiers, même si l'historique décrit varie. */
function isIana(tzid: string): boolean {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: tzid }));
  } catch {
    return false;
  }
}

/** Règles d'un fuseau : décalages et dates de changement, sans les noms ni les commentaires. */
const zoneRules = (zone: IcsComponent): string =>
  zone.children
    .map((c) =>
      [c.type, ...['DTSTART', 'TZOFFSETFROM', 'TZOFFSETTO', 'RRULE'].map((n) => propValue(c, n))]
        .join('|')
        .toUpperCase(),
    )
    .sort()
    .join('\n');

const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Copie d'un élément dont le paramètre TZID passe de `from` à `to` ; le texte des valeurs (titre, description) n'est pas touché. */
function withZone(component: IcsComponent, from: string, to: string): IcsComponent {
  const re = new RegExp(`^((?:[^":]|"[^"]*")*?;TZID=)("?)${escapeRegExp(from)}\\2(?=[;:])`, 'i');
  return {
    ...component,
    lines: component.lines.map((l) => l.replace(re, (_, head: string) => `${head}"${to}"`)),
    props: component.props.map((p) => ({
      ...p,
      params: p.params.map(([k, v]): [string, string] => [k, k === 'TZID' && v === from ? to : v]),
    })),
  };
}

function renameZone(zone: IcsComponent, to: string): IcsComponent {
  return {
    ...zone,
    lines: zone.lines.map((l) => (/^TZID[;:]/i.test(l) ? `TZID:${to}` : l)),
    props: zone.props.map((p) => (p.name === 'TZID' ? { ...p, params: [], value: to } : p)),
  };
}

const escapeText = (s: string): string =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');

/** Valeur d'en-tête commune à tous les calendriers, sinon rien. */
function shared(calendars: IcsComponent[], name: string): string {
  const values = new Set(calendars.map((c) => propValue(c, name)));
  return values.size === 1 ? ([...values][0] ?? '') : '';
}

/** `name` : nom du calendrier produit (par défaut, celui des fichiers s'ils portent tous le même). */
export function mergeCalendars(
  files: ParsedIcs[],
  { dedupe = true, name = '' }: { dedupe?: boolean; name?: string } = {},
): MergeResult {
  const zones = new Map<string, IcsComponent>();
  const renamedZones: string[] = [];
  const kept = new Map<string, IcsComponent>();
  let duplicates = 0;
  let outdated = 0;
  let alone = 0;

  for (const file of files) {
    const renames: [string, string][] = [];
    for (const zone of file.timezones) {
      const id = propValue(zone, 'TZID');
      const known = zones.get(id);
      if (!known) {
        zones.set(id, zone);
        continue;
      }
      if (isIana(id) || zoneRules(known) === zoneRules(zone)) continue;
      // Même nom, autres règles : un fuseau déjà renommé avec ces règles est réutilisé
      let n = 2;
      let to = `${id} (${n})`;
      for (let other = zones.get(to); other && zoneRules(other) !== zoneRules(zone);) {
        n += 1;
        to = `${id} (${n})`;
        other = zones.get(to);
      }
      if (!zones.has(to)) {
        zones.set(to, renameZone(zone, to));
        renamedZones.push(id);
      }
      renames.push([id, to]);
    }

    for (const original of items(file.root)) {
      let item = original;
      for (const [from, to] of renames) item = withZone(item, from, to);
      // Sans UID, seul un contenu identique permet de parler de doublon
      const key = !dedupe
        ? `#${(alone += 1)}`
        : `${item.type}|${eventUid(item) ? eventKey(item) : content(item)}`;
      const known = kept.get(key);
      if (!known) {
        kept.set(key, item);
        continue;
      }
      if (content(known) === content(item)) duplicates += 1;
      else outdated += 1;
      if (isNewer(item, known)) kept.set(key, item);
    }
  }

  const all = [...kept.values()];
  const calendars = files.flatMap((f) => f.calendars);
  const title = name.trim() ? escapeText(name.trim()) : shared(calendars, 'X-WR-CALNAME');
  const header = [
    ['CALSCALE', 'GREGORIAN'],
    ['X-WR-CALNAME', title],
    ['X-WR-TIMEZONE', shared(calendars, 'X-WR-TIMEZONE')],
  ].flatMap(([key = '', value = '']) => (value ? [{ name: key, params: [], value }] : []));
  const text = buildCalendar({
    calendar: { type: 'VCALENDAR', props: header, children: [], lines: [] },
    events: all,
    timezones: [...zones.values()],
  });
  const events = all.filter((c) => c.type === 'VEVENT').length;
  return {
    text,
    bytes: byteLength(text),
    events,
    others: all.length - events,
    duplicates,
    outdated,
    renamedZones: [...new Set(renamedZones)],
  };
}
