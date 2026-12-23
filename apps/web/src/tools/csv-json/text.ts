// Textes du convertisseur CSV <-> JSON (FR/EN). Les deux langues ont exactement les mêmes clés (vérifié par les tests unitaires).
// Les erreurs de syntaxe JSON viennent du formateur JSON (../json/text).
const s = (n: number): string => (n > 1 ? 's' : '');

export const CSV_JSON = {
  fr: {
    ui: {
      meta: {
        title: 'Convertir CSV en JSON, et JSON en CSV | Guillaume Richard',
        description:
          'Convertissez un CSV en JSON ou un JSON en CSV, dans les deux sens. Séparateur détecté, zéros de tête conservés, export prêt pour Excel. Rien n’est envoyé.',
        appDescription:
          'Outil gratuit pour convertir du CSV en JSON et du JSON en CSV dans le navigateur, sans envoi de données.',
      },
      name: 'Convertisseur CSV ↔ JSON',
      card: 'Un export de tableur en JSON, ou un JSON en tableau pour Excel, sans abîmer les codes ni les accents.',
      keywords:
        'csv json convertir convertisseur conversion excel tableur export import tableau point-virgule separateur tsv api donnees',
      h1: 'Convertisseur CSV ↔ JSON',
      intro:
        'Collez un CSV ou un JSON, ou ouvrez un fichier : la conversion est immédiate, dans les deux sens.',
      form: {
        direction: 'Sens de la conversion',
        directions: { 'csv-json': 'CSV vers JSON', 'json-csv': 'JSON vers CSV' },
        input: 'Texte à convertir',
        placeholder: 'nom;ville\nAnne;Lyon\nBob;Lille',
        open: 'Ouvrir un fichier',
        clear: 'Effacer',
        sample: 'Insérer un exemple',
        sampleText:
          'nom;code_postal;prix;actif;contact.ville\nAnne;01000;12,5;true;Bourg-en-Bresse\n"Durand; fils";75011;8;false;Paris\n',
        delimiter: 'Séparateur',
        auto: 'Détecter',
        delimiters: { ',': 'Virgule', ';': 'Point-virgule', '\t': 'Tabulation', '|': 'Barre |' },
        header: 'La première ligne contient les titres',
        types: 'Reconnaître les nombres, true/false et les cellules vides',
        readComma: 'Lire « 12,5 » comme un nombre',
        nested: 'Imbriquer les colonnes « a.b »',
        minify: 'JSON compact',
        writeComma: 'Écrire les nombres avec une virgule (Excel en français)',
        guard: 'Neutraliser les formules',
        bom: 'Fichier pour Excel (accents corrects)',
        column: 'colonne',
        value: 'valeur',
      },
      errors: {
        size: 'Ce fichier dépasse 5 Mo : trop lourd pour une conversion dans le navigateur.',
        binary:
          'Ce fichier n’est pas du texte. Pour un classeur Excel, utilisez « Enregistrer sous » et choisissez CSV.',
        read: 'Ce fichier n’a pas pu être lu.',
        tooLarge: 'Texte trop volumineux (5 millions de caractères au maximum).',
        unclosedQuote: (line: number) =>
          `Un guillemet ouvert à la ligne ${line} n’est jamais fermé. Ajoutez le guillemet manquant, ou changez de séparateur.`,
        json: (message: string, line: number, column: number) =>
          `JSON invalide, ligne ${line}, colonne ${column}. ${message}`,
        timeout: 'La conversion prend trop de temps. Essayez avec un fichier plus petit.',
      },
      results: {
        title: 'Résultat',
        empty: 'Le résultat s’affiche ici dès que vous collez un texte.',
        running: 'Conversion…',
        failed: 'Conversion impossible : voir l’erreur sous le texte.',
        summary: (rows: number, columns: number) =>
          `${rows} ligne${s(rows)}, ${columns} colonne${s(columns)}`,
        separator: (name: string) => `Séparateur : ${name.toLowerCase()}.`,
        output: { 'csv-json': 'JSON', 'json-csv': 'CSV' },
        copy: 'Copier le résultat',
        copied: 'Résultat copié',
        cut: 'Seul le début est affiché, pour garder la page fluide. « Copier » et « Télécharger » donnent le résultat complet.',
        download: 'Télécharger',
        preview: 'Aperçu du tableau',
        previewNote: (shown: number, total: number) =>
          `${shown} première${s(shown)} ligne${s(shown)} sur ${total}`,
        fileName: 'conversion',
      },
      warnings: {
        uneven: (n: number, line: number) =>
          `${n} ligne${s(n)} n’${n > 1 ? 'ont' : 'a'} pas le même nombre de colonnes que la première (voir ligne ${line}). Rien n’est perdu, mais vérifiez le séparateur.`,
        strayQuote: (n: number, line: number) =>
          `${n} cellule${s(n)} avec du texte après un guillemet fermant (voir ligne ${line}) : le texte est gardé.`,
        duplicateHeaders: (names: string) =>
          `Titres en double : ${names}. Un numéro a été ajouté pour garder toutes les colonnes.`,
        emptyHeaders: (n: number) =>
          n > 1
            ? `${n} colonnes sans titre ont reçu un nom.`
            : 'Une colonne sans titre a reçu un nom.',
        decimalComma: (n: number) =>
          `${n} valeur${s(n)} à virgule, comme « 12,5 », ${n > 1 ? 'restent' : 'reste'} du texte. Pour convertir, cochez l’option « comme un nombre ».`,
        longNumbers: {
          'csv-json': (n: number) =>
            `${n} nombre${s(n)} de plus de 15 chiffres ${n > 1 ? 'restent' : 'reste'} du texte : en JSON, ${n > 1 ? 'ils seraient arrondis' : 'il serait arrondi'} par la plupart des logiciels.`,
          'json-csv': (n: number) =>
            `${n} nombre${s(n)} de plus de 15 chiffres : le CSV est exact, mais Excel ${n > 1 ? 'les ' : 'l’'}arrondira à l’ouverture. Importez la colonne comme du texte.`,
        },
        unwrapped: (name: string) =>
          `Le tableau vient de la liste « ${name} ». Les autres champs du document ne sont pas repris.`,
        lists: (n: number) =>
          `${n} liste${s(n)} dans une cellule : ${n > 1 ? 'elles sont écrites' : 'elle est écrite'} en JSON, faute d’équivalent en CSV.`,
        formulas: (n: number) =>
          `${n} cellule${s(n)} commence${n > 1 ? 'nt' : ''} par =, +, - ou @ : Excel pourrait ${n > 1 ? 'les' : 'la'} lire comme une formule. Si les données viennent d’un tiers, cochez « Neutraliser les formules ».`,
        duplicateKeys: (names: string) =>
          `Clés en double dans un même objet : ${names}. Seule la dernière valeur est gardée.`,
      },
      privacy: 'Vos données restent dans votre navigateur : rien n’est envoyé ni enregistré.',
      seo: {
        whatTitle: 'Ce que fait le convertisseur',
        what: [
          [
            'Il lit les CSV réels',
            'Séparateur détecté, guillemets, sauts de ligne dans une cellule, accents d’un export Excel ancien.',
          ],
          [
            'Il respecte les codes',
            'Un code postal « 01000 », un numéro en « +33 » ou un identifiant de 20 chiffres restent intacts.',
          ],
          [
            'Il aplatit le JSON',
            'Un objet dans un objet devient une colonne « contact.ville ». L’inverse est possible aussi.',
          ],
          [
            'Il signale les pièges',
            'Lignes irrégulières, titres en double, nombres qu’Excel arrondirait, cellules lues comme des formules.',
          ],
        ],
        howTitle: 'Comment se fait la conversion',
        how: 'Du CSV vers le JSON, chaque ligne devient un objet dont les clés sont les titres de colonnes. Du JSON vers le CSV, l’outil réunit toutes les clés rencontrées pour former les colonnes, et laisse vide ce qui manque. Le CSV produit suit la RFC 4180. L’aperçu montre les premières lignes telles qu’elles ont été comprises : un coup d’œil suffit pour repérer un mauvais séparateur.',
        faq: [
          [
            'Pourquoi mon CSV utilise-t-il des points-virgules ?',
            'En France, la virgule sert aux décimales : Excel sépare donc les colonnes par des points-virgules. L’outil le détecte. Pour ouvrir un CSV dans un Excel en français, gardez le point-virgule.',
          ],
          [
            'Pourquoi certains nombres restent-ils entre guillemets ?',
            'Parce que ce sont probablement des codes. Un zéro de tête, un « + » ou plus de 15 chiffres seraient perdus dans un nombre JSON. L’outil préfère garder le texte exact.',
          ],
          [
            'Puis-je convertir un fichier Excel (.xlsx) ?',
            'Pas directement. Dans Excel, utilisez « Enregistrer sous », choisissez un format CSV, puis ouvrez ce fichier ici.',
          ],
          [
            'Que deviennent les listes d’un JSON ?',
            'Une cellule ne peut contenir qu’une valeur : la liste y est écrite en JSON, par exemple ["a","b"]. Si votre document contient une seule liste d’objets, c’est elle qui devient le tableau.',
          ],
          [
            'Mes données sont-elles envoyées ?',
            'Non. La conversion se fait dans votre navigateur et rien n’est gardé. Vous pouvez y passer un export de clients ou de comptes sans le confier à un tiers.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: ['ouvrir-csv-excel-accents-colonnes-zeros', 'erreurs-json-courantes-corriger'],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Convert CSV to JSON and JSON to CSV | Guillaume Richard',
        description:
          'Convert CSV to JSON or JSON to CSV, both ways. Delimiter detected, leading zeros kept, export ready for Excel. Nothing is sent. Free.',
        appDescription:
          'Free tool to convert CSV to JSON and JSON to CSV in the browser, with no data sent.',
      },
      name: 'CSV ↔ JSON converter',
      card: 'A spreadsheet export to JSON, or JSON to a table for Excel, without damaging codes or accents.',
      keywords:
        'csv json convert converter conversion excel spreadsheet export import table semicolon delimiter tsv api data',
      h1: 'CSV ↔ JSON converter',
      intro: 'Paste some CSV or JSON, or open a file: the conversion is immediate, both ways.',
      form: {
        direction: 'Direction',
        directions: { 'csv-json': 'CSV to JSON', 'json-csv': 'JSON to CSV' },
        input: 'Text to convert',
        placeholder: 'name,city\nAnne,London\nBob,Leeds',
        open: 'Open a file',
        clear: 'Clear',
        sample: 'Insert an example',
        sampleText:
          'name,zip,price,active,contact.city\nAnne,02108,12.5,true,Boston\n"Smith, Bob",60601,8,false,Chicago\n',
        delimiter: 'Delimiter',
        auto: 'Detect',
        delimiters: { ',': 'Comma', ';': 'Semicolon', '\t': 'Tab', '|': 'Pipe |' },
        header: 'The first row contains the headers',
        types: 'Recognize numbers, true/false and empty cells',
        readComma: 'Read “12,5” as a number',
        nested: 'Nest “a.b” columns',
        minify: 'Compact JSON',
        writeComma: 'Write numbers with a decimal comma',
        guard: 'Neutralize formulas',
        bom: 'File for Excel (correct accents)',
        column: 'column',
        value: 'value',
      },
      errors: {
        size: 'This file is over 5 MB: too large to convert in the browser.',
        binary: 'This file is not text. For an Excel workbook, use “Save as” and choose CSV.',
        read: 'This file could not be read.',
        tooLarge: 'Text too large (5 million characters at most).',
        unclosedQuote: (line: number) =>
          `A quote opened on line ${line} is never closed. Add the missing quote, or change the delimiter.`,
        json: (message: string, line: number, column: number) =>
          `Invalid JSON, line ${line}, column ${column}. ${message}`,
        timeout: 'The conversion is taking too long. Try with a smaller file.',
      },
      results: {
        title: 'Result',
        empty: 'The result appears here as soon as you paste some text.',
        running: 'Converting…',
        failed: 'Conversion failed: see the error below the text.',
        summary: (rows: number, columns: number) =>
          `${rows} row${rows === 1 ? '' : 's'}, ${columns} column${columns === 1 ? '' : 's'}`,
        separator: (name: string) => `Delimiter: ${name.toLowerCase()}.`,
        output: { 'csv-json': 'JSON', 'json-csv': 'CSV' },
        copy: 'Copy the result',
        copied: 'Result copied',
        cut: 'Only the beginning is shown, to keep the page smooth. “Copy” and “Download” give the full result.',
        download: 'Download',
        preview: 'Table preview',
        previewNote: (shown: number, total: number) =>
          `First ${shown > 1 ? `${shown} rows` : 'row'} of ${total}`,
        fileName: 'conversion',
      },
      warnings: {
        uneven: (n: number, line: number) =>
          `${n} row${s(n)} ${n > 1 ? 'do' : 'does'} not have the same number of columns as the first one (see line ${line}). Nothing is lost, but check the delimiter.`,
        strayQuote: (n: number, line: number) =>
          `${n} cell${s(n)} with text after a closing quote (see line ${line}): the text is kept.`,
        duplicateHeaders: (names: string) =>
          `Duplicate headers: ${names}. A number was added to keep every column.`,
        emptyHeaders: (n: number) =>
          n > 1
            ? `${n} columns without a header were given a name.`
            : 'One column without a header was given a name.',
        decimalComma: (n: number) =>
          `${n} value${s(n)} with a comma, such as “12,5”, ${n > 1 ? 'stay' : 'stays'} as text. To convert, tick the “as a number” option.`,
        longNumbers: {
          'csv-json': (n: number) =>
            `${n} number${s(n)} over 15 digits ${n > 1 ? 'stay' : 'stays'} as text: in JSON, most software would round ${n > 1 ? 'them' : 'it'}.`,
          'json-csv': (n: number) =>
            `${n} number${s(n)} over 15 digits: the CSV is exact, but Excel will round ${n > 1 ? 'them' : 'it'} on opening. Import the column as text.`,
        },
        unwrapped: (name: string) =>
          `The table comes from the “${name}” list. The other fields of the document are not included.`,
        lists: (n: number) =>
          `${n} list${s(n)} inside a cell: written as JSON, since CSV has no equivalent.`,
        formulas: (n: number) =>
          `${n} cell${s(n)} start${n > 1 ? '' : 's'} with =, +, - or @: Excel could read ${n > 1 ? 'them' : 'it'} as a formula. If the data comes from a third party, tick “Neutralize formulas”.`,
        duplicateKeys: (names: string) =>
          `Duplicate keys in the same object: ${names}. Only the last value is kept.`,
      },
      privacy: 'Your data stays in your browser: nothing is sent or stored.',
      seo: {
        whatTitle: 'What the converter does',
        what: [
          [
            'It reads real-life CSV',
            'Delimiter detected, quotes, line breaks inside a cell, accents from an old Excel export.',
          ],
          [
            'It respects codes',
            'A “02108” zip code, a “+44” phone number or a 20-digit identifier stay intact.',
          ],
          [
            'It flattens JSON',
            'An object inside an object becomes a “contact.city” column. The reverse is possible too.',
          ],
          [
            'It points out traps',
            'Uneven rows, duplicate headers, numbers Excel would round, cells read as formulas.',
          ],
        ],
        howTitle: 'How the conversion works',
        how: 'From CSV to JSON, each row becomes an object whose keys are the column headers. From JSON to CSV, the tool gathers every key it meets to form the columns, and leaves blank what is missing. The CSV output follows RFC 4180. The preview shows the first rows as they were understood: one look is enough to spot a wrong delimiter.',
        faq: [
          [
            'Why does my CSV use semicolons?',
            'In several European countries the comma is the decimal mark, so Excel separates columns with semicolons. The tool detects it. To open a CSV in such an Excel, keep the semicolon.',
          ],
          [
            'Why do some numbers stay in quotes?',
            'Because they are probably codes. A leading zero, a “+” or more than 15 digits would be lost in a JSON number. The tool prefers to keep the exact text.',
          ],
          [
            'Can I convert an Excel file (.xlsx)?',
            'Not directly. In Excel, use “Save as”, choose a CSV format, then open that file here.',
          ],
          [
            'What happens to lists in a JSON document?',
            'A cell can hold only one value: the list is written in it as JSON, for example ["a","b"]. If your document contains a single list of objects, that list becomes the table.',
          ],
          [
            'Is my data sent anywhere?',
            'No. The conversion runs in your browser and nothing is kept. You can process a customer or account export without handing it to a third party.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: [
        'open-csv-excel-accents-columns-leading-zeros',
        'common-json-errors-how-to-fix',
      ],
    },
  },
};
