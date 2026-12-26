# Plan SEO : requêtes ciblées, pages, suivi

**Mis à jour le 6 novembre 2026.** Aucun classement n'est garanti. Les **volumes de recherche ne sont pas renseignés** : sans export de la Search Console ou d'un outil de mots-clés fourni par Guillaume, chaque volume est « à vérifier ». Les requêtes ci-dessous viennent du vocabulaire réel des sujets (termes officiels, questions qu'on pose en support), pas de mesures.

Légende de l'état : **en ligne** (page optimisée pour la requête), **partiel** (page existante, angle ou maillage à renforcer), **prévu** (page à créer), **brouillon**.

## 1. Carte des requêtes

### Fin de Windows 10

| Requête                                                 | Type       | Page cible                                                  | État     |
| ------------------------------------------------------- | ---------- | ----------------------------------------------------------- | -------- |
| fin windows 10 (principale)                             | large      | Hub « Fin de Windows 10 » (prévu) puis article ci-dessous   | prévu    |
| fin du support windows 10 / date fin windows 10         | question   | `/blog/fin-support-windows-10-passer-a-windows-11/`         | en ligne |
| windows 10 esu / mises à jour de sécurité étendues prix | secondaire | même article (section ESU)                                  | en ligne |
| passer de windows 10 à windows 11                       | secondaire | même article                                                | en ligne |
| pc incompatible windows 11 / tpm 2.0 secure boot        | secondaire | article + `/cheatsheets/bios-uefi/`                         | partiel  |
| windows 10 end of support (EN)                          | large      | `/en/blog/windows-10-end-of-support-upgrade-to-windows-11/` | en ligne |

### GAM et Google Workspace en ligne de commande

| Requête                                     | Type          | Page cible                                 | État                                                                                                                              |
| ------------------------------------------- | ------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| gam cheatsheet / gam commandes (principale) | outil         | `/cheatsheets/gam/`                        | en ligne                                                                                                                          |
| aide-mémoire gam / gam google workspace     | secondaire    | `/cheatsheets/gam/`                        | en ligne                                                                                                                          |
| gam delegate / gam déléguer boîte gmail     | longue traîne | `/cheatsheets/gam/?q=deleguer` (recherche) | partiel : la recherche répond, mais l'URL avec `?q=` n'est pas indexée ; un article « GAM : 15 commandes courantes » est envisagé |
| gam create user / gam print users           | longue traîne | `/cheatsheets/gam/`                        | partiel (contenu chargé par JavaScript pour GAM, voir docs/reference.md)                                                          |
| installer gam7                              | question      | à créer (article d'installation)           | prévu                                                                                                                             |

### Secure Boot

| Requête                                             | Type      | Page cible                                                | État     |
| --------------------------------------------------- | --------- | --------------------------------------------------------- | -------- |
| secure boot certificat 2011 expiration (principale) | actualité | `/blog/secure-boot-certificats-2011-expiration-verifier/` | en ligne |
| vérifier secure boot / confirm-securebootuefi       | question  | même article + cheatsheet Windows 11                      | en ligne |
| activer secure boot bios                            | question  | `/cheatsheets/bios-uefi/`                                 | partiel  |
| faille uefi pxe                                     | actualité | `/blog/faille-uefi-pxe-edk2-cve-2026-97631/`              | en ligne |
| secure boot (large)                                 | large     | Hub « Secure Boot » (prévu)                               | prévu    |

### Patch Tuesday

| Requête                                 | Type      | Page cible                                     | État     |
| --------------------------------------- | --------- | ---------------------------------------------- | -------- |
| patch tuesday octobre 2026 (principale) | actualité | `/blog/patch-tuesday-octobre-2026-pme/`        | en ligne |
| patch tuesday novembre 2026             | actualité | à écrire après le 10 novembre 2026             | prévu    |
| patch tuesday (large) / calendrier      | large     | Hub « Patch Tuesday » (liste mensuelle, prévu) | prévu    |

### SMTP AUTH et Exchange Online

| Requête                                                       | Type          | Page cible                                        | État     |
| ------------------------------------------------------------- | ------------- | ------------------------------------------------- | -------- |
| smtp auth exchange online fin (principale)                    | actualité     | `/blog/exchange-online-smtp-auth-basic-fin-2026/` | en ligne |
| scanner smtp office 365 / imprimante envoi mail microsoft 365 | longue traîne | même article                                      | en ligne |
| basic authentication exchange online 2026                     | secondaire    | même article                                      | en ligne |

### Windows Server 2016

| Requête                                      | Type       | Page cible                                            | État     |
| -------------------------------------------- | ---------- | ----------------------------------------------------- | -------- |
| fin support windows server 2016 (principale) | actualité  | `/blog/fin-support-windows-server-2016-janvier-2027/` | en ligne |
| windows server 2016 esu / azure arc          | secondaire | même article                                          | en ligne |
| migrer windows server 2016 vers 2025         | question   | même article                                          | partiel  |

### TLS

| Requête                                           | Type       | Page cible                                             | État     |
| ------------------------------------------------- | ---------- | ------------------------------------------------------ | -------- |
| durée de vie certificat tls 47 jours (principale) | actualité  | `/blog/certificats-tls-duree-de-vie-200-100-47-jours/` | en ligne |
| certificat ssl 200 jours / 2029                   | secondaire | même article                                           | en ligne |

### DNS

| Requête                                    | Type     | Page cible                                                                    | État     |
| ------------------------------------------ | -------- | ----------------------------------------------------------------------------- | -------- |
| enregistrements dns expliqués (principale) | large    | `/blog/enregistrements-dns-a-mx-cname-txt-expliques/`                         | en ligne |
| vérifier dns en ligne / dns lookup         | outil    | `/outils/dns/`                                                                | en ligne |
| propagation dns                            | outil    | `/outils/propagation-dns/`                                                    | en ligne |
| nslookup dig commande                      | question | `/blog/diagnostic-dns-dig-nslookup-propagation-ttl/` + `/cheatsheets/reseau/` | en ligne |
| spf dkim dmarc                             | large    | `/blog/spf-dkim-dmarc-expliques/`                                             | en ligne |

### Active Directory, Intune, PowerShell, sécurité, IA

| Sujet            | Requête principale                        | Page cible                                                         | État                          |
| ---------------- | ----------------------------------------- | ------------------------------------------------------------------ | ----------------------------- |
| Active Directory | commandes powershell active directory     | `/cheatsheets/active-directory/`                                   | en ligne                      |
| Active Directory | id événement 4625 / 4740                  | `/cheatsheets/evenements-windows/` + article journaux              | en ligne                      |
| Intune           | commandes powershell intune               | `/cheatsheets/powershell-m365/` (catégorie Intune)                 | partiel : pas d'article dédié |
| PowerShell       | commandes powershell microsoft 365        | `/cheatsheets/powershell-m365/`                                    | en ligne                      |
| Sécurité         | sécuriser microsoft 365 pme               | `/blog/securiser-microsoft-365-google-workspace-reglages-de-base/` | en ligne                      |
| Sécurité         | que faire après une fuite de données      | article Arkéa (chantier 2)                                         | prévu                         |
| IA               | chatgpt claude gemini comparatif          | hub « IA » (chantier 3)                                            | brouillon                     |
| IA               | données à ne pas mettre dans chatgpt rgpd | article confidentialité (chantier 3)                               | brouillon                     |

## 2. Pages de sujet (hubs) prévues

Une page pilier par grand sujet, qui rassemble articles, outil et cheatsheet, répond aux questions fréquentes (FAQ visible, `FAQPage` seulement si les réponses sont sur la page) et porte une date « mis à jour le ». Ordre : Fin de Windows 10, GAM, Secure Boot, Patch Tuesday, DNS et messagerie, IA. Chaque hub créé : entrée dans le sitemap, le contrat d'URL et ce tableau.

## 3. Étapes manuelles (Guillaume)

1. **Google Search Console** (`https://search.google.com/search-console`) : propriété `grichard.eu` (domaine). Menu Sitemaps : soumettre `root-access.xml`, puis retirer `sitemap.xml` et `sitemap-0.xml` de la liste (les fichiers restent servis). Vérifier « Réussite » et le nombre d'URL découvertes.
2. **Bing Webmaster Tools** (`https://www.bing.com/webmasters`) : ajouter le site (import possible depuis la Search Console), soumettre `https://grichard.eu/root-access.xml`. Bing alimente aussi DuckDuckGo et Copilot.
3. **Demander l'indexation** des pages modifiées le 6 novembre 2026 (Inspection d'URL) : `/cheatsheets/gam/`, `/blog/fin-support-windows-10-passer-a-windows-11/`, `/blog/exchange-online-smtp-auth-basic-fin-2026/`.
4. **Suivi de position** : le plus simple et gratuit est la Search Console elle-même (Performances > Requêtes, filtrer par page, comparer sur 28 jours). Pour un suivi quotidien des requêtes de ce tableau, un outil tiers (par exemple un service de suivi de position payant) est nécessaire : à choisir par Guillaume. **M'envoyer un export CSV** des requêtes (Performances > Exporter) dans un mois permet de remplacer les « à vérifier » par des chiffres réels et de réviser ce plan.
5. **Signaux Web essentiels** : consulter le rapport de la Search Console une fois qu'il a assez de données.

## 4. Données Search Console (3 mois au 10 novembre 2026) et actions

Constat : **beaucoup d'impressions, presque aucun clic**, avec des positions moyennes entre 20 et 90 sur la plupart des requêtes. Le référencement est donc surtout un problème de **pertinence de la page et d'autorité**, pas d'indexation.

| Groupe de requêtes (impressions)                                                                      | Page                                     | Action                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| rapport seo, seo rapport, rapport audit seo/site web (pdf), full seo report, seo page report (≈2 000) | `/outils/seo/`, `/en/tools/seo/`         | titre « Rapport SEO gratuit : audit de page, export PDF » ; FAQ PDF et gratuité ; article « Rapport d'audit SEO : checklist » (FR + EN) |
| sitemap errors, sitemap checker, test sitemap (≈550)                                                  | `/outils/sitemap/`, `/en/tools/sitemap/` | titre orienté « test / erreurs » ; FAQ « Impossible de récupérer » ; article « Erreurs de sitemap.xml » (FR + EN)                       |
| spf dkim dmarc (≈300 en variantes)                                                                    | article SPF, DKIM et DMARC               | déjà en ligne : liens depuis les nouveaux articles et les outils ; à surveiller                                                         |
| migration gmail / g suite vers office 365 (≈300)                                                      | article de migration                     | à renforcer : variantes de vocabulaire (Gmail, G Suite, Office 365) dans les titres de section                                          |
| ics splitter, gb en gio, calcul vlsm / cidr                                                           | outils                                   | titres reformulés sur la requête réelle (« ICS Splitter », « GB to GiB Converter », « Calculatrice CIDR et VLSM »)                      |

**Visibilité dans les réponses d'IA** (pages les plus citées) : surtout les pages **anglaises** (fin de support Windows 10, ICS splitter, dépannage DNS, convertisseur d'unités). Conséquence : garder les versions anglaises aussi complètes que les françaises, avec réponse courte en tête, dates (`updated`) et FAQ.

