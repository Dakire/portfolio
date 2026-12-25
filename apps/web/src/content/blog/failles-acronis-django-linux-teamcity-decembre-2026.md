---
title: 'Acronis, Django, noyau Linux, TeamCity : les failles de la semaine du 30 novembre 2026'
seoTitle: 'Failles Acronis, Django, Linux IPv6 : que faire'
description: 'Faille Acronis exploitée (cPanel, Plesk), correctifs Django du 2 décembre, contournement de pare-feu Linux via IPv6, TeamCity : qui est concerné, quoi faire.'
summary: "Quatre sujets à traiter cette semaine si vous administrez des serveurs. Une faille de l'extension de sauvegarde Acronis pour cPanel et Plesk est exploitée, et figure au catalogue de la CISA depuis le 3 décembre. Django a corrigé le 2 décembre sept failles, dont deux graves. Une faille du noyau Linux permet de contourner un pare-feu avec des fragments IPv6. Et TeamCity corrige une usurpation d'agent de build, exploitée elle aussi."
date: 2026-12-06
updated: 2026-12-25
category: actualites
tags: ['Acronis', 'Django', 'Linux', 'TeamCity', 'Correctifs']
---

_Article rédigé le 6 décembre 2026, à partir des avis de Django et de Red Hat, du catalogue de la CISA et de la presse spécialisée. Les avis d'Acronis et de JetBrains n'étaient pas consultables directement : leurs détails viennent de la presse et sont signalés comme tels. Sources en fin d'article._

## Par où commencer

| Priorité | Produit                                  | Pourquoi                               |
| -------- | ---------------------------------------- | -------------------------------------- |
| 1        | Extension Acronis Backup pour cPanel/WHM | Exploitée, au catalogue KEV de la CISA |
| 1        | TeamCity On-Premises exposé sur Internet | Exploitée, au catalogue KEV de la CISA |
| 2        | Django (sites avec GeoDjango et PostGIS) | Grave, code d'exploitation public      |
| 3        | Noyau Linux (pare-feu avec IPv6)         | Critique, pas d'exploitation signalée  |

## 1. Acronis : l'extension de sauvegarde pour cPanel et Plesk, exploitée

### Ce qui est confirmé

- **La faille** : CVE-2026-87887, un défaut d'autorisation dans l'extension **Acronis Backup pour cPanel/WHM** et pour **Plesk** (Linux), qui permet à un attaquant non authentifié d'accéder à des informations sensibles.
- **L'exploitation** : la CISA l'a ajoutée le **3 décembre 2026** à son catalogue des failles exploitées (KEV). Selon la presse, Acronis confirme des attaques ciblées contre des installations cPanel/WHM.

### Versions (selon la presse, l'avis d'Acronis n'ayant pas pu être consulté)

- cPanel/WHM : versions antérieures à **1.9.3.1031**, et la version **1.9.4**. Acronis conseille aux utilisateurs de la 1.9.4 de **revenir en 1.9.3.1031** en attendant un correctif propre à cette version.
- Plesk : versions antérieures à **1.8.12.659**.

### Que faire ?

1. **Mettez à jour l'extension** (ou revenez en 1.9.3.1031 si vous êtes en 1.9.4).
2. **Cherchez des traces** : la mise à jour ne répare pas une compromission antérieure. Vérifiez les plans de sauvegarde (modifications inexpliquées, destinations inconnues) et les commandes exécutées avant ou après les sauvegardes, puis les journaux du serveur.
3. Si vous êtes client d'un hébergeur qui utilise cPanel ou Plesk, vous n'avez rien à faire vous-même : c'est à lui de mettre à jour.

## 2. Django : sept failles corrigées le 2 décembre

### Ce qui est confirmé

Le projet Django a publié le 2 décembre 2026 les versions **6.1.4, 6.0.11 et 5.2.20**, qui corrigent sept failles. Les deux plus graves (« high » selon la politique de Django) :

- **CVE-2026-124827** : une valeur affectée à un champ `RasterField` (GeoDjango) peut amener GDAL à **écrire un fichier à un emplacement choisi par l'attaquant**, ce qui, selon le pilote raster, peut permettre une **exécution de code à distance**. Le champ était modifiable par défaut dans l'administration et les `ModelForm`. Seuls les projets qui utilisent `RasterField`, donc **PostGIS**, sont concernés ; les champs géométriques ne le sont pas. Du code d'exploitation a été publié les 2 et 3 décembre ; aucune exploitation n'était signalée au 4 décembre.
- **CVE-2026-132092** : une **injection SQL** dans les recherches `range` et `in`.

Les cinq autres sont de gravité modérée ou faible : XSS dans le filtre `truncatechars_html`, empoisonnement de cache, fuites d'informations dans les listes de l'administration, dépassement mémoire dans `OGRGeometry.wkb`.

### Que faire ?

