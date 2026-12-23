---
title: 'Internet, mail, Wi-Fi : le premier diagnostic, sans être technicien'
seoTitle: 'Internet, mail, Wi-Fi : le premier diagnostic'
description: 'Un site ne s’ouvre pas, un mail n’arrive pas, le Wi-Fi rame : les vérifications simples à faire dans l’ordre, et ce qu’il faut noter avant d’appeler.'
summary: 'La plupart des pannes se situent en trois questions : est-ce mon appareil, mon réseau, ou le service d’en face ? Ce guide ne demande aucune connaissance technique. Il vous aide à réparer ce qui peut l’être, et à bien décrire le reste.'
date: 2026-12-23
category: poste-de-travail
tags: ['Dépannage', 'Wi-Fi', 'E-mail', 'Internet', 'Débutant']
---

Quelque chose ne marche pas, et vous ne savez pas par où commencer. Pas besoin de comprendre le réseau : il suffit de poser les questions dans le bon ordre, et de ne changer **qu'une chose à la fois**.

## En bref

1. **Un autre appareil** a-t-il le même problème ? Si non, c'est votre appareil.
2. **Un autre réseau** (partage de connexion du téléphone) règle-t-il le problème ? Si oui, c'est votre box ou votre Wi-Fi.
3. **D'autres sites** fonctionnent-ils ? Si oui, c'est le service d'en face.

Et avant tout : **redémarrez** l'appareil concerné. Ce n'est pas une plaisanterie de technicien, cela règle beaucoup de blocages passagers.

## Un site ne s'ouvre pas

1. Ouvrez un autre site. S'il fonctionne, votre connexion va bien.
2. Relisez l'adresse, lettre par lettre.
3. Essayez en navigation privée (Ctrl + Maj + N dans Chrome et Edge). Si le site s'ouvre, videz le cache du navigateur ou désactivez vos extensions.
4. Essayez avec votre téléphone, Wi-Fi coupé. S'il ne s'ouvre pas non plus, le site est sans doute en panne : il n'y a qu'à attendre.

Le message affiché est un bon indice :

| Message                              | Ce que cela veut dire                   | Que faire                                                    |
| ------------------------------------ | --------------------------------------- | ------------------------------------------------------------ |
| « Adresse introuvable »              | le nom du site n'est pas reconnu        | vérifier l'adresse, puis redémarrer la box                   |
| « Votre connexion n'est pas privée » | le certificat de sécurité pose problème | vérifier la date de l'ordinateur ; **ne pas forcer l'accès** |
| « 404 »                              | le site marche, mais pas cette page     | revenir à l'accueil du site                                  |
| « 500 », « 502 », « 503 »            | le site est en panne                    | réessayer plus tard                                          |

C'est votre propre site qui est introuvable ? L'[outil DNS](/outils/dns/) montre si son nom répond, et le [test de propagation](/outils/propagation-dns/) si un changement récent est visible partout.

## Un mail n'arrive pas

### Vous l'attendez

1. Regardez dans les **indésirables**, la corbeille et les autres onglets (Promotions, Autres).
2. Cherchez le nom de l'expéditeur dans toute la boîte : une règle a pu ranger le message ailleurs.
3. Vérifiez que votre boîte **n'est pas pleine**.
4. Demandez à l'expéditeur s'il a reçu un message d'erreur, et l'adresse exacte qu'il a utilisée.

### Vous l'avez envoyé

Un message d'erreur en retour contient presque toujours l'explication. « Utilisateur inconnu » : l'adresse est fausse. « Boîte pleine » : il faut joindre la personne autrement. « Bloqué » ou « spam » : c'est la configuration de votre domaine qui est en cause, transmettez le message complet à la personne qui s'en occupe. Elle pourra suivre [cette méthode](/blog/delivrabilite-diagnostiquer-mails-spam-rejetes/).

### Il vous paraît suspect

Ne cliquez pas, n'ouvrez pas la pièce jointe et ne répondez pas. Contactez l'expéditeur supposé par un autre moyen, avec un numéro que vous connaissez déjà. Les [en-têtes du message](/outils/en-tetes-email/) aident un technicien à en retrouver l'origine.

## Le Wi-Fi est lent ou coupe

1. **Rapprochez-vous de la box**, dans la même pièce. Si tout va mieux, c'est une question de portée : murs, étages, box enfermée dans un meuble.
2. **Branchez un câble réseau** si vous le pouvez. Rapide en câble et lent en Wi-Fi : le Wi-Fi est en cause. Lent dans les deux cas : c'est la connexion.
3. **Redémarrez la box** : débranchez-la, attendez trente secondes, rebranchez, puis patientez quelques minutes.
4. **Choisissez le réseau 5 GHz** s'il apparaît séparément : plus rapide de près, il porte moins loin que le 2,4 GHz.
5. Demandez-vous ce qui tourne : une sauvegarde en ligne ou une mise à jour occupe parfois toute la connexion.

Connecté au Wi-Fi mais sans internet, sur tous les appareils ? La panne est probablement chez l'opérateur. Consultez sa page d'incidents avec la connexion de votre téléphone.

## Ce qu'il faut noter avant d'appeler

Une bonne description fait gagner plus de temps que n'importe quelle manipulation :

- **Quoi** : l'action exacte, et ce qui s'est passé à la place.
- **Le message d'erreur**, en photo ou en capture d'écran, en entier.
- **Depuis quand**, et ce qui a changé juste avant (mise à jour, nouvel appareil, déménagement de la box).
- **Qui** : vous seul, ou d'autres personnes aussi.
- **Ce que vous avez déjà essayé.**

« Internet ne marche pas » demande dix questions. « Depuis ce matin, le site de la banque affiche "connexion non privée" sur mon PC, mais il s'ouvre sur mon téléphone » donne presque la réponse.

## Ce qu'il ne faut pas faire

- **Appeler un numéro affiché dans une fenêtre d'alerte.** Ni Microsoft ni votre antivirus n'affichent un numéro à appeler d'urgence : c'est une arnaque.
- **Donner un mot de passe** ou un code reçu par SMS à quelqu'un qui vous appelle, même s'il se dit du support.
- **Réinitialiser la box avec le petit bouton** en croyant la redémarrer : vous perdriez ses réglages.
- **Désactiver l'antivirus** pour voir, puis l'oublier.

Vous pensez avoir été piraté ? [cybermalveillance.gouv.fr](https://www.cybermalveillance.gouv.fr/), le service public d'assistance, vous guide pas à pas.

## Sources

- [Microsoft : résoudre les problèmes de Wi-Fi dans Windows](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/fix-wi-fi-connection-issues-in-windows)
- [Cybermalveillance.gouv.fr](https://www.cybermalveillance.gouv.fr/)
