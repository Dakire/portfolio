// Textes du contrôle et de la réparation d'un fichier ICS (FR/EN).
import type { RepairCode, RepairSeverity } from '@grichard/tools-core/ics/repair';

type Findings = Record<RepairCode, [title: string, detail: string]>;
type Severities = Record<RepairSeverity, string>;

const FINDINGS_FR: Findings = {
  noCalendar: [
    'Enveloppe du calendrier absente',
    'La première ligne d’un fichier .ics doit être BEGIN:VCALENDAR et la dernière END:VCALENDAR.',
  ],
  outside: [
    'Texte hors du calendrier',
    'Des lignes se trouvent avant BEGIN:VCALENDAR ou après END:VCALENDAR. Elles sont retirées.',
  ],
  severalCalendars: [
    'Plusieurs calendriers dans le même fichier',
    'Une application peut ne lire que le premier. Tous les événements sont réunis dans un seul calendrier.',
  ],
  version: ['Version absente', 'La ligne VERSION:2.0 est obligatoire dans l’en-tête.'],
  prodid: ['Origine absente', 'La ligne PRODID, qui nomme le logiciel d’origine, est obligatoire.'],
  unclosed: [
    'Bloc jamais fermé',
    'Un BEGIN n’a pas son END : le fichier est coupé, ou a été modifié à la main.',
  ],
  strayEnd: ['Fin de bloc en trop', 'Un END ne correspond à aucun BEGIN.'],
  brokenText: [
    'Texte coupé par un retour à la ligne',
    'Dans une description, un retour à la ligne s’écrit « \\n ». Écrit tel quel, il rend la suite illisible.',
  ],
  unreadable: [
    'Ligne illisible',
    'Ces lignes ne suivent pas la forme NOM:valeur. Elles sont retirées.',
  ],
  uid: [
    'Identifiant absent',
    'Chaque événement doit avoir un UID. Un nouvel identifiant est ajouté.',
  ],
  dtstamp: [
    'Date de création absente',
    'Le champ DTSTAMP est obligatoire. La date du jour est ajoutée.',
  ],
  dateFormat: ['Date mal écrite', 'Une date s’écrit 20250115T093000, sans tirets ni deux-points.'],
  dateValue: [
    'Type de date incorrect',
    'Un jour entier doit porter VALUE=DATE, et une date avec une heure ne doit pas le porter.',
  ],
  endBeforeStart: [
    'Fin impossible',
    'La fin précède le début, ou ne va pas avec lui. Elle est retirée : vérifiez la durée après l’import.',
  ],
  endAndDuration: [
    'Fin indiquée deux fois',
    'DTEND et DURATION ne doivent pas être ensemble. La date de fin est gardée.',
  ],
  duplicate: [
    'Copie identique',
    'Le même événement figure plusieurs fois. Une seule copie est gardée.',
  ],
  sameUid: [
    'Identifiant partagé',
    'Des événements différents ont le même UID : un agenda n’en garderait qu’un. Chacun reçoit le sien.',
  ],
  zoneName: [
    'Fuseau nommé à la façon de Windows',
    'Ce nom n’est pas défini dans le fichier. Il est remplacé par le nom courant, comme Europe/Paris.',
  ],
  zoneUnknown: [
    'Fuseau inconnu',
    'Ce fuseau n’est pas défini dans le fichier : l’agenda peut décaler les heures. Contrôlez quelques événements après l’import.',
  ],
  rrule: [
    'Règle de répétition illisible',
    'La fréquence (FREQ) manque ou n’existe pas. La répétition est à refaire dans l’agenda.',
  ],
  noStart: [
    'Événement sans date',
    'Sans date de début lisible, un événement ne peut pas être importé. Il est retiré.',
  ],
  encoding: [
    'Encodage incorrect',
    'Le fichier n’est pas en UTF-8 : les accents seraient abîmés. Il est converti.',
  ],
  lineEndings: [
    'Fins de ligne non standard',
    'La norme demande des fins de ligne Windows (CRLF). La plupart des agendas acceptent les autres.',
  ],
  longLines: [
    'Lignes trop longues',
    'La norme recommande 75 octets par ligne. La plupart des agendas acceptent plus.',
  ],
  method: [
    'Fichier marqué comme invitation',
    'La ligne METHOD sert aux invitations par e-mail. Elle est inutile pour un import, et retirée.',
  ],
  tooBig: [
    'Fichier de plus de 1 Mo',
    'L’aide de Google Agenda indique une limite de 1 Mo par import.',
  ],
  noEvents: ['Aucun événement', 'Le fichier ne contient rien à importer.'],
};