**Ce que le code ne peut pas faire** : obtenir des liens entrants (backlinks). Pistes : partager les outils sur LinkedIn et GitHub (README), les proposer à des annuaires d'outils, répondre à des questions sur les forums en citant l'outil. Sans liens, les positions 30 à 60 évolueront lentement.

## 5. Données Search Console (3 mois au 23 décembre 2026) et actions

192 clics, environ 27 500 impressions. Position moyenne quotidienne passée d'environ 40 (mi-octobre) à 12 (fin décembre).

| Pages (FR + EN)        | Clics | Impressions | Position (FR / EN)    | Action                                                                                                                                                 |
| ---------------------- | ----- | ----------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Outils ICS             | 135   | 1 168       | 7,1 / 6,6 (découpeur) | priorité : h1 anglais « ICS Splitter » ; liens entrants ; outil de fusion ajouté (`/outils/ics-fusionner/`, `/en/tools/ics-merge/`), demande à mesurer |
| Convertisseur d'unités | 19    | 7 566       | 10,0 / 9,5            | tableau « Go en Mo / GB to GiB » des tailles recherchées, titre et h1 « Go en Mo »                                                                     |
| Migration              | 0     | 1 612       | 37,4 / 15,1           | partie « Gmail ou G Suite vers Office 365 », `seoTitle` et description                                                                                 |
| Fin de Windows 10      | 3     | 3 488       | 11,6 / 9,4            | 26 décembre : titre, description et réponse immédiate en tête, dates de fin de Windows 11, liens internes                                              |
| SPF, DKIM, DMARC       | 0     | 1 901       | 18,8 / 23,4           | 26 décembre : partie « que faire selon le résultat », qui vise les messages d'erreur précis                                                            |
| Rapport SEO            | 1     | 6 356       | 36,1 / 67,1           | ne plus y investir : concurrence très forte                                                                                                            |

