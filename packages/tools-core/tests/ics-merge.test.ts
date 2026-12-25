import { describe, expect, it } from 'vitest';
import { mergeCalendars } from '../src/ics/merge.js';
import { parseIcs, propValue } from '../src/ics/parse.js';

const event = (uid: string, ...extra: string[]) => [
  'BEGIN:VEVENT',
  ...(uid ? [`UID:${uid}`] : []),
  ...extra,
  'END:VEVENT',
];
const file = (...lines: string[]) =>
  parseIcs(['BEGIN:VCALENDAR', 'VERSION:2.0', ...lines, 'END:VCALENDAR'].join('\r\n'));
const zone = (id: string, offset: string) => [
  'BEGIN:VTIMEZONE',
  `TZID:${id}`,
  'BEGIN:STANDARD',
  'DTSTART:16010101T000000',
  `TZOFFSETFROM:${offset}`,
  `TZOFFSETTO:${offset}`,
  'END:STANDARD',
  'END:VTIMEZONE',
];

describe('fusion de calendriers', () => {
  it('réunit les événements dans un seul calendrier valide, dans l’ordre des fichiers', () => {
    const r = mergeCalendars([file(...event('a')), file(...event('b'), ...event('c'))]);
    const out = parseIcs(r.text);
    expect(out.calendars).toHaveLength(1);
    expect(out.issues).toEqual([]);
    expect(out.events.map((e) => propValue(e, 'UID'))).toEqual(['a', 'b', 'c']);
    expect(r).toMatchObject({ events: 3, others: 0, duplicates: 0, outdated: 0 });
    expect(r.text).toMatch(/PRODID:/);
  });

  it('retire une copie identique, même exportée à une autre date', () => {
    const r = mergeCalendars([
      file(...event('a', 'DTSTAMP:20250101T000000Z', 'SUMMARY:Point')),
      file(...event('a', 'DTSTAMP:20260101T000000Z', 'SUMMARY:Point')),
    ]);
    expect(r).toMatchObject({ events: 1, duplicates: 1, outdated: 0 });
  });

  it('garde la version la plus récente, quel que soit l’ordre des fichiers', () => {
    const old = file(...event('a', 'SEQUENCE:9', 'SUMMARY:Ancien'));
    const recent = file(...event('a', 'SEQUENCE:10', 'SUMMARY:Nouveau'));
    for (const files of [
      [old, recent],
      [recent, old],
    ]) {
      const r = mergeCalendars(files);
      expect(r).toMatchObject({ events: 1, duplicates: 0, outdated: 1 });
      expect(r.text).toContain('SUMMARY:Nouveau');
    }
    const byDate = mergeCalendars([
      file(...event('a', 'LAST-MODIFIED:20260101T000000Z', 'SUMMARY:Nouveau')),
      file(...event('a', 'LAST-MODIFIED:20250101T000000Z', 'SUMMARY:Ancien')),
    ]);
    expect(byDate.text).toContain('SUMMARY:Nouveau');
  });

  it('garde une série et ses exceptions, qui partagent le même UID', () => {
    const r = mergeCalendars([
      file(...event('s', 'RRULE:FREQ=DAILY')),
      file(...event('s', 'RRULE:FREQ=DAILY'), ...event('s', 'RECURRENCE-ID:20250102T090000Z')),
    ]);
    expect(r).toMatchObject({ events: 2, duplicates: 1 });
  });

  it('sans UID, ne retire que les contenus identiques ; sans dédoublonnage, garde tout', () => {
    const files = [
      file(...event('', 'SUMMARY:X'), ...event('', 'SUMMARY:Y')),
      file(...event('', 'SUMMARY:X')),
    ];
    expect(mergeCalendars(files)).toMatchObject({ events: 2, duplicates: 1 });
    expect(mergeCalendars(files, { dedupe: false })).toMatchObject({ events: 3, duplicates: 0 });
  });

  it('garde les tâches et les journaux', () => {
    const r = mergeCalendars([
      file('BEGIN:VTODO', 'UID:t', 'END:VTODO'),
      file(...event('t'), 'BEGIN:VJOURNAL', 'UID:j', 'END:VJOURNAL'),
    ]);
    expect(r).toMatchObject({ events: 1, others: 2, duplicates: 0 });
    expect(r.text).toContain('BEGIN:VTODO');
    expect(r.text).toContain('BEGIN:VJOURNAL');
  });

  it('n’écrit un fuseau qu’une fois quand les règles sont les mêmes', () => {
    const one = file(
      ...zone('Bureau', '+0100'),
      ...event('a', 'DTSTART;TZID=Bureau:20250101T090000'),
    );
    const two = file(
      ...zone('Bureau', '+0100'),
      ...event('b', 'DTSTART;TZID=Bureau:20250101T090000'),
    );
    const r = mergeCalendars([one, two]);
    expect(parseIcs(r.text).timezones).toHaveLength(1);
    expect(r.renamedZones).toEqual([]);
  });

  it('renomme un fuseau de même nom mais de règles différentes, sans toucher aux textes', () => {
    const start = 'DTSTART;TZID=Bureau:20250101T090000';
    const third = event('c', 'DTSTART;VALUE=DATE-TIME;TZID="Bureau":20250101T090000');
    const r = mergeCalendars([
      file(...zone('Bureau', '+0100'), ...event('a', start)),
      file(...zone('Bureau', '-0500'), ...event('b', start, 'DESCRIPTION:voir ;TZID=Bureau: ici')),
      file(...zone('Bureau', '-0500'), ...third),
    ]);
    const out = parseIcs(r.text);
    expect(r.renamedZones).toEqual(['Bureau']);
    expect(out.timezones.map((z) => propValue(z, 'TZID'))).toEqual(['Bureau', 'Bureau (2)']);
    expect(r.text).toContain('DTSTART;TZID=Bureau:20250101T090000');
    expect(r.text).toContain('DTSTART;TZID="Bureau (2)":20250101T090000');
    expect(r.text).toContain('DTSTART;VALUE=DATE-TIME;TZID="Bureau (2)":20250101T090000');
    expect(r.text).toContain('DESCRIPTION:voir ;TZID=Bureau: ici');
  });

  it('un nom IANA désigne le même fuseau, même décrit autrement', () => {
    const r = mergeCalendars([
      file(
        ...zone('Europe/Paris', '+0100'),
        ...event('a', 'DTSTART;TZID=Europe/Paris:20250101T090000'),
      ),
      file(
        ...zone('Europe/Paris', '+0200'),
        ...event('b', 'DTSTART;TZID=Europe/Paris:20250101T090000'),
      ),
    ]);
    expect(r.renamedZones).toEqual([]);
    expect(parseIcs(r.text).timezones).toHaveLength(1);
  });

  it('nomme le calendrier : nom saisi (échappé), sinon nom commun aux fichiers', () => {
    const a = file('X-WR-CALNAME:Équipe', ...event('a'));
    const b = file('X-WR-CALNAME:Équipe', ...event('b'));
    const c = file('X-WR-CALNAME:Autre', ...event('c'));
    expect(mergeCalendars([a, b]).text).toContain('X-WR-CALNAME:Équipe\r\n');
    expect(mergeCalendars([a, c]).text).not.toContain('X-WR-CALNAME');
    expect(mergeCalendars([a, c], { name: ' Perso, pro ' }).text).toContain(
      'X-WR-CALNAME:Perso\\, pro\r\n',
    );
  });
});
