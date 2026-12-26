// Classeur Excel (.xlsx) d'une feuille, écrit sans dépendance : des fichiers XML dans une archive ZIP. Les textes sont écrits
// comme textes (jamais comme formules), les dates et heures comme de vraies dates Excel, donc triables et filtrables.
import { zipStore } from './zip.js';

export type XlsxCell = string | { kind: 'date' | 'time'; serial: number };

/** Limite d'Excel pour le texte d'une cellule. */
const MAX_TEXT = 32_767;
const EPOCH_DAYS = 25_569; // du 30/12/1899 (jour 0 d'Excel) au 1/1/1970

/** Numéro de jour Excel, ou null avant le 1er mars 1900 (le calendrier d'Excel y est faux). */
export function excelDay(y: number, mo: number, d: number): number | null {
  const serial = Date.UTC(y, mo - 1, d) / 86_400_000 + EPOCH_DAYS;
  return serial >= 61 ? serial : null;
}

const xml = (s: string): string =>
  s
    // Caractères interdits en XML 1.0, moitiés de paires isolées comprises
    // oxlint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '\ufffd')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** 0 -> A, 25 -> Z, 26 -> AA. */
export function columnName(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

const STYLE = { header: 1, date: 2, time: 3 } as const;
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006';
const TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

export function writeXlsx({
  sheet,
  headers,
  rows,
  widths = [],
  date,
}: {
  sheet: string;
  headers: string[];
  rows: XlsxCell[][];
  /** Largeur des colonnes, en caractères. */
  widths?: number[];
  date?: Date;
}): Uint8Array<ArrayBuffer> {
  const text = (ref: string, value: string, style = ''): string =>
    value
      ? `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${xml(value.slice(0, MAX_TEXT))}</t></is></c>`
      : '';
  const names = headers.map((_, i) => columnName(i));
  const body = rows.map((row, r) => {
    const cells = row.map((cell, i) => {
      const ref = `${names[i] ?? columnName(i)}${r + 2}`;
      return typeof cell === 'string'
        ? text(ref, cell)
        : `<c r="${ref}" s="${STYLE[cell.kind]}"><v>${cell.serial}</v></c>`;
    });
    return `<row r="${r + 2}">${cells.join('')}</row>`;
  });
  const title = headers.map((h, i) => text(`${names[i]}1`, h, ` s="${STYLE.header}"`)).join('');
  const cols = headers.map(
    (_, i) => `<col min="${i + 1}" max="${i + 1}" width="${widths[i] ?? 16}" customWidth="1"/>`,
  );
  const range = `A1:${names.at(-1) ?? 'A'}${rows.length + 1}`;
  const worksheet = [
    `${HEAD}<worksheet xmlns="${MAIN}">`,
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',
    `<cols>${cols.join('')}</cols>`,
    `<sheetData><row r="1">${title}</row>${body.join('')}</sheetData>`,
    `<autoFilter ref="${range}"/></worksheet>`,
  ].join('');
  // Un nom de feuille Excel : 31 caractères au plus, sans : \ / ? * [ ] ni apostrophe au bord
  const name =
    sheet
      .replace(/[:\\/?*[\]]/g, ' ')
      .replace(/^'+|'+$/g, '')
      .slice(0, 31)
      .trim() || 'Sheet1';

  return zipStore(
    [
      {
        name: '[Content_Types].xml',
        data: `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/></Types>`,
      },
      {
        name: '_rels/.rels',
        data: `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      },
      {
        name: 'xl/workbook.xml',
        data: `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets><sheet name="${xml(name)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        data: `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
      },
      {
        name: 'xl/styles.xml',
        // numFmt 14 : date courte du poste ; 20 : h:mm
        data: `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="20" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`,
      },
      { name: 'xl/worksheets/sheet1.xml', data: worksheet },
    ],
    date ? { date } : {},
  );
}
