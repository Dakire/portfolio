// Textes du convertisseur CSV ou Excel -> ICS (FR/EN).
export const CSV_ICS = {
  fr: {
    ui: {
      meta: {
        title: 'Convertir un CSV ou un tableau Excel en ICS | Guillaume Richard',
        description:
          'Collez un tableau Excel ou un CSV et obtenez un calendrier .ics à importer dans Google Agenda, Outlook ou Apple Calendrier. Gratuit, rien n’est envoyé.',
        appDescription:
          'Outil gratuit pour convertir un CSV ou un tableau Excel en fichier iCalendar (.ics), sans envoi de données.',
      },
      name: 'CSV et Excel vers ICS',
      card: 'Un planning Excel ou CSV en calendrier .ics, prêt à importer.',
      keywords:
        'csv excel tableur tableau planning ics ical icalendar calendrier agenda convertir convertisseur importer google outlook evenements',
      h1: 'Convertir un CSV ou un tableau Excel en ICS',
      intro:
        'Un planning dans un tableau, à mettre dans votre agenda ? Copiez les cellules depuis Excel et collez-les ici, ou ouvrez un CSV. Les colonnes sont reconnues à leur titre.',
      form: {
        input: 'Tableau (la première ligne contient les titres)',
        placeholder:
          'Titre;Date de début;Heure de début;Heure de fin;Lieu\nRéunion;15/01/2027;09:30;10:30;Salle A',
        open: 'Ouvrir un CSV',
        clear: 'Effacer',
        sample: 'Insérer un exemple',
        sampleText:
          'Titre;Date de début;Heure de début;Date de fin;Heure de fin;Lieu;Description\nRéunion d’équipe;15/01/2027;09:30;15/01/2027;10:30;Salle A;Ordre du jour à venir\nCongés;22/02/2027;;26/02/2027;;;\nMaintenance;05/03/2027;22:00;;02:00;;Coupure possible\n',
        zone: 'Fuseau horaire du tableau',
        order: 'Ordre des dates',
        orders: { auto: 'Détecter', dmy: 'Jour / mois / année', mdy: 'Mois / jour / année' },
        name: 'Nom du calendrier (facultatif)',
        columns: 'Colonnes',
        column: 'Colonne',
        none: 'Aucune',
        untitled: 'Événement',
        fields: {
          title: 'Titre',
          startDate: 'Date de début',
          startTime: 'Heure de début',
          endDate: 'Date de fin',
          endTime: 'Heure de fin',
          allDay: 'Journée entière',
          location: 'Lieu',
          description: 'Description',
          url: 'Lien',
          private: 'Privé',
        },
      },
      result: {
        title: 'Calendrier',
        total: (n: number) =>
          n === 0 ? 'Aucun événement lisible.' : `${n} événement${n > 1 ? 's' : ''}`,
        download: 'Télécharger le .ics',
        fileName: 'calendrier',
        kb: 'Ko',
        preview: 'Aperçu',
        start: 'Début',
        end: 'Fin',
        line: (n: number) => `Ligne ${n}`,
        skipped: (n: number) =>
          n > 1 ? `${n} lignes laissées de côté` : '1 ligne laissée de côté',
        moreErrors: (n: number) => (n > 1 ? `Et ${n} autres lignes.` : 'Et 1 autre ligne.'),
      },
      notes: {
        order: {
          dmy: 'Rien ne permet de savoir si « 03/02 » est le 3 février ou le 2 mars : les dates sont lues jour puis mois. Vérifiez l’aperçu, ou choisissez l’ordre.',
          mdy: 'Rien ne permet de savoir si « 03/02 » est le 3 février ou le 2 mars : les dates sont lues mois puis jour. Vérifiez l’aperçu, ou choisissez l’ordre.',
        },
        withoutEnd: (n: number) =>
          n > 1
            ? `${n} événements n’ont pas d’heure de fin : ils durent une heure.`
            : '1 événement n’a pas d’heure de fin : il dure une heure.',
      },
      rowErrors: {
        startDate: 'date de début illisible',
        startTime: 'heure de début illisible',
        endDate: 'date de fin illisible',
        endTime: 'heure de fin illisible',
        endBeforeStart: 'la fin précède le début',
      },
      errors: {
        size: 'Ce fichier dépasse 5 Mo.',
        binary:
          'Ce fichier n’est pas du texte. Pour un classeur Excel, copiez les cellules et collez-les ici, ou enregistrez-le en CSV.',
        read: 'Ce fichier n’a pas pu être lu.',
        empty: 'Il faut une ligne de titres, puis au moins une ligne d’événement.',
        noStart: 'Aucune colonne de date reconnue : indiquez laquelle contient la date de début.',
        unclosedQuote: (line: number) =>
          `Un guillemet ouvert à la ligne ${line} n’est jamais fermé.`,
        failed: 'La conversion n’a pas abouti. Rechargez la page, ou essayez avec moins de lignes.',
      },
      privacy: 'Votre tableau reste sur votre ordinateur : il n’est jamais envoyé.',
      seo: {
        whatTitle: 'Ce que l’outil accepte',
        what: [
          [
            'Un copier-coller depuis Excel',
            'Sélectionnez les cellules avec leurs titres, copiez, collez. Les fichiers CSV s’ouvrent aussi, avec virgule, point-virgule ou tabulation.',
          ],
          [
            'Titres en français ou en anglais',
            'Les colonnes des modèles Google Agenda et Outlook sont reconnues. Un titre inconnu se choisit dans une liste.',
          ],
          [
            'Dates et heures courantes',
            '15/01/2027, 2027-01-15, 9:30, 9h30 ou 9:30 PM. Sans heure, l’événement dure toute la journée.',
          ],
          [
            'Aucune date devinée',
            'Une ligne illisible est laissée de côté et signalée avec son numéro, pour que vous puissiez la corriger.',
          ],
        ],
        howTitle: 'Comment l’utiliser',
        how: 'Collez le tableau, vérifiez l’aperçu, puis téléchargez le fichier .ics et importez-le dans votre agenda. Pour un premier essai, importez-le dans un calendrier vide : il se supprime d’un coup si le résultat ne convient pas.',
        table: {
          title: 'Colonnes reconnues',
          intro:
            'Seule la date de début est obligatoire. L’ordre des colonnes n’a pas d’importance.',
          head: ['Colonne', 'En anglais', 'Exemple'],
          rows: [
            ['Titre', 'Subject', 'Réunion d’équipe'],
            ['Date de début', 'Start Date', '15/01/2027'],
            ['Heure de début', 'Start Time', '09:30'],
            ['Date de fin', 'End Date', '15/01/2027'],
            ['Heure de fin', 'End Time', '10:30'],
            ['Journée entière', 'All Day Event', 'Oui'],
            ['Lieu', 'Location', 'Salle A'],
            ['Description', 'Description', 'Ordre du jour'],
          ],
        },
        faq: [
          [
            'Pourquoi ne pas importer le CSV directement dans Google Agenda ?',
            'C’est possible, mais Google exige des titres de colonnes en anglais et des virgules entre les champs. Un CSV enregistré par un Excel en français utilise des points-virgules, et il est refusé.',
          ],
          [
            'Que se passe-t-il si j’importe deux fois le même tableau ?',
            'Chaque événement reçoit un identifiant calculé à partir de son titre et de sa date. Un agenda qui tient compte de cet identifiant reconnaît l’événement au lieu de le créer en double.',
          ],
          [
            'Peut-on créer un événement qui se répète ?',
            'Non : une ligne donne un événement. Pour une série, créez une ligne par date, ou créez la répétition dans votre agenda.',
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
        title: 'CSV to ICS Converter, Excel Included | Guillaume Richard',
        description:
          'Paste an Excel table or a CSV and get an .ics calendar to import into Google Calendar, Outlook or Apple Calendar. Free, nothing is uploaded.',
        appDescription:
          'Free tool to convert a CSV or an Excel table to an iCalendar (.ics) file, with no data upload.',
      },
      name: 'CSV and Excel to ICS',
      card: 'An Excel or CSV schedule as an .ics calendar, ready to import.',
      keywords:
        'csv excel spreadsheet table schedule ics ical icalendar calendar convert converter import google outlook events',
      h1: 'CSV to ICS converter, Excel included',
      intro:
        'A schedule in a spreadsheet that belongs in your calendar? Copy the cells from Excel and paste them here, or open a CSV. Columns are recognized by their title.',
      form: {
        input: 'Table (the first row holds the titles)',
        placeholder:
          'Subject,Start Date,Start Time,End Time,Location\nMeeting,2027-01-15,9:30 AM,10:30 AM,Room A',
        open: 'Open a CSV',
        clear: 'Clear',
        sample: 'Insert an example',
        sampleText:
          'Subject,Start Date,Start Time,End Date,End Time,Location,Description\nTeam meeting,2027-01-15,9:30 AM,2027-01-15,10:30 AM,Room A,Agenda to follow\nHoliday,2027-02-22,,2027-02-26,,,\nMaintenance,2027-03-05,10:00 PM,,2:00 AM,,Possible outage\n',
        zone: 'Time zone of the table',
        order: 'Date order',
        orders: { auto: 'Detect', dmy: 'Day / month / year', mdy: 'Month / day / year' },
        name: 'Calendar name (optional)',
        columns: 'Columns',
        column: 'Column',
        none: 'None',
        untitled: 'Event',
        fields: {
          title: 'Title',
          startDate: 'Start date',
          startTime: 'Start time',
          endDate: 'End date',
          endTime: 'End time',
          allDay: 'All day',
          location: 'Location',
          description: 'Description',
          url: 'Link',
          private: 'Private',
        },
      },
      result: {
        title: 'Calendar',
        total: (n: number) => (n === 0 ? 'No readable event.' : `${n} event${n > 1 ? 's' : ''}`),
        download: 'Download the .ics',
        fileName: 'calendar',
        kb: 'KB',
        preview: 'Preview',
        start: 'Start',
        end: 'End',
        line: (n: number) => `Line ${n}`,
        skipped: (n: number) => (n > 1 ? `${n} lines left out` : '1 line left out'),
        moreErrors: (n: number) => (n > 1 ? `And ${n} more lines.` : 'And 1 more line.'),
      },
      notes: {
        order: {
          dmy: 'Nothing tells whether “03/02” is 3 February or 2 March: dates are read day first. Check the preview, or choose the order.',
          mdy: 'Nothing tells whether “03/02” is 3 February or 2 March: dates are read month first. Check the preview, or choose the order.',
        },
        withoutEnd: (n: number) =>
          n > 1
            ? `${n} events have no end time: they last one hour.`
            : '1 event has no end time: it lasts one hour.',
      },
      rowErrors: {
        startDate: 'unreadable start date',
        startTime: 'unreadable start time',
        endDate: 'unreadable end date',
        endTime: 'unreadable end time',
        endBeforeStart: 'the end comes before the start',
      },
      errors: {
        size: 'This file exceeds 5 MB.',
        binary:
          'This file is not text. For an Excel workbook, copy the cells and paste them here, or save it as CSV.',
        read: 'This file could not be read.',
        empty: 'A row of titles is needed, then at least one event row.',
        noStart: 'No date column was recognized: choose the one that holds the start date.',
        unclosedQuote: (line: number) => `A quote opened on line ${line} is never closed.`,
        failed: 'The conversion did not complete. Reload the page, or try fewer rows.',
      },
      privacy: 'Your table stays on your computer: it is never uploaded.',
      seo: {
        whatTitle: 'What the tool accepts',
        what: [
          [
            'Copy and paste from Excel',
            'Select the cells with their titles, copy, paste. CSV files can be opened too, with commas, semicolons or tabs.',
          ],
          [
            'Titles in English or French',
            'The columns of the Google Calendar and Outlook templates are recognized. An unknown title can be picked from a list.',
          ],
          [
            'Common dates and times',
            '2027-01-15, 01/15/2027, 15/01/2027, 9:30, 9:30 PM. Without a time, the event lasts all day.',
          ],
          [
            'No date is ever guessed',
            'An unreadable row is left out and reported with its line number, so that you can fix it.',
          ],
        ],
        howTitle: 'How to use it',
        how: 'Paste the table, check the preview, then download the .ics file and import it into your calendar. For a first try, import it into an empty calendar: you can delete it in one go if the result is not right.',
        table: {
          title: 'Recognized columns',
          intro: 'Only the start date is required. The order of the columns does not matter.',
          head: ['Column', 'Example', 'If it is missing'],
          rows: [
            ['Subject', 'Team meeting', 'The event is named “Event”'],
            ['Start Date', '2027-01-15', 'Required'],
            ['Start Time', '9:30 AM', 'The event lasts all day'],
            ['End Date', '2027-01-15', 'Same day as the start'],
            ['End Time', '10:30 AM', 'The event lasts one hour'],
            ['All Day Event', 'True', 'Worked out from the start time'],
            ['Location', 'Room A', 'Left empty'],
            ['Description', 'Agenda to follow', 'Left empty'],
          ],
        },
        faq: [
          [
            'Why not import the CSV directly into Google Calendar?',
            'You can, but Google requires English column titles and commas between fields. A CSV saved by Excel in many European countries uses semicolons, and it is refused.',
          ],
          [
            'What happens if I import the same table twice?',
            'Each event gets an identifier worked out from its title and date. A calendar that honors this identifier recognizes the event instead of creating a duplicate.',
          ],
          [
            'Can I create a repeating event?',
            'No: one row makes one event. For a series, add one row per date, or set up the repeat in your calendar.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: ['open-csv-excel-accents-columns-leading-zeros'],
    },
  },
};
