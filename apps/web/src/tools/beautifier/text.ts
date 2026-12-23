// Textes du formateur de code (FR/EN). Les deux langues ont exactement les mêmes clés (vérifié par les tests unitaires).
// Les erreurs de syntaxe JSON viennent du formateur JSON (../json/text).
import type { CodeLanguage, SqlDialect } from '@grichard/tools-core/code-language';
import type { PowerShellErrorCode } from './format';
import type { XmlErrorCode } from '@grichard/tools-core/xml';

const LANGUAGES: Record<CodeLanguage, string> = {
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  less: 'Less',
  js: 'JavaScript (JSX)',
  ts: 'TypeScript (TSX)',
  php: 'PHP',
  python: 'Python',
  powershell: 'PowerShell',
  json: 'JSON',
  yaml: 'YAML',
  markdown: 'Markdown',
  sql: 'SQL',
  xml: 'XML, SVG',
};
type Position = { line: number; column: number } | null;
type XmlMessages = Record<XmlErrorCode, (names: string[]) => string>;
const SAMPLE =
  'function total(items,rate=0.2){const sum=items.reduce((a,{price,quantity})=>a+price*quantity,0);if(sum===0){return null}return {sum,tax:sum*rate,total:sum*(1+rate)}}\n';

export const BEAUTIFIER = {
  fr: {
    ui: {
      meta: {
        title: 'Beautifier de code : JS, PHP, Python, SQL… | Guillaume Richard',
        description:
          'Remettez du code en forme : HTML, CSS, JavaScript, PHP, Python, PowerShell, SQL, JSON, YAML… Langage détecté, erreurs situées. Rien n’est envoyé.',
        appDescription:
          'Outil gratuit pour indenter et mettre en forme du code dans le navigateur, sans envoi de données.',
      },
      name: 'Beautifier de code',
      card: 'Du code illisible ou minifié remis en forme : HTML, CSS, JavaScript, PHP, Python, PowerShell, SQL…',
      keywords:
        'beautifier beautify formateur code indenter indentation pretty print prettier html css scss less javascript typescript jsx php python powershell ps1 json yaml markdown sql xml svg minifie developpeur dev',
      h1: 'Beautifier de code',
      intro:
        'Collez du code, ou ouvrez un fichier : le langage est reconnu et le code est remis en forme.',
      form: {
        input: 'Code à mettre en forme',
        placeholder: 'select id,nom from clients where actif=1',
        open: 'Ouvrir un fichier',
        clear: 'Effacer',
        sample: 'Insérer un exemple',
        sampleText: SAMPLE,
        goto: 'Aller à l’erreur',
        language: 'Langage',
        auto: 'Détecter',
        languages: LANGUAGES,
        indent: 'Indentation',
        indents: {
          auto: 'Usage du langage',
          '2': '2 espaces',
          '4': '4 espaces',
          tab: 'Tabulation',
        },
        width: 'Longueur des lignes',
        widths: (n: number) => `${n} caractères`,
        usualWidth: (n: number) => `Usage du langage (${n})`,
        singleQuote: 'Guillemets simples',
        semi: 'Points-virgules en fin d’instruction',
        dialect: 'Variante SQL',
        dialects: {
          sql: 'SQL standard',
          transactsql: 'SQL Server',
          mysql: 'MySQL, MariaDB',
          postgresql: 'PostgreSQL',
          sqlite: 'SQLite',
          plsql: 'Oracle',
        } satisfies Record<SqlDialect, string>,
        upperKeywords: 'Mots-clés en majuscules',
      },
      errors: {
        size: 'Ce fichier dépasse 5 Mo : trop lourd pour une mise en forme dans le navigateur.',
        binary: 'Ce fichier n’est pas du texte.',
        read: 'Ce fichier n’a pas pu être lu.',
        tooLarge: 'Code trop long (1 million de caractères au maximum).',
        load: 'Le moteur de ce langage n’a pas pu être chargé. Vérifiez votre connexion, puis rechargez la page.',
        timeout:
          'La mise en forme prend trop de temps ou n’a pas pu démarrer. Essayez avec un extrait plus court.',
        where: (language: string, at: Position) =>
          at
            ? `Erreur de syntaxe (${language}), ligne ${at.line}, colonne ${at.column}.`
            : `Erreur de syntaxe (${language}).`,
        syntax:
          'Corrigez le code, ou choisissez un autre langage si celui-ci n’est pas le bon : rien n’est modifié tant que le code n’est pas lisible.',
        unsafe:
          'Le moteur PHP perdrait le « & » de cette fonction fléchée (fn&) : le code n’est pas mis en forme, pour ne pas changer ce qu’il fait.',
        powershell: {
          'unbalanced-open-delimiter':
            'Cette parenthèse, cette accolade ou ce crochet n’est jamais fermé.',
          'unbalanced-close-delimiter': 'Cette fermeture ne correspond à aucune ouverture.',
          'unterminated-string': 'Un guillemet fermant manque.',
        } satisfies Record<PowerShellErrorCode, string>,
        xml: {
          empty: () => 'Le document ne contient aucun élément.',
          tooDeep: () => 'Trop d’éléments imbriqués (512 niveaux au maximum).',
          unclosedBlock: ([name]) => `« ${name} » n’est jamais fermé.`,
          badTag: () =>
            'Balise illisible. Pour écrire le signe « < » dans un texte, utilisez &lt;.',
          badAttribute: ([name]) =>
            `Attribut illisible dans <${name}> : il s’écrit nom="valeur", avec des guillemets.`,
          duplicateAttribute: ([name]) => `L’attribut « ${name} » est présent deux fois.`,
          ampersand: () => 'Le signe « & » doit s’écrire &amp;.',
          mismatch: ([open, close]) =>
            `</${close}> ferme un élément qui n’est pas ouvert ici : </${open}> est attendu.`,
          unopened: ([name]) => `</${name}> ne correspond à aucune balise ouvrante.`,
          unclosed: ([name]) => `L’élément <${name}> n’est jamais fermé.`,
          outside: () => 'Du texte se trouve en dehors de l’élément principal.',
          secondRoot: ([name]) =>
            `Un document XML a un seul élément principal : <${name}> est de trop.`,
        } satisfies XmlMessages as XmlMessages,
      },
      results: {
        title: 'Résultat',
        empty: 'Le résultat s’affiche ici dès que vous collez du code.',
        running: 'Mise en forme…',
        failed: 'Mise en forme impossible : voir l’erreur sous le code.',
        unknown: 'Langage non reconnu : choisissez-le dans la liste « Langage ».',
        detected: (language: string) => `Langage détecté : ${language}.`,
        language: (language: string) => `Langage : ${language}.`,
        dialect: (dialect: string) => `Variante : ${dialect}.`,
        lines: (n: number) => `${n} ligne${n > 1 ? 's' : ''}.`,
        unchanged: 'Le code était déjà bien présenté.',
        detail: 'Message de l’analyseur, en anglais :',
        output: 'Code mis en forme',
        copy: 'Copier le code',
        copied: 'Code copié',
        cut: 'Seul le début est affiché, pour garder la page fluide. « Copier » et « Télécharger » donnent le code complet.',
        download: 'Télécharger',
      },
      privacy: 'Votre code reste dans votre navigateur : rien n’est envoyé ni enregistré.',
      seo: {
        whatTitle: 'Ce que fait le beautifier',
        what: [
          [
            'Il s’adapte au langage',
            'HTML, CSS, SCSS, Less, JavaScript, TypeScript, PHP, Python, PowerShell, JSON, YAML, Markdown, SQL et XML. Les réglages affichés changent avec le langage.',
          ],
          [
            'Il ne change que la présentation',
            'Espaces, retours à la ligne, guillemets, parenthèses superflues : la logique du code reste la même.',
          ],
          [
            'Il situe les erreurs',
            'Une accolade manquante ou une balise non fermée est signalée avec sa ligne et sa colonne.',
          ],
          [
            'Il lit le code minifié',
            'Un script ou une feuille de style sur une seule ligne redevient lisible. Les noms raccourcis, eux, sont perdus.',
          ],
        ],
        howTitle: 'Comment se fait la mise en forme',
        how: 'Le code est d’abord analysé selon la grammaire de son langage, puis réécrit avec une présentation régulière. Le HTML, le CSS, le JavaScript, le TypeScript, le PHP, le YAML et le Markdown passent par Prettier, l’outil libre utilisé dans de nombreux projets. Le Python passe par Ruff, le PowerShell par pwsh-formatter, le SQL par sql-formatter, le JSON et le XML par des moteurs écrits pour ce site. Seul le moteur du langage utile est téléchargé, au premier usage, et le calcul se fait à part pour ne pas bloquer la page. Celui de Python est le plus lourd : environ 1 Mo.',
        faq: [
          [
            'Mon code est-il envoyé quelque part ?',
            'Non. L’analyse et la mise en forme se font dans votre navigateur. Le site n’envoie que le moteur, jamais votre code dans l’autre sens.',
          ],
          [
            'Le langage détecté n’est pas le bon : que faire ?',
            'Choisissez-le dans la liste « Langage ». La détection lit l’extension du fichier, puis des indices dans le texte : un extrait très court peut ressembler à plusieurs langages.',
          ],
          [
            'Pourquoi le HTML garde-t-il des coupures étranges ?',
            'Entre deux éléments en ligne, un espace se voit à l’écran. Prettier préfère couper à l’intérieur d’une balise plutôt que d’ajouter un espace qui changerait l’affichage.',
          ],
          [
            'Les procédures stockées SQL sont-elles prises en charge ?',
            'En partie. Les requêtes sont bien présentées, mais les blocs BEGIN, IF et END d’une procédure ne sont pas indentés comme on le ferait à la main.',
          ],
          [
            'Quel style est appliqué au PHP, au Python et au PowerShell ?',
            'Celui de leur communauté : PER Coding Style pour le PHP, le style de Black et de Ruff pour le Python, celui de PSScriptAnalyzer pour le PowerShell. Tous trois utilisent quatre espaces. Un script PowerShell écrit sur une seule ligne le reste : seuls ses espaces changent.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: [
        'remettre-code-en-forme-minifie-indentation',
        'erreurs-json-courantes-corriger',
        'comparer-deux-fichiers-differences-caracteres-invisibles',
      ],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Code beautifier: JS, PHP, Python, SQL… | Guillaume Richard',
        description:
          'Format code online: HTML, CSS, JavaScript, PHP, Python, PowerShell, SQL, JSON, YAML… Language detected, errors located. Nothing is sent.',
        appDescription: 'Free tool to indent and format code in the browser, with no data sent.',
      },
      name: 'Code beautifier',
      card: 'Unreadable or minified code, formatted again: HTML, CSS, JavaScript, PHP, Python, PowerShell, SQL…',
      keywords:
        'beautifier beautify formatter format code indent indentation pretty print prettier html css scss less javascript typescript jsx php python powershell ps1 json yaml markdown sql xml svg minified unminify developer dev',
      h1: 'Code beautifier',
      intro: 'Paste some code, or open a file: the language is recognized and the code formatted.',
      form: {
        input: 'Code to format',
        placeholder: 'select id,name from customers where active=1',
        open: 'Open a file',
        clear: 'Clear',
        sample: 'Insert an example',
        sampleText: SAMPLE,
        goto: 'Go to the error',
        language: 'Language',
        auto: 'Detect',
        languages: LANGUAGES,
        indent: 'Indentation',
        indents: { auto: 'Language default', '2': '2 spaces', '4': '4 spaces', tab: 'Tab' },
        width: 'Line length',
        widths: (n: number) => `${n} characters`,
        usualWidth: (n: number) => `Language default (${n})`,
        singleQuote: 'Single quotes',
        semi: 'Semicolons at the end of statements',
        dialect: 'SQL dialect',
        dialects: {
          sql: 'Standard SQL',
          transactsql: 'SQL Server',
          mysql: 'MySQL, MariaDB',
          postgresql: 'PostgreSQL',
          sqlite: 'SQLite',
          plsql: 'Oracle',
        } satisfies Record<SqlDialect, string>,
        upperKeywords: 'Uppercase keywords',
      },
      errors: {
        size: 'This file is over 5 MB: too large to format in the browser.',
        binary: 'This file is not text.',
        read: 'This file could not be read.',
        tooLarge: 'Code too long (1 million characters at most).',
        load: 'The engine for this language could not be loaded. Check your connection, then reload the page.',
        timeout: 'Formatting is taking too long or could not start. Try with a shorter extract.',
        where: (language: string, at: Position) =>
          at
            ? `Syntax error (${language}), line ${at.line}, column ${at.column}.`
            : `Syntax error (${language}).`,
        syntax:
          'Fix the code, or choose another language if this is not the right one: nothing is changed until the code can be read.',
        unsafe:
          'The PHP engine would drop the “&” of this arrow function (fn&): the code is not formatted, so that what it does never changes.',
        powershell: {
          'unbalanced-open-delimiter': 'This parenthesis, brace or bracket is never closed.',
          'unbalanced-close-delimiter': 'This closing sign matches no opening one.',
          'unterminated-string': 'A closing quote is missing.',
        } satisfies Record<PowerShellErrorCode, string>,
        xml: {
          empty: () => 'The document contains no element.',
          tooDeep: () => 'Too many nested elements (512 levels at most).',
          unclosedBlock: ([name]) => `“${name}” is never closed.`,
          badTag: () => 'Unreadable tag. To write the “<” sign in a text, use &lt;.',
          badAttribute: ([name]) =>
            `Unreadable attribute in <${name}>: write it as name="value", with quotes.`,
          duplicateAttribute: ([name]) => `The “${name}” attribute appears twice.`,
          ampersand: () => 'The “&” sign must be written &amp;.',
          mismatch: ([open, close]) =>
            `</${close}> closes an element that is not open here: </${open}> is expected.`,
          unopened: ([name]) => `</${name}> does not match any opening tag.`,
          unclosed: ([name]) => `The <${name}> element is never closed.`,
          outside: () => 'Some text is outside the main element.',
          secondRoot: ([name]) => `An XML document has a single main element: <${name}> is extra.`,
        } satisfies XmlMessages as XmlMessages,
      },
      results: {
        title: 'Result',
        empty: 'The result appears here as soon as you paste some code.',
        running: 'Formatting…',
        failed: 'Formatting failed: see the error below the code.',
        unknown: 'Language not recognized: choose it in the “Language” list.',
        detected: (language: string) => `Language detected: ${language}.`,
        language: (language: string) => `Language: ${language}.`,
        dialect: (dialect: string) => `Dialect: ${dialect}.`,
        lines: (n: number) => `${n} line${n > 1 ? 's' : ''}.`,
        unchanged: 'The code was already well formatted.',
        detail: 'Parser message:',
        output: 'Formatted code',
        copy: 'Copy the code',
        copied: 'Code copied',
        cut: 'Only the beginning is shown, to keep the page smooth. “Copy” and “Download” give the full code.',
        download: 'Download',
      },
      privacy: 'Your code stays in your browser: nothing is sent or stored.',
      seo: {
        whatTitle: 'What the beautifier does',
        what: [
          [
            'It adapts to the language',
            'HTML, CSS, SCSS, Less, JavaScript, TypeScript, PHP, Python, PowerShell, JSON, YAML, Markdown, SQL and XML. The settings shown change with the language.',
          ],
          [
            'It only changes the layout',
            'Spaces, line breaks, quotes, redundant parentheses: the logic of the code stays the same.',
          ],
          [
            'It locates errors',
            'A missing brace or an unclosed tag is reported with its line and column.',
          ],
          [
            'It reads minified code',
            'A script or style sheet on a single line becomes readable again. Shortened names, however, are lost.',
          ],
        ],
        howTitle: 'How the formatting works',
        how: 'The code is first parsed with the grammar of its language, then written again with a regular layout. HTML, CSS, JavaScript, TypeScript, PHP, YAML and Markdown go through Prettier, the open source tool used in many projects. Python goes through Ruff, PowerShell through pwsh-formatter, SQL through sql-formatter, JSON and XML through engines written for this site. Only the engine for the language you need is downloaded, on first use, and the work runs separately so that the page never freezes. The Python engine is the heaviest: about 1 MB.',
        faq: [
          [
            'Is my code sent anywhere?',
            'No. Parsing and formatting happen in your browser. The site only sends you the engine, and never receives your code.',
          ],
          [
            'The detected language is wrong: what can I do?',
            'Choose it in the “Language” list. Detection reads the file extension, then clues in the text: a very short extract can look like several languages.',
          ],
          [
            'Why does the HTML have odd line breaks?',
            'Between two inline elements, a space is visible on screen. Prettier would rather break inside a tag than add a space that would change the display.',
          ],
          [
            'Are SQL stored procedures supported?',
            'Partly. Queries are laid out well, but the BEGIN, IF and END blocks of a procedure are not indented the way you would do it by hand.',
          ],
          [
            'Which style is applied to PHP, Python and PowerShell?',
            'The one of their community: PER Coding Style for PHP, the Black and Ruff style for Python, the PSScriptAnalyzer one for PowerShell. All three use four spaces. A PowerShell script written on a single line stays that way: only its spaces change.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: [
        'format-code-minified-indentation',
        'common-json-errors-how-to-fix',
        'compare-two-files-differences-invisible-characters',
      ],
    },
  },
};
