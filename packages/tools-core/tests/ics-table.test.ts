import { describe, expect, it } from 'vitest';
import { eventDate } from '../src/ics/dates.js';
import {
  calendarFromTable,
  guessMapping,
  guessOrder,
  parseDay,
  parseTime,
  type FromTable,
} from '../src/ics/from-table.js';
import { parseIcs, propValue, unescapeText } from '../src/ics/parse.js';
import {
  calendarTable,
  cellText,
  tableToCsv,
  tableToXlsx,
  TABLE_COLUMNS,
  type TableLabels,
} from '../src/ics/to-table.js';
import { columnName, excelDay, writeXlsx } from '../src/xlsx.js';

const zone = 'Europe/Paris';
const labels = {
  columns: Object.fromEntries(TABLE_COLUMNS.map((c) => [c, c])),
  yes: 'oui',
  no: 'non',
} as TableLabels;
const ics = (...lines: string[]) =>
  parseIcs(['BEGIN:VCALENDAR', 'VERSION:2.0', ...lines, 'END:VCALENDAR'].join('\r\n'));
const event = (...lines: string[]) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'];

describe('calendrier -> tableau', () => {
  const row = (...lines: string[]) => {
    const t = calendarTable(ics(...event(...lines)), { zone });
    const r = t.rows[0]!;
    return { t, cell: (c: (typeof TABLE_COLUMNS)[number]) => cellText(r, c, labels) };
  };

  it('écrit les heures dans le fuseau demandé, été comme hiver', () => {
    const summer = row('DTSTART:20250715T070000Z', 'DTEND:20250715T233000Z');
    expect([summer.cell('startTime'), summer.cell('endDate'), summer.cell('endTime')]).toEqual([
      '09:00',
      '2025-07-16',
      '01:30',
    ]);
    expect(row('DTSTART:20250115T080000Z').cell('startTime')).toBe('09:00');
    expect(row('DTSTART;TZID=America/New_York:20250115T090000').cell('startTime')).toBe('15:00');
    expect(row('DTSTART;TZID=Romance Standard Time:20250115T090000').cell('startTime')).toBe(
      '09:00',
    );
  });

  it('un horaire flottant ou de fuseau inconnu reste tel qu’écrit, et le fuseau inconnu est signalé', () => {
    expect(row('DTSTART:20250115T090000').cell('startTime')).toBe('09:00');
    const r = row('DTSTART;TZID=Chez moi:20250115T090000');
    expect(r.cell('startTime')).toBe('09:00');
    expect(r.t.unknownZones).toEqual(['Chez moi']);
  });

  it('jour entier : le dernier jour est inclus, sans heure', () => {
    const r = row('DTSTART;VALUE=DATE:20250110', 'DTEND;VALUE=DATE:20250113');
    expect([r.cell('startDate'), r.cell('endDate'), r.cell('startTime'), r.cell('allDay')]).toEqual(
      ['2025-01-10', '2025-01-12', '', 'oui'],
    );
    expect(row('DTSTART;VALUE=DATE:20250110').cell('endDate')).toBe('2025-01-10');
  });

  it('calcule la fin à partir de DURATION', () => {
    expect(row('DTSTART:20250115T080000Z', 'DURATION:PT1H30M').cell('endTime')).toBe('10:30');
    expect(row('DTSTART;TZID=Europe/Paris:20250115T080000', 'DURATION:PT1H').cell('endTime')).toBe(
      '09:00',
    );
  });

  it('trie par date, compte les séries et les événements sans date, retire les colonnes vides', () => {
    const t = calendarTable(
      ics(
        ...event('SUMMARY:C'),
        ...event('SUMMARY:B', 'DTSTART:20250202T080000Z', 'RRULE:FREQ=WEEKLY'),
        ...event('SUMMARY:A', 'DTSTART:20250101T080000Z'),
      ),
      { zone },
    );
    expect(t.rows.map((r) => r.text.title)).toEqual(['A', 'B', 'C']);
    expect(t).toMatchObject({ recurring: 1, undated: 1 });
    expect(t.columns).toEqual([
      'title',
      'startDate',
      'startTime',
      'endDate',
      'endTime',
      'recurrence',
    ]);
  });

  it('CSV : guillemets, sauts de ligne, participants et formules neutralisées', () => {
    const t = calendarTable(
      ics(
        ...event(
          'SUMMARY:=HYPERLINK("http://x")',
          'DTSTART:20250101T080000Z',
          'LOCATION:+33 1 23 45',
          'DESCRIPTION:a\\nb\\, c',
          'ATTENDEE;CN=Anne:mailto:anne@example.com',
          'ATTENDEE:mailto:bob@example.com',
        ),
      ),
      { zone },
    );
    const csv = tableToCsv(t, labels, ',');
    expect(csv).toContain(`"'=HYPERLINK(""http://x"")"`);
    expect(csv).toContain('+33 1 23 45');
    expect(csv).not.toContain("'+33");
    expect(csv).toContain('"a\nb, c"');
    expect(csv).toContain('Anne <anne@example.com>; bob@example.com');
  });
});

