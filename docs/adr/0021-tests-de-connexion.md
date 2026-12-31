# ADR 0021 : test de latence et test de débit, depuis le navigateur

**Statut** : accepté (2026-12-30)

**Contexte.** Guillaume veut connaître son ping moyen vers des sites courants et des serveurs de jeux, et mesurer son débit. L'hébergement n'offre que des fichiers statiques et du PHP. Une mesure faite par le serveur donnerait la connexion d'OVH, pas celle du visiteur.

**Décision.**

- **Latence** (`tools-core/net/latency`) : dix requêtes HTTPS par serveur en mode `no-cors`, après une première qui ouvre la connexion et n'est pas comptée ; trois serveurs à la fois. La page dit « latence » et explique l'écart avec la commande `ping`.
- **Groupes** : sites courants, régions AWS (point d'accès public `dynamodb.<région>.amazonaws.com/ping`), services web des éditeurs de jeux. Les serveurs de partie passent en général par UDP, hors de portée d'une page web : la page l'écrit.
- **Régions de Fortnite et de League of Legends** (ajout du 31 décembre 2026) : repères de distance, annoncés comme des estimations. AWS indique héberger Fortnite, mais Epic ne publie pas de ville : on mesure la région AWS la plus proche de chaque région du jeu. Pour League of Legends, les villes viennent du [wiki de la communauté](https://wiki.leagueoflegends.com/en-us/Servers), pas de Riot. Amsterdam, Chicago, Miami, Santiago et Dallas, sans région AWS complète, passent par les pages de test réseau de Vultr (`robots.txt`, statique : leur page d'accueil, calculée, ajoute environ 200 ms). Non couverts : Bahreïn (la région AWS ne répond pas), Istanbul, Taipei et Hô Chi Minh-Ville. Une adresse présente dans plusieurs groupes n'est mesurée qu'une fois.
- **Régions de Valorant et de Counter-Strike 2** (même jour) : même principe. Riot ne publie pas la liste des villes de Valorant ; elles viennent d'un [guide de Hone](https://hone.gg/blog/change-server-region-in-valorant/), seule source lisible. Pour Counter-Strike 2, ce sont les villes du réseau de relais que Valve publie ([GetSDRConfig](https://api.steampowered.com/ISteamApps/GetSDRConfig/v1/?appid=730)), ce qui ne prouve pas que chacune héberge des parties. Non couverts : Istanbul et Bahreïn (Valorant) ; Vienne, Helsinki, Falkenstein, Lima, Buenos Aires, Guam, Chennai, Fujaïrah, Wenatchee et la Chine (Counter-Strike 2).
- **Liste fermée.** Une adresse libre demanderait une CSP ouverte à tout le web. Chaque origine est déclarée une à une dans `MEASURE_ORIGINS`, sans `*.amazonaws.com`, qui autoriserait n'importe quel espace de stockage.
- **Débit** : `@cloudflare/speedtest`, le module qui fait tourner speed.cloudflare.com, chargé au clic seulement. Deux modes, dont le volume maximal est annoncé avant le test.
- **Vie privée** : rien ne part avant le clic, aucun cookie, aucun référent pour la latence. L'envoi du bilan à Cloudflare, actif par défaut dans le module, est coupé par l'option prévue pour cela (`logAimApiUrl: null`).

**Pourquoi cette dépendance.**

| Critère           | `@cloudflare/speedtest`                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| Poids (compressé) | 16 Ko avant minification, sans dépendance, chargé au clic                                        |
| Maintenance       | actif (1.17.0 de novembre 2026 ; la 1.18.0, sortie la veille, attendra d'avoir fait ses preuves) |
| Sécurité          | MIT, ni `eval` ni script injecté ; une seule origine à autoriser                                 |
| Compatibilité OVH | fichier statique                                                                                 |

**Écartés.** Un fichier de test chez OVH (débit partagé, charge pour le site) ; M-Lab (publie les mesures avec l'adresse IP) ; Epic Games et EA (refusent les requêtes d'une autre origine) ; Minecraft (temps de réponse trop irréguliers) ; Wikipédia (échoue sous la CSP du site).

**Conséquences.** Un service tiers peut changer d'adresse ou refuser les requêtes : la ligne affiche « Sans réponse », sans gêner les autres. Ajouter un serveur : `LATENCY_TARGETS`, `MEASURE_ORIGINS`, puis vérifier dans un vrai navigateur avec la CSP de production (une redirection vers une autre origine y est bloquée).
