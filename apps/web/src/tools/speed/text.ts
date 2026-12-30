// Textes du test de débit (FR/EN). Séquence de mesures : tools-core/net/speed ; moteur : @cloudflare/speedtest (ADR 0021).
import { planMegabytes } from '@grichard/tools-core/net/speed';

export const SPEED = {
  fr: {
    ui: {
      meta: {
        title: 'Test de débit internet : speedtest et latence | Guillaume Richard',
        description:
          'Mesurez votre débit descendant et montant, votre latence au repos et quand la ligne est chargée. Speedtest gratuit, sans publicité ni installation.',
        appDescription:
          'Test de débit gratuit : téléchargement, envoi, latence, gigue et latence en charge, mesurés vers le réseau de Cloudflare.',
      },
      name: 'Test de débit',
      card: 'Débit descendant et montant, latence au repos et quand la connexion est chargée.',
      keywords:
        'speedtest speed test debit internet connexion fibre adsl 4g 5g mbit telechargement envoi upload download bufferbloat latence en charge',
      h1: 'Test de débit internet',
      intro:
        'Mesurez votre débit dans les deux sens, et ce que devient votre latence quand la ligne travaille.',
      form: {
        mode: 'Type de test',
        full: `Complet (jusqu’à ${planMegabytes('full')} Mo)`,
        light: `Léger (jusqu’à ${planMegabytes('light')} Mo)`,
        hint: 'Sur un forfait mobile limité, choisissez le test léger. Il est moins précis sur une connexion rapide et n’y mesure pas toujours la latence en charge.',
        start: 'Lancer le test',
        again: 'Relancer',
        stop: 'Arrêter',
      },
      results: {
        title: 'Résultats',
        phases: {
          latency: 'Mesure de la latence…',
          download: 'Mesure du téléchargement…',
          upload: 'Mesure de l’envoi…',
        },
        stopped: 'Test arrêté : résultats partiels.',
        incomplete: 'Test incomplet : certaines mesures n’ont pas abouti.',
        failed:
          'Le serveur de test n’a pas répondu. Vérifiez votre connexion, un VPN ou un bloqueur de contenu.',
        download: 'Téléchargement',
        upload: 'Envoi',
        latency: 'Latence au repos',
        loaded: 'Latence en charge',
        perSecond: 'Mo/s',
        jitter: (ms: string) => `Gigue : ${ms}`,
        both: (down: string, up: string) => `Téléchargement : ${down}. Envoi : ${up}.`,
        loadedDetail: (down: string, up: string) =>
          `Pendant le téléchargement : ${down} ; pendant l’envoi : ${up}`,
        load: {
          steady: (ms: string) =>
            `La latence reste stable quand la connexion est chargée (+${ms}).`,
          noticeable: (ms: string) =>
            `La latence augmente de ${ms} quand la connexion est chargée : un jeu ou un appel peut s’en ressentir pendant un gros transfert.`,
          strong: (ms: string) =>
            `La latence augmente de ${ms} quand la connexion est chargée : un gros transfert peut faire saccader un appel ou un jeu. La gestion de file d’attente du routeur (SQM ou QoS) peut corriger cela.`,
        },
        note: 'Mesuré vers le centre de données Cloudflare qui répond à votre connexion.',
      },
      seo: {
        whatTitle: 'Ce que mesure l’outil',
        what: [
          [
            'Téléchargement et envoi',
            'Des fichiers de plus en plus gros, dans un sens puis dans l’autre. Le débit retenu est proche du meilleur observé (90e centile), en Mbit/s et en Mo/s.',
          ],
          [
            'Latence au repos',
            'Le temps d’un aller-retour quand rien d’autre ne circule, avec la gigue, c’est-à-dire ses variations.',
          ],
          [
            'Latence en charge',
            'Le même aller-retour pendant les transferts. Si elle s’envole, les appels saccadent dès que quelqu’un envoie un gros fichier, même avec un bon débit.',
          ],
        ],
        howTitle: 'Comment obtenir une mesure fiable',
        how: 'Branchez l’ordinateur à la box avec un câble, fermez les téléchargements et le VPN, puis faites deux ou trois tests à des heures différentes. Comparez ensuite avec un test en Wi-Fi : l’écart montre ce que le Wi-Fi vous coûte. Au-delà de 1 Gbit/s, le navigateur et l’ordinateur peuvent devenir la limite.',
        table: {
          title: 'Combien de temps pour télécharger 10 Go ?',
          intro: 'Durée théorique au débit indiqué, sans autre usage de la connexion.',
          head: ['Débit', 'En Mo/s', 'Durée pour 10 Go'],
          rows: [
            ['20 Mbit/s', '2,5 Mo/s', '1 h 7 min'],
            ['100 Mbit/s', '12,5 Mo/s', '13 min 20 s'],
            ['300 Mbit/s', '37,5 Mo/s', '4 min 27 s'],
            ['1 000 Mbit/s', '125 Mo/s', '1 min 20 s'],
          ],
        },
        faq: [
          [
            'Pourquoi le résultat est-il inférieur au débit de mon abonnement ?',
            'Le débit annoncé est un maximum. Le Wi-Fi, une carte réseau limitée à 100 Mbit/s, un VPN, un autre appareil qui télécharge ou l’heure de pointe le réduisent. Testez d’abord avec un câble.',
          ],
          [
            'Quelle différence entre Mbit/s et Mo/s ?',
            'Un octet vaut 8 bits : 100 Mbit/s correspondent à 12,5 Mo/s. Les opérateurs parlent en Mbit/s, les logiciels de téléchargement souvent en Mo/s.',
          ],
          [
            'Pourquoi un autre speedtest donne-t-il un résultat différent ?',
            'Chaque service a ses serveurs et sa méthode. Beaucoup ouvrent plusieurs connexions à la fois et affichent un débit plus haut ; ici, chaque fichier passe par une seule requête. Comparez plutôt des tests faits avec le même outil.',
          ],
          [
            'Combien de données le test consomme-t-il ?',
            `Au plus ${planMegabytes('full')} Mo en mode complet et ${planMegabytes('light')} Mo en mode léger. Une connexion lente en consomme moins : le test s’arrête dès que les fichiers sont assez gros pour une mesure fiable.`,
          ],
        ],
      },
      privacy:
        'Le test échange des données sans signification avec Cloudflare (speed.cloudflare.com), depuis votre navigateur et seulement quand vous le lancez. Cloudflare voit votre adresse IP. L’envoi du bilan de mesure à Cloudflare, prévu par défaut dans son module, est désactivé ici, et mon site ne reçoit ni ne garde aucun résultat.',
      related: 'À lire aussi',
      relatedLinks: [
        'go-gio-disque-931-go-temps-telechargement',
        'premier-diagnostic-internet-mail-wifi',
      ],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Internet speed test: download, upload, latency | Guillaume Richard',
        description:
          'Measure your download and upload speed, your latency at rest and when the line is busy. Free speed test, no ads, nothing to install.',
        appDescription:
          'Free speed test: download, upload, latency, jitter and loaded latency, measured to Cloudflare’s network.',
      },
      name: 'Speed Test',
      card: 'Download and upload speed, latency at rest and when the connection is busy.',
      keywords:
        'speedtest speed test internet connection bandwidth fibre broadband 4g 5g mbps download upload bufferbloat loaded latency',
      h1: 'Internet speed test',
      intro:
        'Measure your speed in both directions, and what happens to your latency when the line is busy.',
      form: {
        mode: 'Type of test',
        full: `Full (up to ${planMegabytes('full')} MB)`,
        light: `Light (up to ${planMegabytes('light')} MB)`,
        hint: 'On a limited mobile plan, choose the light test. It is less accurate on a fast connection, where it may not measure loaded latency.',
        start: 'Start the test',
        again: 'Run again',
        stop: 'Stop',
      },
      results: {
        title: 'Results',
        phases: {
          latency: 'Measuring latency…',
          download: 'Measuring download…',
          upload: 'Measuring upload…',
        },
        stopped: 'Test stopped: partial results.',
        incomplete: 'Incomplete test: some measurements did not finish.',
        failed:
          'The test server did not answer. Check your connection, a VPN or a content blocker.',
        download: 'Download',
        upload: 'Upload',
        latency: 'Idle latency',
        loaded: 'Loaded latency',
        perSecond: 'MB/s',
        jitter: (ms: string) => `Jitter: ${ms}`,
        both: (down: string, up: string) => `Download: ${down}. Upload: ${up}.`,
        loadedDetail: (down: string, up: string) =>
          `While downloading: ${down}; while uploading: ${up}`,
        load: {
          steady: (ms: string) => `Latency stays steady when the connection is busy (+${ms}).`,
          noticeable: (ms: string) =>
            `Latency rises by ${ms} when the connection is busy: a game or a call may suffer during a large transfer.`,
          strong: (ms: string) =>
            `Latency rises by ${ms} when the connection is busy: a large transfer can make a call or a game stutter. Queue management on the router (SQM or QoS) can fix this.`,
        },
        note: 'Measured to the Cloudflare data centre that answers your connection.',
      },
      seo: {
        whatTitle: 'What the tool measures',
        what: [
          [
            'Download and upload',
            'Larger and larger files, in one direction then the other. The speed shown is close to the best observed (90th percentile), in Mbit/s and MB/s.',
          ],
          [
            'Idle latency',
            'The time of a round trip when nothing else is going through, with jitter, meaning how much it varies.',
          ],
          [
            'Loaded latency',
            'The same round trip during the transfers. If it soars, calls stutter as soon as someone sends a large file, even with a good speed.',
          ],
        ],
        howTitle: 'How to get a reliable measurement',
        how: 'Connect the computer to the router with a cable, close downloads and the VPN, then run two or three tests at different times. Compare with a Wi-Fi test: the gap shows what Wi-Fi costs you. Above 1 Gbit/s, the browser and the computer can become the limit.',
        table: {
          title: 'How long to download 10 GB?',
          intro: 'Theoretical time at the speed shown, with nothing else using the connection.',
          head: ['Speed', 'In MB/s', 'Time for 10 GB'],
          rows: [
            ['20 Mbit/s', '2.5 MB/s', '1 h 7 min'],
            ['100 Mbit/s', '12.5 MB/s', '13 min 20 s'],
            ['300 Mbit/s', '37.5 MB/s', '4 min 27 s'],
            ['1,000 Mbit/s', '125 MB/s', '1 min 20 s'],
          ],
        },
        faq: [
          [
            'Why is the result below the speed of my plan?',
            'The advertised speed is a maximum. Wi-Fi, a network card limited to 100 Mbit/s, a VPN, another device downloading or peak hours reduce it. Test with a cable first.',
          ],
          [
            'What is the difference between Mbit/s and MB/s?',
            'A byte is 8 bits: 100 Mbit/s equals 12.5 MB/s. Providers use Mbit/s, download software often uses MB/s.',
          ],
          [
            'Why does another speed test give a different result?',
            'Each service has its own servers and method. Many open several connections at once and show a higher speed; here, each file goes through a single request. Compare tests run with the same tool instead.',
          ],
          [
            'How much data does the test use?',
            `At most ${planMegabytes('full')} MB in full mode and ${planMegabytes('light')} MB in light mode. A slow connection uses less: the test stops as soon as files are large enough for a reliable measurement.`,
          ],
        ],
      },
      privacy:
        'The test exchanges meaningless data with Cloudflare (speed.cloudflare.com), from your browser and only when you start it. Cloudflare sees your IP address. Its module sends a measurement summary to Cloudflare by default: this is turned off here, and my site neither receives nor keeps any result.',
      related: 'Read also',
      relatedLinks: ['first-checks-internet-email-wifi-problems'],
    },
  },
};
