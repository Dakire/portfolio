// Livraison par différence : compare la livraison à la liste (chemin -> empreinte SHA-256) de ce qui est déjà en ligne. Les fichiers
// nouveaux ou modifiés sont copiés dans <changements>/<étape>/, que deploy.sh envoie étape par étape ; les commandes lftp qui retirent
// les autres vont dans <changements>/retraits.lftp. Le serveur n'est donc pas parcouru (ouvrir des centaines de dossiers en SFTP prenait
// cinq minutes, même sans rien à envoyer).
//
// La liste vit sur le serveur, hors de la racine web (app/livraison-<cible>.json). Absente ou illisible : « complet » est affiché, et
// deploy.sh compare alors tout le serveur (mirror).
//
// Usage : node scripts/deploy/changes.mjs <dossier-livraison> <ancienne-liste> <nouvelle-liste> <changements> [préfixe de app/]
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, posix, relative } from 'node:path';

/** Seuls dossiers livrés : une liste abîmée ou modifiée ne peut rien faire retirer ailleurs (private/ surtout). */
const allowed = (path) =>
  /^(www|app\/(api|portal))\//.test(path) && !path.split('/').some((p) => p === '..' || p === '');

/** Étape d'envoi (0 à 3) : un visiteur ne doit jamais voir une page qui cite un fichier pas encore arrivé ; .htaccess (CSP) en dernier. */
export const step = (path) => {
  if (path.startsWith('app/')) return 0;
  if (path.endsWith('/.htaccess')) return 3;
  return /\.(html|xml|txt|json|php)$/.test(path) ? 2 : 1;
};

const parents = (path) => {
  const out = [];
  for (let dir = posix.dirname(path); dir !== '.'; dir = posix.dirname(dir)) out.push(dir);
  return out;
};
const quote = (text) => `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

async function listRelease(release) {
  const files = {};
  const entries = await readdir(release, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const key = relative(release, path).replaceAll('\\', '/');
    if (allowed(key))
      files[key] = createHash('sha256')
        .update(await readFile(path))
        .digest('hex');
  }
  return files;
}

async function readList(file) {
  try {
    const { files } = JSON.parse(await readFile(file, 'utf-8'));
    // Premier format de la liste : [empreinte, date]
    const known = Object.entries(files).map(([path, value]) => [path, [value].flat()[0]]);
    return known.length > 0 && known.every(([path]) => allowed(path))
      ? Object.fromEntries(known)
      : null;
  } catch {
    return null;
  }
}

/** @returns {{ sent: string[], removed: string[], commands: string[] }} */
export function plan(before, after, appPrefix = '') {
  const remote = (path) => quote(path.startsWith('app/') ? appPrefix + path : path);
  const sent = Object.keys(after).filter((path) => before[path] !== after[path]);
  const removed = Object.keys(before).filter((path) => !(path in after));
  const dirsAfter = new Set(Object.keys(after).flatMap(parents));

  const commands = removed.length ? [`rm -f ${removed.map(remote).join(' ')}`] : [];
  // Un dossier vide répondrait 403 au lieu de 404 ou de sa redirection : les plus profonds d'abord
  const goneDirs = [...new Set(removed.flatMap(parents))]
    .filter((dir) => !dirsAfter.has(dir))
    .sort((a, b) => b.split('/').length - a.split('/').length);
  for (const dir of goneDirs) commands.push(`rmdir -f ${remote(dir)}`);
  return { sent, removed, commands };
}

export async function changes(release, oldList, newList, out, appPrefix = '') {
  const after = await listRelease(release);
  await writeFile(newList, JSON.stringify({ files: after }));
  const before = await readList(oldList);
  if (!before) return null;
  const result = plan(before, after, appPrefix);
  await mkdir(out, { recursive: true });
  for (const path of result.sent) {
    const copy = join(out, String(step(path)), path);
    await mkdir(join(copy, '..'), { recursive: true });
    await copyFile(join(release, path), copy);
  }
  await writeFile(
    join(out, 'retraits.lftp'),
    result.commands
      .map(
        (line) => `${line}
`,
      )
      .join(''),
  );
  return { ...result, total: Object.keys(after).length };
}

if (process.argv[1]?.endsWith('changes.mjs')) {
  const result = await changes(...process.argv.slice(2, 7));
  if (!result) console.log('complet');
  else {
    console.error(
      `${result.sent.length} fichier(s) à envoyer sur ${result.total}, ${result.removed.length} à retirer.`,
    );
    for (const path of result.sent.slice(0, 200)) console.error(`  + ${path}`);
    for (const path of result.removed.slice(0, 200)) console.error(`  - ${path}`);
  }
}
