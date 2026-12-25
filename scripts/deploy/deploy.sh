#!/usr/bin/env bash
# Transfert FTP/FTPS de la livraison (dossier release/, voir assemble.mjs) vers l'hébergement OVH.
#
#   scripts/deploy/deploy.sh <production|portal> [dossier-livraison]
#
# Variables : FTP_HOST, FTP_USER, FTP_PASSWORD (obligatoires, jamais affichées)
#             FTP_PROTOCOL=ftp|sftp    (défaut ftp ; sftp : FTP_PORT=22, clé de l'hôte déjà dans ~/.ssh/known_hosts)
#             FTP_TLS=true|false        (défaut true : FTPS explicite, certificat vérifié)
#             FTP_VERIFY_CERT=true|false (défaut true)
#             FTP_APP_PREFIX=www/       (repli : app/ et private/ placés dans www/ ; vide par défaut)
#             DRY_RUN=true|false        (défaut true : rien n'est écrit sur le serveur, lftp ne fait que simuler)
#
# Ordre (un visiteur ne doit jamais voir une page qui référence un fichier pas encore transféré) :
#   1. le code de l'API (app/…) ; 2. les ressources versionnées (_astro/, js/, images, PDF…) ; 3. les pages ;
#   4. le .htaccess en dernier (il active la nouvelle CSP) ; 5. suppression des fichiers qui n'existent plus.
# Vitesse : la liste de ce qui est en ligne (app/livraison-<cible>.json, voir changes.mjs) évite de parcourir le serveur : seuls les
#   fichiers changés partent. Elle est retirée au début et reposée à la fin ; absente (première fois, livraison interrompue), tout le
#   serveur est comparé, comme décrit ci-dessus. Coupure réseau : reprise, trois essais au plus.
# Jamais touchés : private/ (secrets, état), www/espace/ (portail), et en production l'ancien www/preprod/ (à supprimer à la main).
set -euo pipefail

target="${1:?cible manquante : production ou portal}"
release="${2:-release}"
dry_run="${DRY_RUN:-true}"

case "$target" in
  production)
    web_local="$release/www"
    web_remote="www"
    code_local="$release/app/api"
    code_remote="app/api"
    # En production, la suppression ne doit jamais atteindre le portail, ce que l'hébergeur crée (cgi-bin/), ni l'ancienne
    # préproduction (preprod/), retirée du dépôt : elle se supprime à la main par FTP, jamais par une livraison automatique.
    keep=(-x '^preprod/' -x '^espace/' -x '^cgi-bin/')
    ;;
  portal)
    # Espace client : code dans app/portal/, point d'entrée dans www/espace/. Les données (private/) ne sont jamais concernées.
    web_local="$release/www/espace"
    web_remote="www/espace"
    code_local="$release/app/portal"
    code_remote="app/portal"
    keep=()
    ;;
  *)
    echo "cible inconnue : $target (production ou portal)" >&2
    exit 2
    ;;
esac

for dir in "$web_local" "$code_local"; do
  [ -d "$dir" ] || { echo "dossier de livraison introuvable : $dir" >&2; exit 2; }
done
[ -f "$web_local/.htaccess" ] || { echo "$web_local/.htaccess manquant" >&2; exit 2; }
for var in FTP_HOST FTP_USER FTP_PASSWORD; do
  [ -n "${!var:-}" ] || { echo "variable $var absente" >&2; exit 2; }
done
if [ -e "$release/private" ] || [ -e "$release/www/private" ]; then
  echo "private/ ne doit jamais être livré" >&2
  exit 2
fi

# Disposition de repli : si app/ et private/ doivent vivre DANS www/, FTP_APP_PREFIX=www/ (voir docs/deploiement.md).
app_prefix="${FTP_APP_PREFIX:-}"
code_remote="${app_prefix}${code_remote}"
if [ -n "$app_prefix" ] && [ "$target" = "production" ]; then
  keep+=(-x "^app/" -x "^private/") # ils sont dans www/ : la suppression finale ne doit jamais les atteindre
fi

proto="${FTP_PROTOCOL:-sftp}" # ftp (FTPS) ou sftp
auto_confirm="${FTP_SFTP_AUTO_CONFIRM:-false}"
tls="${FTP_TLS:-true}"
verify="${FTP_VERIFY_CERT:-true}"
sim=()
[ "$dry_run" = "true" ] && sim=(--dry-run)
echo "Cible : $target · TLS : $tls · simulation : $dry_run"

# lftp lit le mot de passe dans cette variable quand -u ne le donne pas.
export LFTP_PASSWORD="$FTP_PASSWORD"

tmp="$(mktemp -d)" # droits 700 : les scripts lftp contiennent le mot de passe en SFTP
trap 'rm -rf "$tmp"' EXIT
script="$tmp/livraison.lftp"
list="livraison-$target.json"
list_remote="${app_prefix}app"