1. **Mettez à jour** dans votre branche : `pip install --upgrade "django>=5.2.20,<5.3"` (ou l'équivalent pour 6.0 et 6.1), puis vos tests.
2. Si vous ne pouvez pas mettre à jour tout de suite et que vous utilisez `RasterField`, **rendez le champ non modifiable** (`editable=False`) : c'est ce que fait le correctif.
3. Les branches antérieures à 5.2 ne sont plus maintenues : elles ne reçoivent pas ces correctifs.

## 3. Noyau Linux : contourner un pare-feu avec des fragments IPv6

### Ce qui est confirmé

- **La faille** : CVE-2026-139281, notée **9,1 sur 10** (CVSS 3.1) par Red Hat. Dans le suivi de connexions de Netfilter (`nf_conntrack`), le réassemblage des fragments IPv6 peut **mal classer du trafic et lui faire contourner les règles d'un pare-feu à états**. Selon la presse, le défaut remonte à 2006.
- **Les correctifs** : les branches stables du noyau sont corrigées ; Red Hat a publié le 3 décembre un correctif critique (RHSA-2026:107921, pour RHEL 6 en support étendu). **Un redémarrage est nécessaire.**
- **Aucune exploitation** n'est signalée.

### Êtes-vous concerné ?

Surtout si un serveur ou un routeur Linux **filtre du trafic IPv6 venant d'Internet** avec `iptables` ou `nftables` en mode « à états » (règles `ct state` ou `-m state`). Un poste qui n'expose aucun service est beaucoup moins exposé.

### Que faire ?

1. **Installez le noyau corrigé** de votre distribution dès qu'il est publié, puis **redémarrez** : `uname -r` doit ensuite afficher la nouvelle version.
2. **En attendant**, Red Hat propose de désactiver IPv6, ce qui coupe toute connectivité IPv6 : à réserver aux machines qui n'en ont pas besoin. Autre option : filtrer l'IPv6 entrant en amont (pare-feu périmétrique ou de l'hébergeur).

La cheatsheet [Linux et Proxmox](/cheatsheets/linux-proxmox/) rassemble les commandes utiles pour vérifier le noyau et les services après redémarrage.

## 4. TeamCity : usurpation d'un agent de build

Les détails ci-dessous viennent de la presse spécialisée ; l'avis de JetBrains n'a pas pu être consulté.

- **La faille** : CVE-2026-136858, notée 9,1, permet à un attaquant distant non authentifié de **se faire passer pour un agent de build** de TeamCity On-Premises. TeamCity Cloud n'est pas concerné. **Elle est exploitée** : watchTowr a observé des attaques dès le lendemain de la publication, et la CISA l'a ajoutée à son catalogue le 10 décembre (mise à jour du 25 décembre 2026). Un TeamCity exposé sur Internet passe donc en tête de liste, avec Acronis.
- **Correctif** : versions **2026.1.7, 2026.2.3 ou 2026.3**. JetBrains propose aussi un module de sécurité pour les serveurs qu'on ne peut pas redémarrer tout de suite.
- **Que faire ?** Mettre à jour ; ne pas exposer TeamCity ni ses points d'accès pour les agents sur Internet ; sur un serveur qui l'était, vérifier les enregistrements d'agents et changer jetons, clés et certificats de signature. Un serveur de build compromis peut injecter du code dans tout ce qu'il produit.

## À retenir

- Acronis pour cPanel/Plesk : exploitée ; mettre à jour et chercher des traces.
- Django : passer en 6.1.4, 6.0.11 ou 5.2.20 ; urgent si vous utilisez `RasterField`.
- Linux : noyau corrigé et redémarrage, surtout pour les pare-feu qui filtrent de l'IPv6.
- TeamCity : exploitée aussi ; mettre à jour, ne pas l'exposer et chercher des traces.

## Sources

- [Django, 2 décembre 2026 : versions de sécurité 6.1.4, 6.0.11 et 5.2.20 (en anglais)](https://www.djangoproject.com/weblog/2026/dec/02/security-releases/)
- [Red Hat : CVE-2026-139281 (en anglais)](https://access.redhat.com/security/cve/cve-2026-139281)
- [Red Hat, 3 décembre 2026 : RHSA-2026:107921 (en anglais)](https://access.redhat.com/errata/RHSA-2026:107921)
- [CISA : catalogue des failles exploitées (KEV) (en anglais)](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
- [Cyberattaque.org, 5 décembre 2026 : Acronis alerte sur une faille exploitée](https://www.cyberattaque.org/acronis-faille-cve-2026-87887/)
- [L'Informatique, 4 décembre 2026 : une faille Linux de 21 ans contourne les pare-feu via IPv6](https://www.linformatique.org/faille-noyau-linux-ipv6-pare-feu-cve-2026-139281/)
- [BleepingComputer, 4 décembre 2026 : la faille TeamCity exploitée (en anglais)](https://bleepingcomputer.com/news/security/critical-jetbrains-teamcity-flaw-exploited-to-hijack-build-agents)
- [L'Informatique, 4 décembre 2026 : faille critique dans JetBrains TeamCity](https://www.linformatique.org/faille-jetbrains-teamcity-cve-2026-136858/)