const FINDINGS_EN: Findings = {
  noCalendar: [
    'Calendar wrapper missing',
    'The first line of an .ics file must be BEGIN:VCALENDAR and the last one END:VCALENDAR.',
  ],
  outside: [
    'Text outside the calendar',
    'There are lines before BEGIN:VCALENDAR or after END:VCALENDAR. They are removed.',
  ],
  severalCalendars: [
    'Several calendars in one file',
    'An application may only read the first one. All events are gathered in a single calendar.',
  ],
  version: ['Version missing', 'The VERSION:2.0 line is required in the header.'],
  prodid: ['Origin missing', 'The PRODID line, which names the original software, is required.'],
  unclosed: [
    'Block never closed',
    'A BEGIN has no matching END: the file is cut short, or was edited by hand.',
  ],
  strayEnd: ['Extra end of block', 'An END matches no BEGIN.'],
  brokenText: [
    'Text broken by a line break',
    'In a description, a line break is written “\\n”. Left as is, it makes the rest unreadable.',
  ],
  unreadable: [
    'Unreadable line',
    'These lines do not follow the NAME:value form. They are removed.',
  ],
  uid: ['Identifier missing', 'Every event needs a UID. A new identifier is added.'],
  dtstamp: ['Creation date missing', 'The DTSTAMP field is required. Today’s date is added.'],
  dateFormat: [
    'Badly written date',
    'A date is written 20250115T093000, with no hyphens or colons.',
  ],
  dateValue: [
    'Wrong date type',
    'An all-day date must carry VALUE=DATE, and a date with a time must not.',
  ],
  endBeforeStart: [
    'Impossible end',
    'The end comes before the start, or does not match it. It is removed: check the duration after importing.',
  ],
  endAndDuration: [
    'End given twice',
    'DTEND and DURATION must not appear together. The end date is kept.',
  ],
  duplicate: ['Identical copy', 'The same event appears several times. A single copy is kept.'],
  sameUid: [
    'Shared identifier',
    'Different events have the same UID: a calendar would keep only one. Each one gets its own.',
  ],
  zoneName: [
    'Windows-style time zone name',
    'This name is not defined in the file. It is replaced with the common name, such as Europe/Paris.',
  ],
  zoneUnknown: [
    'Unknown time zone',
    'This time zone is not defined in the file: the calendar may shift the times. Check a few events after importing.',
  ],
  rrule: [
    'Unreadable repeat rule',
    'The frequency (FREQ) is missing or does not exist. Set the repeat up again in your calendar.',
  ],
  noStart: [
    'Event without a date',
    'Without a readable start date, an event cannot be imported. It is removed.',
  ],
  encoding: [
    'Wrong encoding',
    'The file is not UTF-8: accented letters would be damaged. It is converted.',
  ],
  lineEndings: [
    'Non-standard line endings',
    'The standard asks for Windows line endings (CRLF). Most calendars accept the others.',
  ],
  longLines: [
    'Lines too long',
    'The standard recommends 75 bytes per line. Most calendars accept more.',
  ],
  method: [
    'File marked as an invitation',
    'The METHOD line is meant for email invitations. An import does not need it, so it is removed.',
  ],
  tooBig: [
    'File larger than 1 MB',
    'Google Calendar’s help page gives a limit of 1 MB per import.',
  ],
  noEvents: ['No event', 'The file has nothing to import.'],
};

