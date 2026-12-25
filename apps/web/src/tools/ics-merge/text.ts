// Textes de l'outil de fusion de fichiers ICS (FR/EN).
export const ICS_MERGE = {
  fr: {
    ui: {
      meta: {
        title: 'Fusionner des fichiers ICS en un seul, en ligne | Guillaume Richard',
        description:
          'Réunissez plusieurs fichiers .ics (Google Agenda, Outlook, Apple) en un seul calendrier, sans doublons. Gratuit, dans votre navigateur.',
        appDescription:
          'Outil gratuit pour fusionner plusieurs fichiers iCalendar (.ics) en un seul, sans envoi de données.',
      },
      name: 'Fusion de fichiers ICS',
      card: 'Réunissez plusieurs calendriers .ics en un seul fichier, sans doublons.',
      keywords:
        'ics ical icalendar calendrier agenda fusionner fusion combiner reunir regrouper merge fichiers google outlook doublons',
      h1: 'Fusionner des fichiers ICS',
      intro:
        'Plusieurs exports de calendrier à réunir ? Déposez vos fichiers .ics : ils sont fusionnés en un seul fichier prêt à importer. Un événement présent dans plusieurs fichiers n’est gardé qu’une fois, dans sa version la plus récente.',
      form: {
        label: 'Fichiers à fusionner',
        drop: 'Déposez vos fichiers .ics ici ou',
        choose: 'choisissez des fichiers',
        add: 'Ajouter des fichiers',
        hint: 'Exports iCalendar de Google Agenda, Outlook, Apple Calendrier, Thunderbird… 50 fichiers et 50 Mo au plus. Ils restent sur votre ordinateur.',
        name: 'Nom du calendrier (facultatif)',
        nameHint: 'Vide : le nom commun aux fichiers, s’ils portent tous le même.',
        dedupe: 'Retirer les doublons',
      },
      list: {
        title: 'Fichiers choisis',
        file: 'Fichier',
        events: 'Événements',
        size: 'Taille',
        remove: 'Retirer',
        kb: 'Ko',
      },
      result: {
        running: 'Lecture et fusion…',
        needTwo: 'Ajoutez au moins deux calendriers lisibles pour les fusionner.',
        title: 'Calendrier fusionné',
        fileName: 'calendrier-fusionne',
        download: 'Télécharger',
        total: (n: number, files: number) =>
          `${n} événement${n > 1 ? 's' : ''}, à partir de ${files} fichiers`,
        others: (n: number) =>
          n > 1
            ? `${n} tâches ou notes de journal conservées.`
            : '1 tâche ou note de journal conservée.',
        duplicates: (n: number) =>
          n > 1 ? `${n} doublons identiques retirés.` : '1 doublon identique retiré.',
        outdated: (n: number) =>
          n > 1
            ? `${n} versions en trop retirées : la plus récente de chaque événement est gardée.`
            : '1 version en trop retirée : la plus récente de l’événement est gardée.',
        zones: (names: string) =>
          `Fuseaux de même nom mais de règles différentes, distingués pour ne décaler aucun horaire : ${names}.`,
        large: 'Le fichier dépasse 1 Mo : certains agendas peuvent le refuser à l’import.',
        split: 'Découper un fichier ICS',
      },
      warnings: {
        rejected: (n: number) =>
          n > 1
            ? `${n} fichiers illisibles ne sont pas dans le résultat.`
            : '1 fichier illisible n’est pas dans le résultat.',
        encoding: 'Caractères illisibles détectés : le fichier n’est peut-être pas en UTF-8.',
      },
      errors: {
        failed: 'Le calcul n’a pas abouti. Rechargez la page, ou essayez avec moins de fichiers.',
        tooBig: 'Ces fichiers dépassent 50 Mo au total : ils n’ont pas été ajoutés.',
        tooMany: 'L’outil accepte 50 fichiers au plus : ceux-ci n’ont pas été ajoutés.',
        notIcs: 'Ce fichier ne ressemble pas à un calendrier (BEGIN:VCALENDAR introuvable).',
        read: 'Ce fichier n’a pas pu être lu.',
      },
      privacy: 'Vos fichiers restent sur votre ordinateur : ils ne sont jamais envoyés.',
      seo: {
        whatTitle: 'Ce que fait l’outil',
        what: [
          [
            'Un seul calendrier valide',
            'Les événements, les tâches et les notes de journal de tous les fichiers sont réunis dans un seul calendrier, avec un seul en-tête.',
          ],
          [
            'Doublons retirés',
            'Un événement est reconnu par son identifiant (UID). S’il existe en plusieurs versions, la plus récente est gardée. L’option se désactive.',
          ],
          [
            'Séries récurrentes entières',
            'Une série et ses exceptions (occurrences déplacées ou annulées) sont toutes conservées.',
          ],
          [
            'Fuseaux horaires conservés',
            'Chaque fuseau utilisé est écrit une fois. Deux fuseaux de même nom mais de règles différentes sont distingués, pour ne décaler aucun horaire.',
          ],
        ],
        howTitle: 'Comment l’utiliser',
        how: 'Déposez tous les fichiers, en une ou plusieurs fois, et retirez ceux dont vous ne voulez pas. Donnez un nom au calendrier si besoin, puis téléchargez le fichier et importez-le dans votre agenda. Avant un import important, essayez dans un calendrier vide : il se supprime d’un coup si le résultat ne convient pas.',
        faq: [
          [
            'Peut-on coller deux fichiers .ics bout à bout ?',
            'Le résultat contient alors plusieurs calendriers à la suite, avec leurs doublons, et une application peut ne lire que le premier. La fusion écrit un seul calendrier.',
          ],
          [
            'Pourquoi reste-t-il des doublons ?',
            'Deux agendas peuvent donner des identifiants différents au même rendez-vous, par exemple après un import. L’outil les garde tous les deux plutôt que de risquer d’effacer un vrai événement.',
          ],
          [
            'Les couleurs et les partages sont-ils repris ?',
            'Seul ce qui est écrit dans les fichiers est repris. Les partages et, le plus souvent, les couleurs sont des réglages de l’agenda, absents de l’export.',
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
        title: 'ICS Merge: Combine Several .ics Files Online | Guillaume Richard',
        description:
          'Merge several .ics files (Google Calendar, Outlook, Apple) into one calendar, without duplicates. Free, in your browser, nothing is uploaded.',
        appDescription:
          'Free tool to merge several iCalendar (.ics) files into one, with no data upload.',
      },
      name: 'ICS file merger',
      card: 'Combine several .ics calendars into one file, without duplicates.',
      keywords:
        'ics ical icalendar calendar merge combine join files google outlook duplicates single',
      h1: 'ICS Merge: combine ICS files online',
      intro:
        'Several calendar exports to bring together? Drop your .ics files: they are merged into a single file ready to import. An event found in several files is kept only once, in its most recent version.',
      form: {
        label: 'Files to merge',
        drop: 'Drop your .ics files here or',
        choose: 'choose files',
        add: 'Add files',
        hint: 'iCalendar exports from Google Calendar, Outlook, Apple Calendar, Thunderbird… Up to 50 files and 50 MB. They stay on your computer.',
        name: 'Calendar name (optional)',
        nameHint: 'Empty: the name shared by the files, if they all have the same one.',
        dedupe: 'Remove duplicates',
      },
      list: {
        title: 'Chosen files',
        file: 'File',
        events: 'Events',
        size: 'Size',
        remove: 'Remove',
        kb: 'KB',
      },
      result: {
        running: 'Reading and merging…',
        needTwo: 'Add at least two readable calendars to merge them.',
        title: 'Merged calendar',
        fileName: 'merged-calendar',
        download: 'Download',
        total: (n: number, files: number) => `${n} event${n === 1 ? '' : 's'}, from ${files} files`,
        others: (n: number) =>
          n === 1 ? '1 task or journal entry kept.' : `${n} tasks or journal entries kept.`,
        duplicates: (n: number) =>
          n === 1 ? '1 identical duplicate removed.' : `${n} identical duplicates removed.`,
        outdated: (n: number) =>
          n === 1
            ? '1 extra version removed: the most recent version of the event is kept.'
            : `${n} extra versions removed: the most recent version of each event is kept.`,
        zones: (names: string) =>
          `Time zones with the same name but different rules, told apart so that no time shifts: ${names}.`,
        large: 'The file exceeds 1 MB: some calendars may refuse to import it.',
        split: 'Split an ICS file',
      },
      warnings: {
        rejected: (n: number) =>
          n === 1
            ? '1 unreadable file is not in the result.'
            : `${n} unreadable files are not in the result.`,
        encoding: 'Unreadable characters were detected: the file may not be UTF-8.',
      },
      errors: {
        failed: 'The calculation did not complete. Reload the page, or try fewer files.',
        tooBig: 'These files exceed 50 MB in total: they were not added.',
        tooMany: 'The tool accepts up to 50 files: these were not added.',
        notIcs: 'This file does not look like a calendar (BEGIN:VCALENDAR not found).',
        read: 'This file could not be read.',
      },
      privacy: 'Your files stay on your computer: they are never uploaded.',
      seo: {
        whatTitle: 'What the tool does',
        what: [
          [
            'One valid calendar',
            'Events, tasks and journal entries from all the files are gathered in a single calendar, with a single header.',
          ],
          [
            'Duplicates removed',
            'An event is recognized by its identifier (UID). If it exists in several versions, the most recent one is kept. This option can be turned off.',
          ],
          [
            'Recurring series kept whole',
            'A series and its exceptions (moved or cancelled occurrences) are all kept.',
          ],
          [
            'Time zones preserved',
            'Each time zone in use is written once. Two time zones with the same name but different rules are told apart, so that no time shifts.',
          ],
        ],
        howTitle: 'How to use it',
        how: 'Drop all the files, in one or several goes, and remove the ones you do not want. Name the calendar if needed, then download the file and import it into your calendar. Before a large import, try it in an empty calendar: you can delete it in one go if the result is not right.',
        faq: [
          [
            'Can I just paste two .ics files together?',
            'The result then holds several calendars in a row, duplicates included, and an application may only read the first one. Merging writes a single calendar.',
          ],
          [
            'Why are there still duplicates?',
            'Two calendars can give different identifiers to the same appointment, for example after an import. The tool keeps both rather than risk deleting a real event.',
          ],
          [
            'Are colors and sharing settings kept?',
            'Only what is written in the files is kept. Sharing settings and, most often, colors belong to the calendar application and are not in the export.',
          ],
        ],
      },
      related: 'See also',
      relatedLinks: ['split-large-ics-file-google-calendar'],
    },
  },
};
