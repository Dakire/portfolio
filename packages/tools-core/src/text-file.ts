// Fichier ouvert par le visiteur -> texte : encodage et fins de ligne reconnus. Partagé par les outils qui lisent des fichiers texte.

export type Eol = 'lf' | 'crlf' | 'cr' | 'mixed' | 'none';
export type Encoding = 'utf-8' | 'utf-8-bom' | 'utf-16le' | 'utf-16be' | 'windows-1252';

export function eolOf(text: string): Eol {
  const found = new Set(text.match(/\r\n|\r|\n/g));
  if (found.size === 0) return 'none';
  if (found.size > 1) return 'mixed';
  return found.has('\r\n') ? 'crlf' : found.has('\n') ? 'lf' : 'cr';
}

/** Octets -> texte, avec l'encodage reconnu ; null si le fichier n'est pas du texte. */
export function decodeText(bytes: Uint8Array): { text: string; encoding: Encoding } | null {
  const [x, y, z] = bytes;
  const decode = (label: string) => new TextDecoder(label).decode(bytes);
  if (x === 0xff && y === 0xfe) return { text: decode('utf-16le'), encoding: 'utf-16le' };
  if (x === 0xfe && y === 0xff) return { text: decode('utf-16be'), encoding: 'utf-16be' };
  if (bytes.includes(0)) return null; // un texte (hors UTF-16) ne contient pas d'octet nul : image, PDF, Office…
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const bom = x === 0xef && y === 0xbb && z === 0xbf;
    return { text, encoding: bom ? 'utf-8-bom' : 'utf-8' };
  } catch {
    return { text: decode('windows-1252'), encoding: 'windows-1252' };
  }
}
