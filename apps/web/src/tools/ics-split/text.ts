// Textes du découpeur de fichier ICS (FR/EN, et une page en allemand).
export const ICS_SPLIT = {
  fr: {
    ui: {
      meta: {
        title: 'Découper un fichier ICS (agenda Google, Outlook) en ligne | Guillaume Richard',
        description:
          "Découpez un gros fichier .ics en plusieurs : par nombre d'événements, taille, année ou mois. Les séries récurrentes restent entières. Gratuit.",
        appDescription:
          'Outil gratuit pour découper un fichier iCalendar (.ics) en plusieurs fichiers, sans envoi de données.',
      },
      name: 'Découpeur de fichier ICS',
      card: "Découpez un gros calendrier .ics par nombre d'événements, taille, année ou mois.",
      keywords:
        'ics ical icalendar calendrier agenda decouper diviser split fichier google outlook import',
      h1: 'Découper un fichier ICS',
      intro:
        'Un export de calendrier trop gros pour être importé ? Déposez votre fichier .ics : il est découpé en plusieurs fichiers prêts à importer. Les séries récurrentes et leurs exceptions ne sont jamais séparées, et chaque fichier ne garde que les fuseaux horaires dont il a besoin.',
      form: {
        drop: 'Déposez un fichier .ics ici ou',
        choose: 'choisissez un fichier',
        hint: 'Export iCalendar de Google Agenda, Outlook, Apple Calendrier, Thunderbird… Le fichier reste sur votre ordinateur.',
        change: 'Changer de fichier',
        mode: 'Découper',
        modes: {
          count: ["Par nombre d'événements", "Une quantité maximale d'événements par fichier."],
          size: [
            'Par taille',
            'Une taille maximale par fichier (utile pour les limites d’import).',
          ],
          year: ['Par année', 'Un fichier par année de début des événements.'],
          month: ['Par mois', 'Un fichier par mois de début des événements.'],
          single: [
            'Un événement par fichier',
            'Chaque événement (ou série) dans son propre fichier.',
          ],
          calendar: [
            'Par calendrier',
            'Quand le fichier contient plusieurs calendriers concaténés.',
          ],
        },
        count: 'Événements par fichier',
        size: 'Taille maximale (Ko)',
      },
      loaded: {
        events: 'événements',
        series: 'séries récurrentes',
        timezones: 'fuseaux horaires',
        calendars: 'calendrier(s)',
        period: 'période',
        uids: 'identifiants uniques',
      },
      result: {
        title: 'Fichiers produits',
        running: 'Lecture et découpage…',
        file: 'Fichier',
        eventsCol: 'Événements',
        size: 'Taille',
        download: 'Télécharger',
        downloadAll: 'Tout télécharger (ZIP)',
        total: (n: number, files: number) =>
          `${n} événement${n > 1 ? 's' : ''} répartis en ${files} fichier${files > 1 ? 's' : ''}`,
        announce: (files: number) =>
          `${files} fichier${files > 1 ? 's' : ''} produit${files > 1 ? 's' : ''}`,
        check: 'Vérification : aucun événement perdu ni dupliqué.',
        kb: 'Ko',
      },
      warnings: {
        undated: (n: number) =>
          `${n} événement(s) sans date de début, regroupé(s) dans « sans-date ».`,
        oversize: (name: string) =>
          `« ${name} » dépasse à lui seul la taille maximale : il a son propre fichier.`,
        multipleCalendars: (n: number) =>
          `Le fichier contient ${n} calendriers ; ils sont fusionnés par ce mode (utilisez « Par calendrier » pour les séparer).`,
        empty: 'Aucun événement trouvé dans ce fichier.',
        encoding:
          "Des caractères illisibles ont été détectés : le fichier n'est peut-être pas en UTF-8.",
        issues: (n: number) =>
          `${n} anomalie(s) tolérée(s) dans le fichier (lignes illisibles ou composants non fermés).`,
      },
      errors: {
        tooBig: 'Ce fichier dépasse 50 Mo : découpez-le d’abord avec un autre outil.',
        notIcs:
          'Ce fichier ne ressemble pas à un calendrier iCalendar (BEGIN:VCALENDAR introuvable).',
        read: 'Impossible de lire ce fichier.',
        failed:
          'Le calcul n’a pas abouti. Rechargez la page, ou essayez avec un fichier plus petit.',
      },
      privacy: 'Votre fichier reste sur votre ordinateur : il n’est jamais envoyé.',
      seo: {
        whatTitle: "Ce que fait l'outil",
        what: [
          [
            'Six façons de découper',
            "Par nombre d'événements, par taille maximale, par année, par mois, un événement par fichier ou par calendrier.",
          ],
          [
            'Séries récurrentes intactes',
            "Un événement récurrent et ses exceptions (modifications, annulations d'une occurrence) restent toujours dans le même fichier : ils ne sont jamais séparés.",
          ],
          [
            'Fuseaux horaires conservés',
            'Chaque fichier contient les définitions de fuseaux (VTIMEZONE) dont ses événements ont besoin, et rien de plus.',
          ],
          [
            'Contenu inchangé',
            'Les événements sont recopiés ligne à ligne, sans réécriture : participants, rappels, pièces jointes et champs propriétaires sont conservés.',
          ],
        ],
        howTitle: 'Comment l’utiliser',
        how: "Déposez le fichier, choisissez le mode et sa valeur : l'aperçu des fichiers produits se met à jour aussitôt. Téléchargez-les un par un ou tous ensemble dans une archive ZIP, puis importez-les dans votre nouvel agenda.",
        faq: [
          [
            'Pourquoi découper un fichier .ics ?',
            "Certains services limitent la taille ou le nombre d'événements à l'import (Google Agenda, Outlook, applications mobiles). Découper en plusieurs fichiers permet d'importer un gros historique par morceaux.",
          ],
          [
            "Mes événements récurrents risquent-ils d'être cassés ?",
            "Non : les événements qui partagent un même identifiant (UID), c'est-à-dire une série et ses exceptions, sont toujours placés dans le même fichier.",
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
        title: 'ICS Splitter: Split a Google Calendar .ics File Online | Guillaume Richard',
        description:
          'Split a large .ics file into several: by number of events, by size, by year, by month or one per file. Recurring series stay whole. Free.',
        appDescription:
          'Free tool to split an iCalendar (.ics) file into several files, with no data upload.',
      },
      name: 'ICS file splitter',
      card: 'Split a large .ics calendar by number of events, size, year or month.',
      keywords: 'ics ical icalendar calendar split divide file google outlook import',
      h1: 'ICS Splitter: split an ICS file online',
      intro:
        'A calendar export too big to import? Drop your .ics file: it is split into several files ready to import. Recurring series and their exceptions are never separated, and each file keeps only the time zones it needs.',
      form: {
        drop: 'Drop an .ics file here or',
        choose: 'choose a file',
        hint: 'iCalendar export from Google Calendar, Outlook, Apple Calendar, Thunderbird… The file stays on your computer.',
        change: 'Change file',
        mode: 'Split',
        modes: {
          count: ['By number of events', 'A maximum number of events per file.'],
          size: ['By size', 'A maximum size per file (useful for import limits).'],
          year: ['By year', 'One file per start year of the events.'],
          month: ['By month', 'One file per start month of the events.'],
          single: ['One event per file', 'Each event (or series) in its own file.'],
          calendar: ['By calendar', 'When the file contains several concatenated calendars.'],
        },
        count: 'Events per file',
        size: 'Maximum size (KB)',
      },
      loaded: {
        events: 'events',
        series: 'recurring series',
        timezones: 'time zones',
        calendars: 'calendar(s)',
        period: 'period',
        uids: 'unique identifiers',
      },
      result: {
        running: 'Reading and splitting…',
        title: 'Files produced',
        file: 'File',
        eventsCol: 'Events',
        size: 'Size',
        download: 'Download',
        downloadAll: 'Download all (ZIP)',
        total: (n: number, files: number) =>
          `${n} event${n === 1 ? '' : 's'} spread over ${files} file${files === 1 ? '' : 's'}`,
        announce: (files: number) => `${files} file${files === 1 ? '' : 's'} produced`,
        check: 'Check: no event lost or duplicated.',
        kb: 'KB',
      },
      warnings: {
        undated: (n: number) => `${n} event(s) without a start date, grouped in "sans-date".`,
        oversize: (name: string) =>
          `"${name}" alone exceeds the maximum size: it gets its own file.`,
        multipleCalendars: (n: number) =>
          `The file contains ${n} calendars; this mode merges them (use "By calendar" to separate them).`,
        empty: 'No event found in this file.',
        encoding: 'Unreadable characters were detected: the file may not be UTF-8.',
        issues: (n: number) =>
          `${n} anomaly(ies) tolerated in the file (unreadable lines or unclosed components).`,
      },
      errors: {
        failed: 'The calculation did not complete. Reload the page, or try a smaller file.',
        tooBig: 'This file exceeds 50 MB: split it first with another tool.',
        notIcs: 'This file does not look like an iCalendar file (BEGIN:VCALENDAR not found).',
        read: 'This file could not be read.',
      },
      privacy: 'Your file stays on your computer: it is never uploaded.',
      seo: {
        whatTitle: 'What the tool does',
        what: [
          [
            'Six ways to split',
            'By number of events, maximum size, year, month, one event per file or by calendar.',
          ],
          [
            'Recurring series kept whole',
            'A recurring event and its exceptions (changed or cancelled occurrences) always stay in the same file: they are never separated.',
          ],
          [
            'Time zones preserved',
            'Each file contains the time zone definitions (VTIMEZONE) its events need, and nothing else.',
          ],
          [
            'Content unchanged',
            'Events are copied line by line, without rewriting: attendees, reminders, attachments and proprietary fields are kept.',
          ],
        ],
        howTitle: 'How to use it',
        how: 'Drop the file, pick the mode and its value: the preview of the files produced updates immediately. Download them one by one or all together in a ZIP archive, then import them into your new calendar.',
        faq: [
          [
            'Why split an .ics file?',
            'Some services limit the size or number of events on import (Google Calendar, Outlook, mobile apps). Splitting lets you import a large history in pieces.',
          ],
          [
            'Could my recurring events be broken?',
            'No: events sharing the same identifier (UID), i.e. a series and its exceptions, are always placed in the same file.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: ['split-large-ics-file-google-calendar'],
    },
  },
  // Allemand : cette page seulement (essai de décembre 2026, voir docs/seo-plan.md) ; le reste du site est en français et en anglais.
  de: {
    ui: {
      meta: {
        title: 'ICS-Datei aufteilen: Google- und Outlook-Kalender splitten | Guillaume Richard',
        description:
          'Große .ics-Datei online in mehrere Dateien aufteilen: nach Anzahl der Termine, Größe, Jahr oder Monat. Terminserien bleiben vollständig. Kostenlos.',
        appDescription:
          'Kostenloses Tool, das eine iCalendar-Datei (.ics) in mehrere Dateien aufteilt, ohne Daten hochzuladen.',
      },
      name: 'ICS-Datei aufteilen',
      card: 'Einen großen .ics-Kalender nach Anzahl der Termine, Größe, Jahr oder Monat aufteilen.',
      keywords: 'ics ical icalendar kalender aufteilen teilen splitten datei google outlook import',
      h1: 'ICS-Datei online aufteilen',
      intro:
        'Ihr Kalenderexport ist zu groß für den Import? Legen Sie Ihre .ics-Datei hier ab: Sie wird in mehrere importfertige Dateien aufgeteilt. Terminserien und ihre Ausnahmen werden nie getrennt, und jede Datei enthält nur die Zeitzonen, die sie braucht.',
      form: {
        drop: '.ics-Datei hier ablegen oder',
        choose: 'Datei auswählen',
        hint: 'iCalendar-Export aus Google Kalender, Outlook, Apple Kalender, Thunderbird … Die Datei bleibt auf Ihrem Computer.',
        change: 'Andere Datei wählen',
        mode: 'Aufteilen',
        modes: {
          count: ['Nach Anzahl der Termine', 'Eine Höchstzahl von Terminen pro Datei.'],
          size: ['Nach Größe', 'Eine maximale Größe pro Datei (hilfreich bei Importgrenzen).'],
          year: ['Nach Jahr', 'Eine Datei pro Jahr, nach Beginn der Termine.'],
          month: ['Nach Monat', 'Eine Datei pro Monat, nach Beginn der Termine.'],
          single: [
            'Ein Termin pro Datei',
            'Jeder Termin (oder jede Serie) in einer eigenen Datei.',
          ],
          calendar: ['Nach Kalender', 'Wenn die Datei mehrere Kalender hintereinander enthält.'],
        },
        count: 'Termine pro Datei',
        size: 'Maximale Größe (KB)',
      },
      loaded: {
        events: 'Termine',
        series: 'Terminserien',
        timezones: 'Zeitzonen',
        calendars: 'Kalender',
        period: 'Zeitraum',
        uids: 'eindeutige Kennungen',
      },
      result: {
        running: 'Datei wird gelesen und aufgeteilt …',
        title: 'Erzeugte Dateien',
        file: 'Datei',
        eventsCol: 'Termine',
        size: 'Größe',
        download: 'Herunterladen',
        downloadAll: 'Alle herunterladen (ZIP)',
        total: (n: number, files: number) =>
          `${n} Termin${n === 1 ? '' : 'e'} auf ${files} Datei${files === 1 ? '' : 'en'} verteilt`,
        announce: (files: number) => `${files} Datei${files === 1 ? '' : 'en'} erzeugt`,
        check: 'Geprüft: kein Termin verloren oder doppelt.',
        kb: 'KB',
      },
      warnings: {
        undated: (n: number) =>
          `${n} Termin${n === 1 ? '' : 'e'} ohne Startdatum, zusammengefasst in „sans-date“.`,
        oversize: (name: string) =>
          `„${name}“ überschreitet allein die maximale Größe und erhält eine eigene Datei.`,
        multipleCalendars: (n: number) =>
          `Die Datei enthält ${n} Kalender; dieser Modus führt sie zusammen (mit „Nach Kalender“ bleiben sie getrennt).`,
        empty: 'In dieser Datei wurde kein Termin gefunden.',
        encoding:
          'Unlesbare Zeichen gefunden: Die Datei ist möglicherweise nicht in UTF-8 kodiert.',
        issues: (n: number) =>
          `${n} ${n === 1 ? 'Auffälligkeit' : 'Auffälligkeiten'} in der Datei toleriert (unlesbare Zeilen oder nicht geschlossene Komponenten).`,
      },
      errors: {
        failed:
          'Die Berechnung wurde nicht abgeschlossen. Laden Sie die Seite neu oder versuchen Sie es mit einer kleineren Datei.',
        tooBig:
          'Diese Datei ist größer als 50 MB: Teilen Sie sie zuerst mit einem anderen Tool auf.',
        notIcs:
          'Diese Datei sieht nicht wie eine iCalendar-Datei aus (BEGIN:VCALENDAR nicht gefunden).',
        read: 'Diese Datei konnte nicht gelesen werden.',
      },
      privacy: 'Ihre Datei bleibt auf Ihrem Computer: Sie wird nicht hochgeladen.',
      seo: {
        whatTitle: 'Was das Tool macht',
        what: [
          [
            'Sechs Arten der Aufteilung',
            'Nach Anzahl der Termine, maximaler Größe, Jahr, Monat, Kalender oder mit einem Termin pro Datei.',
          ],
          [
            'Terminserien bleiben vollständig',
            'Ein wiederkehrender Termin und seine Ausnahmen (geänderte oder abgesagte Termine) bleiben immer in derselben Datei.',
          ],
          [
            'Zeitzonen bleiben erhalten',
            'Jede Datei enthält genau die Zeitzonendefinitionen (VTIMEZONE), die ihre Termine brauchen.',
          ],
          [
            'Inhalt unverändert',
            'Die Termine werden Zeile für Zeile übernommen: Teilnehmer, Erinnerungen, Anhänge und herstellerspezifische Felder bleiben erhalten.',
          ],
        ],
        howTitle: 'So funktioniert es',
        how: 'Legen Sie die Datei ab und wählen Sie die Art der Aufteilung: Die Vorschau der erzeugten Dateien wird sofort aktualisiert. Laden Sie die Dateien einzeln oder zusammen als ZIP-Archiv herunter und importieren Sie sie in Ihren neuen Kalender.',
        faq: [
          [
            'Warum sollte man eine .ics-Datei aufteilen?',
            'Einige Dienste begrenzen beim Import die Dateigröße oder die Anzahl der Termine (Google Kalender, Outlook, mobile Apps). Mit mehreren kleineren Dateien lässt sich auch ein umfangreicher Kalender importieren.',
          ],
          [
            'Können Terminserien dabei beschädigt werden?',
            'Nein: Termine mit derselben Kennung (UID), also eine Serie und ihre Ausnahmen, landen immer in derselben Datei.',
          ],
          [
            'Werden meine Kalenderdaten hochgeladen?',
            'Nein. Die Datei wird im Browser auf Ihrem Computer gelesen und aufgeteilt.',
          ],
        ],
      },
      related: 'Siehe auch (auf Englisch)',
      relatedLinks: ['split-large-ics-file-google-calendar'],
    },
  },
};