describe('classeur Excel', () => {
  const xmlOf = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

  it('écrit de vraies dates, et des textes jamais exécutés comme formules', () => {
    const t = calendarTable(ics(...event('SUMMARY:=1+1 & <b>', 'DTSTART:20250115T080000Z')), {
      zone,
    });
    const out = xmlOf(tableToXlsx(t, labels, 'Agenda: [perso]'));
    expect(out).toContain('<t xml:space="preserve">=1+1 &amp; &lt;b&gt;</t>');
    expect(out).not.toContain('<f>');
    expect(out).toContain('<c r="B2" s="2"><v>45672</v></c>'); // 15/01/2025
    expect(out).toContain('<c r="C2" s="3"><v>0.375</v></c>'); // 9 h
    expect(out).toContain('name="Agenda   perso"');
  });

  it('numéros de jour et noms de colonnes', () => {
    expect(excelDay(1970, 1, 1)).toBe(25569);
    expect(excelDay(1604, 1, 1)).toBeNull(); // anniversaires sans année d'Apple
    expect([0, 25, 26, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'ZZ', 'AAA']);
  });

  it('retire les caractères interdits en XML', () => {
    const out = xmlOf(writeXlsx({ sheet: '', headers: ['x'], rows: [['a\u0001b\ud800']] }));
    expect(out).toContain('>ab\ufffd<');
    expect(out).toContain('name="Sheet1"');
  });
});