connect() {
  echo "set cmd:fail-exit yes"
  echo "set net:max-retries 3"
  echo "set net:timeout 30"
  echo "set mirror:parallel-transfer-count 4"
  echo "set mirror:set-permissions no"
  if [ "$proto" = "sftp" ]; then
    echo "set sftp:auto-confirm $auto_confirm" # faux : la clé de l'hôte doit déjà être dans ~/.ssh/known_hosts
    # lftp ne lit LFTP_PASSWORD qu'en FTP : en SFTP, le mot de passe va dans ce fichier temporaire (droits 600, supprimé en fin de script)
    pw="${FTP_PASSWORD//\\/\\\\}"
    pw="${pw//\"/\\\"}"
    echo "open -u \"$FTP_USER,$pw\" \"sftp://$FTP_HOST:${FTP_PORT:-22}\""
  else
    echo "set ftp:list-options -a" # voir les fichiers cachés (.htaccess, .well-known)
    echo "set ftp:ssl-allow $tls"
    echo "set ftp:ssl-force $tls"
    echo "set ftp:ssl-protect-data $tls"
    echo "set ssl:verify-certificate $verify"
    echo "open -u \"$FTP_USER\" \"$FTP_HOST\""
  fi
}

# Liste de la dernière livraison (absente la première fois, ou après une livraison interrompue)
{ connect; echo "get \"$list_remote/$list\" -o \"$tmp/ancienne.json\""; echo "bye"; } >"$tmp/liste.lftp"
lftp -f "$tmp/liste.lftp" 2>/dev/null || true
state="$(node "$(dirname "$0")/changes.mjs" "$release" "$tmp/ancienne.json" "$tmp/$list" "$tmp/changements" "$app_prefix")"
if [ "$state" = "complet" ]; then
  full=true
  echo "Liste de la livraison précédente absente ou refusée : tout le serveur est comparé (plusieurs minutes)."
else
  full=false
fi

full_transfer() {
  # 1. Code PHP (remplacé en entier : vendor/ doit correspondre au composer.lock livré)
  echo "mirror -R --delete ${sim[*]} \"$code_local\" \"$code_remote\""

  # 2. Ressources (tout sauf les pages et le .htaccess)
  echo "mirror -R ${sim[*]} --exclude-glob .htaccess --exclude-glob '*.html' --exclude-glob '*.xml' --exclude-glob '*.txt' --exclude-glob '*.json' --exclude-glob '*.php' ${keep[*]} \"$web_local\" \"$web_remote\""

  # 3. Pages, flux, plans de site et fichiers de données (le dossier complet : ce qui est déjà à jour n'est pas renvoyé ;
  #    exclusions seulement, sans règles d'inclusion, pour que le résultat ne dépende pas de leur ordre)
  echo "mirror -R ${sim[*]} --exclude-glob .htaccess ${keep[*]} \"$web_local\" \"$web_remote\""

  # 4. .htaccess en dernier
  if [ "$dry_run" = "true" ]; then
    echo "echo SIMULATION : put .htaccess"
  else
    echo "put -O \"$web_remote\" \"$web_local/.htaccess\""
  fi

  # 5. Nettoyage : supprime sur le serveur ce qui n'existe plus dans la livraison (n'envoie plus rien : tout est déjà à jour)
  echo "mirror -R --delete --only-missing ${sim[*]} ${keep[*]} \"$web_local\" \"$web_remote\""
}

{
  connect
  [ "$dry_run" = "true" ] || echo "rm -f \"$list_remote/$list\""
  if [ "$full" = "true" ]; then
    full_transfer
  elif [ "$dry_run" != "true" ]; then # en simulation, changes.mjs a déjà affiché ce qui partirait
    for step in 0 1 2 3; do
      if [ -d "$tmp/changements/$step/app" ]; then echo "mirror -R \"$tmp/changements/$step/app\" \"$list_remote\""; fi
      if [ -d "$tmp/changements/$step/www" ]; then echo "mirror -R \"$tmp/changements/$step/www\" \"www\""; fi
    done
    cat "$tmp/changements/retraits.lftp"
  fi
  [ "$dry_run" = "true" ] || echo "put -O \"$list_remote\" \"$tmp/$list\""
  echo "bye"
} >"$script"

# Une reprise n'envoie que ce qui manque : les fichiers déjà arrivés ont la bonne taille et la bonne date
for try in 1 2 3; do
  lftp -f "$script" && break
  [ "$try" -lt 3 ] || { echo "Transfert interrompu trois fois : livraison incomplète, à relancer." >&2; exit 1; }
  echo "Transfert interrompu, reprise dans 20 s (essai $((try + 1)) sur 3)."
  sleep "${DEPLOY_RETRY_DELAY:-20}"
done
echo "Terminé ($target, simulation : $dry_run)."
