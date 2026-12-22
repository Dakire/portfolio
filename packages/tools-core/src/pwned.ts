// Recherche d'un mot de passe dans les fuites connues : API « Pwned Passwords » de Have I Been Pwned, en k-anonymat.
// Seuls les 5 premiers caractères de l'empreinte SHA-1 partent ; le service renvoie toutes les fins d'empreinte qui
// correspondent (au moins 800, complétées par de fausses) et la comparaison se fait ici.

export const PWNED_ORIGIN = 'https://api.pwnedpasswords.com';

export async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/** Nombre d'apparitions de la fin d'empreinte dans la réponse (« SUFFIXE:NOMBRE » par ligne) ; 0 si absente ou factice. */
export function countInRange(body: string, suffix: string): number {
  for (const line of body.split(/\r?\n/)) {
    const [end, count] = line.trim().split(':');
    if (end?.toUpperCase() === suffix) return Number(count) || 0;
  }
  return 0;
}

/** Nombre de fois où le mot de passe apparaît dans les fuites connues. Lève une erreur si le service ne répond pas. */
export async function pwnedCount(
  password: string,
  { signal, fetcher = fetch }: { signal?: AbortSignal; fetcher?: typeof fetch } = {},
): Promise<number> {
  const hash = await sha1Hex(password);
  const response = await fetcher(`${PWNED_ORIGIN}/range/${hash.slice(0, 5)}`, {
    // Réponse complétée à une taille quelconque : elle ne trahit pas le préfixe demandé à qui observe le réseau
    headers: { 'Add-Padding': 'true' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    ...(signal ? { signal } : {}),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.text();
  // Une page d'erreur ou un portail captif ne doit jamais se lire « absent des fuites »
  if (!/^[0-9A-F]{35}:\d+\s*$/im.test(body)) throw new Error('réponse inattendue');
  return countInRange(body, hash.slice(5));
}