describe('tableau -> calendrier', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const run = (text: string, more = {}) => {
    const r = calendarFromTable(text, { zone, now, ...more });
    if (!r.ok) throw new Error(r.error);
    return r as Extract<FromTable, { ok: true }>;
  };
  const read = (text: string) => parseIcs(text).events;

  it('lit le format de Google Agenda, et le fuseau change selon la saison', () => {
    const r = run(
      'Subject,Start Date,Start Time,End Date,End Time,All Day Event,Description,Location,Private\n' +
        '"Point, équipe",07/15/2025,9:00 AM,07/15/2025,10:30 AM,False,"Ligne 1\nLigne 2",Salle A;B,True\n' +
        'Congés,01/20/2025,,01/22/2025,,True,,,\n',
    );
    expect(r).toMatchObject({
      events: 2,
      errors: [],
      order: 'mdy',
      orderSure: true,
      withoutEnd: 0,
    });
    const [a, b] = read(r.text);
    expect(propValue(a!, 'DTSTART')).toBe('20250715T070000Z');
    expect(propValue(a!, 'DTEND')).toBe('20250715T083000Z');
    expect(unescapeText(propValue(a!, 'SUMMARY'))).toBe('Point, équipe');
    expect(unescapeText(propValue(a!, 'DESCRIPTION'))).toBe('Ligne 1\nLigne 2');
    expect(propValue(a!, 'CLASS')).toBe('PRIVATE');
    expect(propValue(b!, 'DTSTART')).toBe('20250120');
    expect(propValue(b!, 'DTEND')).toBe('20250123');
    expect(parseIcs(r.text).issues).toEqual([]);
  });

  it('lit des cellules collées depuis un Excel français (tabulations)', () => {
    const r = run(
      'Objet\tDate de début\tHeure de début\tHeure de fin\nRéunion\t15/01/2025\t9h30\t10h\n',
    );
    expect(r).toMatchObject({ events: 1, order: 'dmy' });
    expect(propValue(read(r.text)[0]!, 'DTSTART')).toBe('20250115T083000Z');
    expect(propValue(read(r.text)[0]!, 'DTEND')).toBe('20250115T090000Z');
  });

  it('accepte date et heure dans la même cellule, et une fin après minuit', () => {
    const r = run('title,start,end\nA,2025-01-10 09:00,2025-01-10 10:00\n');
    expect(propValue(read(r.text)[0]!, 'DTEND')).toBe('20250110T090000Z');
    const night = run('title,date,start time,end time\nGarde,2025-01-10,22:00,02:00\n');
    expect(propValue(read(night.text)[0]!, 'DTEND')).toBe('20250111T010000Z');
  });

  it('signale les lignes illisibles avec leur numéro, sans bloquer les autres', () => {
    const r = run(
      'titre;date;heure;fin\nA;31/02/2025;;\nB;10/01/2025;midi;\nC;10/01/2025;;09/01/2025\nD;10/01/2025;9:00;\n;;;\n',
    );
    expect(r.errors).toEqual([
      { line: 2, code: 'startDate', value: '31/02/2025' },
      { line: 3, code: 'startTime', value: 'midi' },
      { line: 4, code: 'endBeforeStart', value: '09/01/2025' },
    ]);
    expect(r).toMatchObject({ events: 1, withoutEnd: 1 });
    expect(propValue(read(r.text)[0]!, 'DTEND')).toBe('20250110T090000Z'); // une heure par défaut
  });

  it('ordre jour/mois : déduit, incertain ou imposé', () => {
    expect(guessOrder(['01/02/2025', '13/02/2025'], 'mdy')).toEqual({ order: 'dmy', sure: true });
    expect(guessOrder(['01/02/2025'], 'mdy')).toEqual({ order: 'mdy', sure: false });
    expect(guessOrder(['2025-01-02'], 'mdy').sure).toBe(true);
    expect(run('titre;date\nA;03/02/2025\n', { order: 'mdy' }).text).toContain('20250302');
  });

  it('identifiants stables d’un import à l’autre, et distincts pour deux lignes identiques', () => {
    const text = 'titre;date\nA;03/02/2025\nA;03/02/2025\n';
    const uids = (s: string) => read(s).map((e) => propValue(e, 'UID'));
    expect(uids(run(text).text)).toEqual(uids(run(text).text));
    expect(new Set(uids(run(text).text)).size).toBe(2);
  });

  it('dit ce qui manque : colonne de date, lignes, guillemet', () => {
    const o = { zone };
    expect(calendarFromTable('a,b\n1,2\n', o)).toMatchObject({
      ok: false,
      error: 'noStart',
      headers: ['a', 'b'],
    });
    expect(calendarFromTable('titre;date\n', o)).toMatchObject({ ok: false, error: 'empty' });
    expect(calendarFromTable('titre;date\n"A;1', o)).toMatchObject({
      ok: false,
      error: 'unclosedQuote',
      line: 2,
    });
    expect(guessMapping(['Objet', 'Début', 'Fin', 'Lieu'])).toEqual({
      title: 0,
      startDate: 1,
      endDate: 2,
      location: 3,
    });
  });

  it('heures et dates : formes acceptées et refusées', () => {
    expect(
      ['9:30', '09:30:00', '9h30', '9h', '9 AM', '12 am', '12:15 p.m.', '9:30 PM'].map(parseTime),
    ).toEqual([570, 570, 570, 540, 540, 0, 735, 1290]);
    expect(['9', '25:00', '9:75', '13 PM', 'midi', ''].map(parseTime)).toEqual([
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(parseDay('2025-01-10T09:00:00', 'dmy')).toEqual({
      day: { y: 2025, mo: 1, d: 10 },
      rest: '09:00:00',
    });
    expect(parseDay('1/2/25', 'mdy')?.day).toEqual({ y: 2025, mo: 1, d: 2 });
    expect(parseDay('bientôt', 'dmy')).toBeNull();
  });

  it('aller-retour : un calendrier exporté en CSV redevient le même calendrier', () => {
    const source = ics(
      ...event(
        'SUMMARY:Point',
        'DTSTART:20250715T070000Z',
        'DTEND:20250715T080000Z',
        'LOCATION:Lyon',
      ),
      ...event('SUMMARY:Congés', 'DTSTART;VALUE=DATE:20250801', 'DTEND;VALUE=DATE:20250804'),
    );
    const french = {
      yes: 'oui',
      no: 'non',
      columns: {
        ...labels.columns,
        title: 'Titre',
        startDate: 'Date de début',
        startTime: 'Heure de début',
        endDate: 'Date de fin',
        endTime: 'Heure de fin',
        allDay: 'Journée entière',
        location: 'Lieu',
      },
    };
    const back = run(tableToCsv(calendarTable(source, { zone }), french, ';'));
    const key = (e: ReturnType<typeof read>[number]) =>
      ['SUMMARY', 'LOCATION']
        .map((n) => propValue(e, n))
        .concat(String(eventDate(e, 'DTSTART')?.ms), String(eventDate(e, 'DTEND')?.ms));
    expect(read(back.text).map(key)).toEqual(source.events.map(key));
  });
});
