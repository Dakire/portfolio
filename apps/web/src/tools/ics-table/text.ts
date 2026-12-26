// Textes du convertisseur ICS -> Excel et CSV (FR/EN).
export const ICS_TABLE = {
  fr: {
    ui: {
      meta: {
        title: 'Convertir un fichier ICS en Excel ou CSV | Guillaume Richard',
        description:
          'Transformez un calendrier .ics (Google Agenda, Outlook, Apple) en tableau Excel ou CSV : dates, heures, lieux, participants. Gratuit, rien n’est envoyé.',
        appDescription:
          'Outil gratuit pour convertir un fichier iCalendar (.ics) en classeur Excel ou en CSV, sans envoi de données.',
      },
      name: 'ICS vers Excel et CSV',
      card: 'Un calendrier .ics en tableau Excel ou CSV, une ligne par événement.',
      keywords:
        'ics ical icalendar calendrier agenda excel xlsx csv tableur tableau convertir exporter convertisseur google outlook liste evenements',
      h1: 'Convertir un fichier ICS en Excel ou CSV',
      intro:
        'Déposez un calendrier .ics et récupérez un tableau : une ligne par événement, avec de vraies dates que vous pouvez trier, filtrer et additionner dans Excel.',
      form: {
        label: 'Calendrier à convertir',
        drop: 'Déposez votre fichier .ics ici ou',
        choose: 'choisissez un fichier',
        change: 'Changer de fichier',
        hint: 'Export iCalendar de Google Agenda, Outlook, Apple Calendrier, Thunderbird… 50 Mo au plus. Il reste sur votre ordinateur.',
        zone: 'Afficher les heures dans ce fuseau',
        delimiter: 'Séparateur du CSV',
        delimiters: {
          ';': 'Point-virgule (Excel en français)',
          ',': 'Virgule',
          '\t': 'Tabulation',
        },
      },
      labels: {
        yes: 'Oui',
        no: 'Non',
        columns: {
          title: 'Titre',
          startDate: 'Date de début',
          startTime: 'Heure de début',
          endDate: 'Date de fin',
          endTime: 'Heure de fin',
          allDay: 'Journée entière',
          location: 'Lieu',
          description: 'Description',
          organizer: 'Organisateur',
          attendees: 'Participants',
          categories: 'Catégories',
          status: 'Statut',
          url: 'Lien',
          recurrence: 'Répétition',
          uid: 'Identifiant',
        },
      },
      result: {
        running: 'Lecture du calendrier…',
        title: 'Tableau',
        sheet: 'Calendrier',
        total: (n: number) =>
          n === 0
            ? 'Aucun événement dans ce fichier.'
            : `${n} événement${n > 1 ? 's' : ''}, du plus ancien au plus récent`,
        xlsx: 'Télécharger pour Excel (.xlsx)',
        csv: 'Télécharger en CSV',
        preview: 'Aperçu',
        more: (shown: number, n: number) =>
          `${shown} premiers événements sur ${n}. Toutes les colonnes remplies sont dans le fichier.`,
      },
      notes: {
        recurring: (n: number) =>
          n > 1
            ? `${n} événements se répètent : chacun tient sur une ligne, avec sa règle dans la colonne « Répétition ».`
            : '1 événement se répète : il tient sur une ligne, avec sa règle dans la colonne « Répétition ».',
        undated: (n: number) =>
          n > 1
            ? `${n} événements n’ont pas de date lisible : ils sont à la fin du tableau.`
            : '1 événement n’a pas de date lisible : il est à la fin du tableau.',
        zones: (names: string) =>
          `Fuseau inconnu, heures laissées telles qu’écrites dans le fichier : ${names}.`,
        encoding: 'Caractères illisibles détectés : le fichier n’est peut-être pas en UTF-8.',
      },
      errors: {
        failed:
          'La conversion n’a pas abouti. Rechargez la page, ou essayez avec un fichier plus petit.',
        tooBig: 'Ce fichier dépasse 50 Mo.',
        notIcs: 'Ce fichier ne ressemble pas à un calendrier (BEGIN:VCALENDAR introuvable).',
        read: 'Ce fichier n’a pas pu être lu.',
      },
      privacy: 'Votre fichier reste sur votre ordinateur : il n’est jamais envoyé.',
      seo: {
        whatTitle: 'Ce que contient le tableau',
        what: [
          [
            'De vraies dates',
            'Dans le fichier Excel, dates et heures sont dans des colonnes séparées et au format date : tri, filtre et calcul de durée fonctionnent tout de suite.',
          ],
          [
            'Les heures de votre fuseau',
            'Google Agenda exporte souvent les heures en temps universel (UTC). Elles sont converties dans le fuseau choisi, heure d’été comprise.',
          ],
          [
            'Tous les détails utiles',
            'Lieu, description, organisateur, participants, catégories, statut et lien. Une colonne vide pour tous les événements n’est pas écrite.',
          ],
          [
            'Aucune formule exécutée',
            'Le titre d’une invitation peut venir d’un inconnu. Un texte qui commence par « = » reste du texte, dans Excel comme dans le CSV.',
          ],
        ],
        howTitle: 'Comment l’utiliser',
        how: 'Exportez votre calendrier au format .ics, déposez le fichier, vérifiez le fuseau, puis téléchargez le classeur Excel. Choisissez le CSV pour un autre logiciel. Google Agenda exporte une archive ZIP : extrayez-en d’abord les fichiers .ics, un par calendrier.',
        faq: [
          [
            'Pourquoi ne pas ouvrir le fichier .ics directement dans Excel ?',
            'Un fichier .ics n’est pas un tableau : Excel affiche une longue colonne de lignes comme « DTSTART:20250115T080000Z ». Il faut le convertir pour obtenir une ligne par événement.',
          ],
          [
            'Que devient un événement qui se répète ?',
            'Il occupe une seule ligne, à sa première date, avec sa règle de répétition telle qu’elle est écrite dans le calendrier. Les occurrences déplacées ont leur propre ligne.',
          ],
          [
            'Peut-on faire l’inverse, du tableau vers le calendrier ?',
            'Oui, avec le convertisseur CSV vers ICS, dans les liens en bas de page. Il reconnaît les colonnes du tableau produit ici.',
          ],
        ],
      },
      related: 'Voir aussi',
      relatedLinks: ['ouvrir-csv-excel-accents-colonnes-zeros'],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'ICS to Excel and CSV Converter | Guillaume Richard',
        description:
          'Turn an .ics calendar (Google Calendar, Outlook, Apple) into an Excel or CSV table: dates, times, places, attendees. Free, nothing is uploaded.',
        appDescription:
          'Free tool to convert an iCalendar (.ics) file to an Excel workbook or CSV, with no data upload.',
      },
      name: 'ICS to Excel and CSV',
      card: 'An .ics calendar as an Excel or CSV table, one row per event.',
      keywords:
        'ics ical icalendar calendar excel xlsx csv spreadsheet table convert converter export google outlook list events',
      h1: 'ICS to Excel and CSV converter',
      intro:
        'Drop an .ics calendar and get a table: one row per event, with real dates you can sort, filter and add up in Excel.',
      form: {
        label: 'Calendar to convert',
        drop: 'Drop your .ics file here or',
        choose: 'choose a file',
        change: 'Change file',
        hint: 'iCalendar export from Google Calendar, Outlook, Apple Calendar, Thunderbird… Up to 50 MB. It stays on your computer.',
        zone: 'Show times in this time zone',
        delimiter: 'CSV separator',
        delimiters: {
          ';': 'Semicolon (Excel in many European countries)',
          ',': 'Comma',
          '\t': 'Tab',
        },
      },
      labels: {
        yes: 'True',
        no: 'False',
        columns: {
          title: 'Subject',
          startDate: 'Start Date',
          startTime: 'Start Time',
          endDate: 'End Date',
          endTime: 'End Time',
          allDay: 'All Day Event',
          location: 'Location',
          description: 'Description',
          organizer: 'Organizer',
          attendees: 'Attendees',
          categories: 'Categories',
          status: 'Status',
          url: 'Link',
          recurrence: 'Repeats',
          uid: 'Identifier',
        },
      },
      result: {
        running: 'Reading the calendar…',
        title: 'Table',
        sheet: 'Calendar',
        total: (n: number) =>
          n === 0 ? 'No event in this file.' : `${n} event${n > 1 ? 's' : ''}, oldest first`,
        xlsx: 'Download for Excel (.xlsx)',
        csv: 'Download as CSV',
        preview: 'Preview',
        more: (shown: number, n: number) =>
          `First ${shown} events out of ${n}. Every column that has a value is in the file.`,
      },
      notes: {
        recurring: (n: number) =>
          n > 1
            ? `${n} events repeat: each takes one row, with its rule in the “Repeats” column.`
            : '1 event repeats: it takes one row, with its rule in the “Repeats” column.',
        undated: (n: number) =>
          n > 1
            ? `${n} events have no readable date: they are at the end of the table.`
            : '1 event has no readable date: it is at the end of the table.',
        zones: (names: string) => `Unknown time zone, times left as written in the file: ${names}.`,
        encoding: 'Unreadable characters were detected: the file may not be UTF-8.',
      },
      errors: {
        failed: 'The conversion did not complete. Reload the page, or try a smaller file.',
        tooBig: 'This file exceeds 50 MB.',
        notIcs: 'This file does not look like a calendar (BEGIN:VCALENDAR not found).',
        read: 'This file could not be read.',
      },
      privacy: 'Your file stays on your computer: it is never uploaded.',
      seo: {
        whatTitle: 'What the table contains',
        what: [
          [
            'Real dates',
            'In the Excel file, dates and times sit in separate columns and are stored as dates: sorting, filtering and working out durations work right away.',
          ],
          [
            'Times in your time zone',
            'Google Calendar often exports times in universal time (UTC). They are converted to the time zone you choose, daylight saving time included.',
          ],
          [
            'All the useful details',
            'Location, description, organizer, attendees, categories, status and link. A column that is empty for every event is left out.',
          ],
          [
            'No formula is ever run',
            'The title of an invitation may come from a stranger. Text that starts with “=” stays text, in Excel and in the CSV.',
          ],
        ],
        howTitle: 'How to use it',
        how: 'Export your calendar as .ics, drop the file, check the time zone, then download the Excel workbook. Pick CSV for other software. Google Calendar exports a ZIP archive: extract the .ics files first, one per calendar.',
        faq: [
          [
            'Why not open the .ics file directly in Excel?',
            'An .ics file is not a table: Excel shows one long column of lines such as “DTSTART:20250115T080000Z”. It has to be converted to get one row per event.',
          ],
          [
            'What happens to a repeating event?',
            'It takes a single row, on its first date, with its repeat rule as written in the calendar. Moved occurrences get their own row.',
          ],
          [
            'Can I go the other way, from a table to a calendar?',
            'Yes, with the CSV to ICS converter linked at the bottom of the page. It recognizes the columns of the table produced here.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: ['open-csv-excel-accents-columns-leading-zeros'],
    },
  },
};
