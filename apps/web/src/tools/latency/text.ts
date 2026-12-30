// Textes du test de latence (FR/EN). Serveurs et calculs : tools-core/net/latency.
export const LATENCY = {
  fr: {
    ui: {
      meta: {
        title: 'Test de latence (ping) : sites, régions cloud, jeux | Guillaume Richard',
        description:
          'Mesurez votre latence moyenne vers Google, Amazon, 13 régions AWS et les services de Steam, Riot ou Xbox, avec la gigue. Gratuit, sans installation.',
        appDescription:
          'Test de latence gratuit dans le navigateur : médiane, moyenne, gigue et échecs vers des sites courants, des régions cloud et des services de jeux.',
      },
      name: 'Test de latence',
      card: 'Votre latence moyenne vers Google, Amazon, les régions AWS et les services de Steam, Riot ou Xbox.',
      keywords:
        'ping moyen test latence gigue jitter ms serveur jeux jeu en ligne lag google amazon aws steam riot battle.net xbox playstation',
      h1: 'Test de latence (ping moyen)',
      intro:
        'Mesurez le temps de réponse de vos sites, des grandes régions cloud et des services de jeux, depuis votre connexion.',
      form: {
        groups: 'Serveurs à tester',
        start: 'Lancer le test',
        again: 'Relancer',
        stop: 'Arrêter',
        none: 'Choisissez au moins un groupe de serveurs.',
      },
      groups: {
        sites: 'Sites courants',
        regions: 'Régions cloud (AWS)',
        games: 'Services de jeux',
      },
      groupNotes: {
        sites: 'La réponse vient en général du centre de données le plus proche de vous.',
        regions: 'Serveurs situés dans la région indiquée : le meilleur repère de distance.',
        games:
          'Sites et services web des éditeurs, pas les serveurs de partie : votre ping en jeu sera différent.',
      },
      places: {
        'eu-west-3': 'Paris',
        'eu-central-1': 'Francfort',
        'eu-west-2': 'Londres',
        'eu-west-1': 'Irlande',
        'eu-north-1': 'Stockholm',
        'us-east-1': 'Virginie (États-Unis)',
        'us-east-2': 'Ohio (États-Unis)',
        'us-west-2': 'Oregon (États-Unis)',
        'sa-east-1': 'São Paulo',
        'ap-south-1': 'Mumbai',
        'ap-southeast-1': 'Singapour',
        'ap-northeast-1': 'Tokyo',
        'ap-southeast-2': 'Sydney',
      },
      results: {
        title: 'Résultats',
        progress: (done: number, total: number) => `Test en cours : ${done} serveurs sur ${total}`,
        stopped: (done: number, total: number) =>
          `Test arrêté : ${done} serveurs mesurés sur ${total}.`,
        best: (name: string, ms: string) => `Le plus rapide : ${name}, ${ms}.`,
        nothing:
          'Aucun serveur n’a répondu. Vérifiez votre connexion, un VPN ou un bloqueur de contenu.',
        server: 'Serveur',
        average: 'Moyenne',
        median: 'Médiane',
        level: 'Latence',
        min: 'Min.',
        max: 'Max.',
        jitter: 'Gigue',
        failed: 'Échecs',
        pending: 'En attente',
        unreachable: 'Sans réponse',
        levels: { low: 'Basse', medium: 'Moyenne', high: 'Élevée' },
        note: 'Dix requêtes HTTPS par serveur, après une première qui ouvre la connexion et ne compte pas.',
      },
      seo: {
        whatTitle: 'Ce que mesure l’outil',
        what: [
          [
            'Moyenne et médiane',
            'La moyenne réagit à un seul pic ; la médiane donne la valeur habituelle. Un grand écart entre les deux signale une connexion irrégulière.',
          ],
          [
            'Gigue',
            'L’écart moyen entre deux mesures qui se suivent. En jeu ou en visioconférence, une latence stable vaut mieux qu’une latence basse mais changeante.',
          ],
          [
            'Échecs',
            'Les requêtes restées sans réponse après quatre secondes. Ce n’est pas un taux de perte de paquets : HTTPS renvoie de lui-même les paquets perdus.',
          ],
        ],
        howTitle: 'Comment lire le résultat',
        how: 'Jusqu’à 50 ms, la latence est notée basse ; jusqu’à 100 ms, moyenne ; au-delà, élevée. Ce sont des repères : la distance compte beaucoup, et un serveur à Tokyo ne répondra jamais aussi vite qu’un serveur à Paris. Pour juger votre connexion, regardez d’abord les serveurs proches. S’ils sont lents ou irréguliers, refaites le test avec un câble réseau : si le résultat s’améliore, le Wi-Fi est en cause.',
        table: {
          title: 'Quelle latence pour quel usage ?',
          intro: 'Ordres de grandeur, avec une gigue faible.',
          head: ['Usage', 'Confortable', 'Gênant'],
          rows: [
            ['Jeu de tir ou de combat', 'moins de 50 ms', 'plus de 100 ms'],
            ['Autres jeux en ligne', 'moins de 100 ms', 'plus de 200 ms'],
            ['Appel ou visioconférence', 'moins de 150 ms', 'plus de 300 ms'],
            ['Bureau à distance', 'moins de 100 ms', 'plus de 200 ms'],
          ],
        },
        faq: [
          [
            'Est-ce la même chose que la commande ping ?',
            'Presque. La commande ping envoie des paquets ICMP, ce qu’une page web ne peut pas faire. L’outil chronomètre de petites requêtes HTTPS sur une connexion déjà ouverte : le résultat comprend le temps de réponse du serveur, il est donc souvent un peu plus élevé.',
          ],
          [
            'Est-ce mon ping en jeu ?',
            'Non. Les parties passent en général par UDP, vers des serveurs qu’un navigateur ne peut pas joindre. Le ping affiché par le jeu fait foi. L’outil sert à savoir si votre connexion est rapide et stable, et à comparer les régions.',
          ],
          [
            'Quelle région cloud regarder pour mon jeu ?',
            'Celle où l’éditeur héberge ses serveurs, s’il l’indique. AWS, par exemple, présente Fortnite comme un jeu dont les serveurs tournent sur son cloud : les régions AWS proches de vous donnent alors un ordre de grandeur.',
          ],
          [
            'Pourquoi un serveur est-il « sans réponse » ?',
            'Il refuse ce type de requête, il est en panne, ou un bloqueur de contenu, un pare-feu ou un VPN l’empêche de répondre. Si les autres serveurs répondent, votre connexion n’est pas en cause.',
          ],
        ],
      },
      privacy:
        'Les requêtes partent de votre navigateur vers les serveurs testés, au moment où vous lancez le test : chacun voit votre adresse IP, comme si vous ouvriez son site, mais ni cookie ni adresse de cette page. Mon site ne reçoit et ne garde aucun résultat.',
      related: 'À lire aussi',
      relatedLinks: ['premier-diagnostic-internet-mail-wifi'],
    },
  },
  en: {
    ui: {
      meta: {
        title: 'Latency (ping) test: websites, cloud regions, games | Guillaume Richard',
        description:
          'Measure your average latency to Google, Amazon, 13 AWS regions and Steam, Riot or Xbox services, with jitter. Free, nothing to install.',
        appDescription:
          'Free in-browser latency test: median, average, jitter and failures to common websites, cloud regions and game services.',
      },
      name: 'Latency Test',
      card: 'Your average latency to Google, Amazon, AWS regions and Steam, Riot or Xbox services.',
      keywords:
        'average ping latency test jitter ms game server online gaming lag google amazon aws steam riot battle.net xbox playstation',
      h1: 'Latency test (average ping)',
      intro:
        'Measure how fast websites, major cloud regions and game services respond, from your own connection.',
      form: {
        groups: 'Servers to test',
        start: 'Start the test',
        again: 'Run again',
        stop: 'Stop',
        none: 'Choose at least one group of servers.',
      },
      groups: {
        sites: 'Common websites',
        regions: 'Cloud regions (AWS)',
        games: 'Game services',
      },
      groupNotes: {
        sites: 'The answer usually comes from the data centre closest to you.',
        regions: 'Servers located in the region shown: the best indicator of distance.',
        games:
          'Publishers’ websites and web services, not match servers: your in-game ping will differ.',
      },
      places: {
        'eu-west-3': 'Paris',
        'eu-central-1': 'Frankfurt',
        'eu-west-2': 'London',
        'eu-west-1': 'Ireland',
        'eu-north-1': 'Stockholm',
        'us-east-1': 'Virginia (US)',
        'us-east-2': 'Ohio (US)',
        'us-west-2': 'Oregon (US)',
        'sa-east-1': 'São Paulo',
        'ap-south-1': 'Mumbai',
        'ap-southeast-1': 'Singapore',
        'ap-northeast-1': 'Tokyo',
        'ap-southeast-2': 'Sydney',
      },
      results: {
        title: 'Results',
        progress: (done: number, total: number) => `Testing: ${done} of ${total} servers`,
        stopped: (done: number, total: number) =>
          `Test stopped: ${done} of ${total} servers measured.`,
        best: (name: string, ms: string) => `Fastest: ${name}, ${ms}.`,
        nothing: 'No server answered. Check your connection, a VPN or a content blocker.',
        server: 'Server',
        average: 'Average',
        median: 'Median',
        level: 'Latency',
        min: 'Min.',
        max: 'Max.',
        jitter: 'Jitter',
        failed: 'Failures',
        pending: 'Waiting',
        unreachable: 'No answer',
        levels: { low: 'Low', medium: 'Medium', high: 'High' },
        note: 'Ten HTTPS requests per server, after a first one that opens the connection and does not count.',
      },
      seo: {
        whatTitle: 'What the tool measures',
        what: [
          [
            'Average and median',
            'The average reacts to a single spike; the median gives the usual value. A large gap between the two points to an uneven connection.',
          ],
          [
            'Jitter',
            'The average difference between two consecutive measurements. In games or video calls, steady latency beats latency that is low but keeps changing.',
          ],
          [
            'Failures',
            'Requests left unanswered after four seconds. This is not a packet loss rate: HTTPS resends lost packets by itself.',
          ],
        ],
        howTitle: 'How to read the result',
        how: 'Up to 50 ms, latency is rated low; up to 100 ms, medium; above that, high. These are guides: distance matters a lot, and a server in Tokyo will never answer someone in Paris as fast as a local one. To judge your connection, look at nearby servers first. If they are slow or uneven, run the test again over a network cable: if the result improves, Wi-Fi is the cause.',
        table: {
          title: 'What latency for what use?',
          intro: 'Orders of magnitude, with low jitter.',
          head: ['Use', 'Comfortable', 'Disruptive'],
          rows: [
            ['Shooters and fighting games', 'under 50 ms', 'over 100 ms'],
            ['Other online games', 'under 100 ms', 'over 200 ms'],
            ['Voice or video call', 'under 150 ms', 'over 300 ms'],
            ['Remote desktop', 'under 100 ms', 'over 200 ms'],
          ],
        },
        faq: [
          [
            'Is it the same as the ping command?',
            'Almost. The ping command sends ICMP packets, which a web page cannot do. The tool times small HTTPS requests over a connection that is already open: the result includes the server’s response time, so it is often slightly higher.',
          ],
          [
            'Is this my in-game ping?',
            'No. Matches usually run over UDP, to servers a browser cannot reach. The ping shown by the game is the reference. The tool tells you whether your connection is fast and steady, and lets you compare regions.',
          ],
          [
            'Which cloud region should I look at for my game?',
            'The one where the publisher hosts its servers, if it says so. AWS, for example, presents Fortnite as a game whose servers run on its cloud: the AWS regions near you then give an order of magnitude.',
          ],
          [
            'Why does a server show “No answer”?',
            'It refuses this kind of request, it is down, or a content blocker, firewall or VPN keeps it from answering. If the other servers answer, your connection is not the cause.',
          ],
        ],
      },
      privacy:
        'Requests go from your browser to the tested servers, when you start the test: each one sees your IP address, as if you opened its site, but no cookie and not the address of this page. My site receives and keeps no result.',
      related: 'Read also',
      relatedLinks: ['first-checks-internet-email-wifi-problems'],
    },
  },
};
