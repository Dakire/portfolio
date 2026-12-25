// Dates des fichiers à livrer : un fichier dont le contenu n'a pas changé depuis la dernière livraison reprend la date qu'il a sur le
// serveur. Sans cela, le build et composer redatent tout, et lftp (qui compare taille et date) renvoie des milliers de fichiers identiques.
//
// La liste (chemin -> empreinte et date) de la dernière livraison réussie vit sur le serveur, hors de la racine web
// (app/livraison-<cible>.json). Absente ou illisible : tout est renvoyé, comme avant.
//
// Usage : node scripts/deploy/dates.mjs <dossier-livraison> <ancienne-liste> <nouvelle-liste>
// Affiche « vendor-inchange » si aucun fichier de vendor/ n'a été ajouté, modifié ou retiré (deploy.sh ne le parcourt alors pas).
import { createHash } from 'node:crypto';
import { readFile, readdir, utimes, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const isVendor = (path) => /^app\/[^/]+\/vendor\//.test(path);

export async function dateFiles(release, oldList, newList, now = Math.floor(Date.now() / 1000)) {
  const previous = await readFile(oldList, 'utf-8')
    .then((text) => JSON.parse(text))
    .catch(() => null);
  const known = new Map(Object.entries(previous?.files ?? {}));
  const files = {};
  let changed = 0;
  let vendorChanged = known.size === 0;

  const entries = await readdir(release, { recursive: true, withFileTypes: true });
  const paths = entries
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
  for (const path of paths) {
    const key = relative(release, path).replaceAll('\\', '/');
    const sha = createHash('sha256')
      .update(await readFile(path))
      .digest('hex');
    const before = known.get(key);
    const same = before?.[0] === sha && Number.isInteger(before[1]);
    const time = same ? before[1] : now;
    if (!same) {
      changed += 1;
      if (isVendor(key)) vendorChanged = true;
    }
    known.delete(key);
    files[key] = [sha, time];
    await utimes(path, time, time);
  }
  if ([...known.keys()].some(isVendor)) vendorChanged = true;
  await writeFile(newList, JSON.stringify({ files }));
  return { total: paths.length, changed, removed: known.size, vendorChanged };
}

if (process.argv[1]?.endsWith('dates.mjs')) {
  const result = await dateFiles(...process.argv.slice(2, 5));
  console.error(
    `${result.changed} fichier(s) nouveau(x) ou modifié(s) sur ${result.total}, ${result.removed} à retirer.`,
  );
  if (!result.vendorChanged) console.log('vendor-inchange');
}