### Ajouts du 26 décembre 2026 : agendas ICS

Aucune donnée ne prouve encore la demande pour ces pages : elles prolongent le découpeur, seul groupe qui rapporte des clics.

- **Outils** : `ics-repair` (`/outils/ics-reparer/`, `/en/tools/ics-validator/`), `ics-table` (`/outils/ics-vers-excel-csv/`, `/en/tools/ics-to-csv/`), `csv-ics` (`/outils/csv-vers-ics/`, `/en/tools/csv-to-ics/`).
- **Guides en anglais seulement**, un par message de Google Agenda : `/en/blog/google-calendar-processed-zero-events/` et `/en/blog/google-calendar-processed-x-of-y-events/` (celui-ci traite aussi « The connection to the server was reset », même cause). « Google Calendar is temporarily unavailable » est traité dans l'article sur le découpage, déjà en ligne, pour ne pas créer deux pages sur la même réponse. Seuls les messages cités par l'aide de Google sont repris.
- **Bilan fin mars 2027** : clics et requêtes de chaque page. Traduire les guides en français seulement s'ils obtiennent des clics ; ne pas écrire d'autre guide de message avant.
- **À faire à la main** : demander l'indexation des trois outils anglais, des deux guides et de l'article sur le découpage.

### Essai en allemand : découpeur ICS

Page `/de/tools/ics-datei-aufteilen/` (fin décembre 2026), seule page du site dans cette langue. Point de départ sur trois mois : Allemagne 15 clics, 631 impressions, position 11,75 ; Autriche 1 clic, 66 impressions ; Suisse 3 clics, 819 impressions (toutes langues).

- **Bilan en mars 2027** : clics et impressions de cette page dans la Search Console, et clics d'Allemagne et d'Autriche sur `/en/tools/ics-splitter/` (pour ne pas compter un simple transfert comme un gain).
- **À faire à la main** : relecture par une personne germanophone ; demander l'indexation de la page dans la Search Console.
- Aucune autre traduction avant ce bilan.
