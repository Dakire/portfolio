import { describe, expect, it } from 'vitest';
import { parseIcs, propValue } from '../src/ics/parse.js';
import { normalizeDate, repairCalendar } from '../src/ics/repair.js';

const HEAD = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Test//FR'];
const file = (...lines: string[]) => [...HEAD, ...lines, 'END:VCALENDAR', ''].join('\r\n');
const event = (...lines: string[]) => [
  'BEGIN:VEVENT',
  'UID:a',
  'DTSTAMP:20250101T000000Z',
  'SUMMARY:Point',
  ...lines,
  'END:VEVENT',
];
const now = new Date('2026-01-01T00:00:00Z');
const run = (text: string) => {
  const r = repairCalendar(text, { now });
  return { ...r, codes: r.findings.map((f) => f.code).sort(), out: parseIcs(r.text) };
};
/** Un fichier réparé, repassé dans l'outil, ne doit plus rien signaler de réparable. */
const stable = (text: string) => run(run(text).text).findings.filter((f) => f.fixed);

describe('réparation d’un fichier ICS', () => {
  it('un fichier correct est déclaré valide et rendu tel quel', () => {
    const text = file(
      ...event(
        'DTSTART:20250110T090000Z',
        'DTEND:20250110T100000Z',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'TRIGGER:-PT10M',
        'END:VALARM',
      ),
    );
    const r = run(text);
    expect(r).toMatchObject({ valid: true, findings: [], events: 1 });
    expect(r.text).toBe(text);
  });

  it('structure : enveloppe absente, en-tête incomplet, blocs non fermés, texte autour', () => {
    const bare = event('DTSTART:20250110T090000Z').join('\r\n');
    expect(run(bare).codes).toEqual(['noCalendar', 'prodid', 'unclosed', 'version']);
    const open = [
      ...HEAD,
      ...event('DTSTART:20250110T090000Z').slice(0, -1),
      ...event('DTSTART:20250111T090000Z').map((l) => l.replace('UID:a', 'UID:b')),
    ].join('\r\n');
    const r = run(open);
    expect(r.codes).toEqual(['unclosed']);
    expect(r.events).toBe(2);
    expect(r.out.issues).toEqual([]);
    expect(run(`bonjour\r\n${file(...event('DTSTART:20250110T090000Z'))}merci`).codes).toEqual([
      'outside',
    ]);
    for (const t of [bare, open]) expect(stable(t)).toEqual([]);
  });

  it('recolle un texte coupé par un retour à la ligne, même s’il ressemble à une propriété', () => {
    const r = run(
      file(
        ...event(
          'DTSTART:20250110T090000Z',
          'DESCRIPTION:Ordre du jour',
          'Zoom: https://example.com/x',
          'à bientôt',
        ),
      ),
    );
    expect(r.codes).toEqual(['brokenText']);
    expect(propValue(r.out.events[0]!, 'DESCRIPTION')).toBe(
      'Ordre du jour\\nZoom: https://example.com/x\\nà bientôt',
    );
  });

  it('réunit plusieurs calendriers mis bout à bout', () => {
    const r = run(
      file(...event('DTSTART:20250110T090000Z')) +
        file(...event('DTSTART:20250111T090000Z')).replace('UID:a', 'UID:b'),
    );
    expect(r.codes).toEqual(['severalCalendars']);
    expect(r.out.calendars).toHaveLength(1);
    expect(r.events).toBe(2);
  });

  it('ajoute UID et DTSTAMP, retire un événement sans date en le nommant', () => {
    const r = run(
      file(
        'BEGIN:VEVENT',
        'SUMMARY:Sans rien',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'SUMMARY:Daté',
        'DTSTART:20250110T090000Z',
        'END:VEVENT',
      ),
    );
    expect(r.codes).toEqual(['dtstamp', 'noStart', 'uid']);
    expect(r.findings.find((f) => f.code === 'noStart')?.examples).toEqual(['Sans rien']);
    expect(r.events).toBe(1);
    expect(propValue(r.out.events[0]!, 'UID')).toMatch(/@grichard\.eu$/);
  });

  it('dates : formes ISO, VALUE=DATE oublié ou en trop', () => {
    expect(normalizeDate('2025-01-15T09:30:00+01:00')).toBe('20250115T083000Z');
    expect(normalizeDate('2025-01-15 09:30')).toBe('20250115T093000');
    expect(normalizeDate('2025-02-31')).toBeNull();
    const r = run(file(...event('DTSTART:2025-01-10', 'DTEND;VALUE=DATE:20250111')));
    expect(r.codes).toEqual(['dateFormat', 'dateValue']);
    expect(r.text).toContain('DTSTART;VALUE=DATE:20250110');
    const t = run(file(...event('DTSTART;VALUE=DATE:20250110T090000Z')));
    expect(t.text).toContain('DTSTART:20250110T090000Z');
  });

  it('fins impossibles : avant le début, le même jour entier, ou en double avec DURATION', () => {
    for (const lines of [
      ['DTSTART:20250110T090000Z', 'DTEND:20250110T080000Z'],
      ['DTSTART;VALUE=DATE:20250110', 'DTEND;VALUE=DATE:20250110'],
      ['DTSTART:20250110T090000Z', 'DTEND;VALUE=DATE:20250111'],
    ]) {
      const r = run(file(...event(...lines)));
      expect(r.codes).toEqual(['endBeforeStart']);
      expect(r.text).not.toContain('DTEND');
    }
    const both = run(
      file(...event('DTSTART:20250110T090000Z', 'DTEND:20250110T100000Z', 'DURATION:PT1H')),
    );
    expect(both.codes).toEqual(['endAndDuration']);
  });

  it('identifiants en double : copie retirée, autre événement gardé sous un nouvel identifiant', () => {
    const [a, b] = [event('DTSTART:20250110T090000Z'), event('DTSTART:20250111T090000Z')];
    const r = run(file(...a, ...a, ...b));
    expect(r.codes).toEqual(['duplicate', 'sameUid']);
    expect(new Set(r.out.events.map((e) => propValue(e, 'UID'))).size).toBe(2);
    // Une exception de série partage l'identifiant de sa série : c'est normal
    expect(
      run(
        file(
          ...event('DTSTART:20250110T090000Z', 'RRULE:FREQ=DAILY'),
          ...event('DTSTART:20250111T100000Z', 'RECURRENCE-ID:20250111T090000Z'),
        ),
      ).valid,
    ).toBe(true);
  });

  it('fuseaux : nom Windows sans définition traduit, nom inconnu signalé sans correction', () => {
    const r = run(file(...event('DTSTART;TZID=Romance Standard Time:20250110T090000')));
    expect(r.codes).toEqual(['zoneName']);
    expect(r.text).toContain('DTSTART;TZID=Europe/Paris:20250110T090000');
    const u = run(file(...event('DTSTART;TZID=Chez moi:20250110T090000')));
    expect(u.findings).toMatchObject([
      { code: 'zoneUnknown', fixed: false, examples: ['Chez moi'] },
    ]);
  });

  it('remarques sans conséquence : fins de ligne, lignes longues, METHOD', () => {
    const text = file(...event('DTSTART:20250110T090000Z', `DESCRIPTION:${'é'.repeat(80)}`))
      .replace('PRODID', 'METHOD:PUBLISH\r\nPRODID')
      .replace(/\r\n/g, '\n');
    const r = run(text);
    expect(r.codes).toEqual(['lineEndings', 'longLines', 'method']);
    expect(r.valid).toBe(true);
    expect(r.text.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(r.text).not.toContain('METHOD');
  });

  it('un calendrier vide ou un texte quelconque ne donne aucun fichier', () => {
    expect(run(file())).toMatchObject({ codes: ['noEvents'], text: '' });
    expect(run('bonjour').codes).toEqual(['noEvents', 'outside']);
  });
});