export const ICS_REPAIR = {
  fr: {
    ui: {
      meta: {
        title: 'Vérifier et réparer un fichier ICS en ligne | Guillaume Richard',
        description:
          'Un fichier .ics refusé à l’import ? L’outil trouve les erreurs, les explique et produit un fichier corrigé. Gratuit, dans votre navigateur.',
        appDescription:
          'Outil gratuit pour vérifier et réparer un fichier iCalendar (.ics) refusé à l’import, sans envoi de données.',
      },
      name: 'Réparation de fichiers ICS',
      card: 'Trouvez pourquoi un fichier .ics est refusé à l’import, et corrigez-le.',
      keywords:
        'ics ical icalendar calendrier agenda reparer corriger verifier valider validateur erreur import refuse google outlook invalide',
      h1: 'Vérifier et réparer un fichier ICS',
      intro:
        'Votre agenda refuse un fichier .ics, ou n’en importe qu’une partie ? Déposez-le : l’outil dit ce qui ne va pas, puis vous donne un fichier corrigé.',
      form: {
        label: 'Fichier à vérifier',
        drop: 'Déposez votre fichier .ics ici ou',
        choose: 'choisissez un fichier',
        change: 'Changer de fichier',
        hint: 'Google Agenda, Outlook, Apple Calendrier, logiciel métier… 50 Mo au plus. Il reste sur votre ordinateur.',
      },
      result: {
        running: 'Vérification…',
        title: 'Résultat',
        valid: 'Aucune erreur trouvée dans ce fichier.',
        repaired: 'Des erreurs ont été trouvées, et toutes sont corrigées dans le nouveau fichier.',
        partly:
          'Des erreurs ont été trouvées. Certaines ne peuvent pas être corrigées automatiquement.',
        nothing: 'Aucun événement importable : il n’y a pas de fichier à télécharger.',
        total: (n: number) => (n > 1 ? `${n} événements importables` : `${n} événement importable`),
        examples: 'Concerne',
        fixed: 'Corrigé dans le nouveau fichier.',
        notFixed: 'À corriger vous-même.',
        split: 'Découper le fichier',
        download: 'Télécharger le fichier corrigé',
        suffix: 'corrige',
        kb: 'Ko',
      },
      severity: { error: 'Erreur', warn: 'Avertissement', info: 'Remarque' } satisfies Severities,
      findings: FINDINGS_FR,
      errors: {
        failed:
          'La vérification n’a pas abouti. Rechargez la page, ou essayez avec un fichier plus petit.',
        tooBig: 'Ce fichier dépasse 50 Mo.',
        notIcs: 'Ce fichier ne contient ni calendrier ni événement (BEGIN:VCALENDAR introuvable).',
        read: 'Ce fichier n’a pas pu être lu.',
      },
      privacy: 'Votre fichier reste sur votre ordinateur : il n’est jamais envoyé.',
      seo: {
        whatTitle: 'Ce qui est vérifié',
        what: [
          [
            'La structure',
            'En-tête et fin de fichier, blocs non fermés, lignes coupées, calendriers mis bout à bout, encodage.',
          ],
          [
            'Les champs obligatoires',
            'Identifiant, date de création et date de début de chaque événement, selon la norme iCalendar (RFC 5545).',
          ],
          [
            'Les dates et les fuseaux',
            'Dates mal écrites, fin avant le début, jours entiers mal déclarés, fuseaux au nom inconnu.',
          ],
          [
            'Les identifiants en double',
            'Une copie identique est retirée. Deux événements différents qui partagent un identifiant sont tous les deux gardés.',
          ],
        ],
        howTitle: 'Comment l’utiliser',
        how: 'Déposez le fichier refusé et lisez les constats, du plus grave au plus léger. Téléchargez le fichier corrigé, puis importez-le d’abord dans un calendrier vide pour contrôler le résultat. Gardez toujours le fichier d’origine.',
        faq: [
          [
            'Le fichier est valide mais l’import échoue encore. Pourquoi ?',
            'La taille est la première piste : l’aide de Google indique une limite de 1 Mo. L’agenda peut aussi être en lecture seule, ou les événements déjà importés une première fois.',
          ],
          [
            'La réparation peut-elle perdre des données ?',
            'Seuls sont retirés les événements sans date lisible, les copies identiques et les lignes illisibles. Chaque retrait est annoncé, avec le titre de l’événement quand il en a un.',
          ],
          [
            'Un fichier déclaré sans erreur sera-t-il accepté partout ?',
            'Pas forcément : chaque agenda a ses propres limites. L’outil contrôle les règles courantes de la norme, pas le comportement de chaque application.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: ['decouper-fichier-ics-trop-gros-google-agenda'],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'ICS Validator: Check and Repair .ics Files | Guillaume Richard',
        description:
          'An .ics file refused on import? This validator finds the errors, explains them and gives you a repaired file. Free, in your browser, no upload.',
        appDescription:
          'Free tool to validate and repair an iCalendar (.ics) file refused on import, with no data upload.',
      },
      name: 'ICS validator and repair',
      card: 'Find out why an .ics file is refused on import, and fix it.',
      keywords:
        'ics ical icalendar calendar validator validate repair fix check error import failed refused google outlook invalid corrupt',
      h1: 'ICS validator: check and repair ICS files',
      intro:
        'Does your calendar refuse an .ics file, or import only part of it? Drop it here: the tool tells you what is wrong, then gives you a repaired file.',
      form: {
        label: 'File to check',
        drop: 'Drop your .ics file here or',
        choose: 'choose a file',
        change: 'Change file',
        hint: 'Google Calendar, Outlook, Apple Calendar, business software… Up to 50 MB. It stays on your computer.',
      },
      result: {
        running: 'Checking…',
        title: 'Result',
        valid: 'No error found in this file.',
        repaired: 'Errors were found, and all of them are fixed in the new file.',
        partly: 'Errors were found. Some of them cannot be fixed automatically.',
        nothing: 'No event can be imported: there is no file to download.',
        total: (n: number) => (n === 1 ? '1 event can be imported' : `${n} events can be imported`),
        examples: 'Affects',
        fixed: 'Fixed in the new file.',
        notFixed: 'You need to fix this yourself.',
        split: 'Split the file',
        download: 'Download the repaired file',
        suffix: 'repaired',
        kb: 'KB',
      },
      severity: { error: 'Error', warn: 'Warning', info: 'Note' } satisfies Severities,
      findings: FINDINGS_EN,
      errors: {
        failed: 'The check did not complete. Reload the page, or try a smaller file.',
        tooBig: 'This file exceeds 50 MB.',
        notIcs: 'This file holds no calendar and no event (BEGIN:VCALENDAR not found).',
        read: 'This file could not be read.',
      },
      privacy: 'Your file stays on your computer: it is never uploaded.',
      seo: {
        whatTitle: 'What is checked',
        what: [
          [
            'Structure',
            'Header and footer, blocks left open, broken lines, calendars pasted end to end, encoding.',
          ],
          [
            'Required fields',
            'Identifier, creation date and start date of every event, as set out in the iCalendar standard (RFC 5545).',
          ],
          [
            'Dates and time zones',
            'Badly written dates, an end before the start, wrongly declared all-day events, unknown time zone names.',
          ],
          [
            'Duplicate identifiers',
            'An identical copy is removed. Two different events that share an identifier are both kept.',
          ],
        ],
        howTitle: 'How to use it',
        how: 'Drop the refused file and read the findings, from the most serious to the mildest. Download the repaired file, then import it into an empty calendar first to check the result. Always keep the original file.',
        faq: [
          [
            'The file is valid but the import still fails. Why?',
            'Size is the first thing to check: Google’s help page gives a limit of 1 MB. The calendar may also be read-only, or the events may already have been imported.',
          ],
          [
            'Can the repair lose data?',
            'Only events without a readable date, identical copies and unreadable lines are removed. Each removal is reported, with the event title when there is one.',
          ],
          [
            'Will a file with no error be accepted everywhere?',
            'Not necessarily: every calendar has its own limits. The tool checks the common rules of the standard, not the behavior of each application.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: [
        'google-calendar-processed-zero-events',
        'google-calendar-processed-x-of-y-events',
        'split-large-ics-file-google-calendar',
      ],
    },
  },
};
