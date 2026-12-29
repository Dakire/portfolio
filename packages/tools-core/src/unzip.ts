// Lecture d'archives ZIP et GZIP, sans dépendance : la décompression est celle du navigateur (DecompressionStream).
// Une archive vient souvent d'un inconnu : la taille décompressée est mesurée pendant la lecture, jamais crue sur parole.
import { crc32 } from './zip.js';

export type ArchiveErrorCode = 'corrupt' | 'encrypted' | 'unsupported' | 'tooBig';

export class ArchiveError extends Error {
  readonly code: ArchiveErrorCode;

  constructor(code: ArchiveErrorCode) {
    super(code);
    this.code = code;
  }
}

/** Octets décompressés encore permis, partagés par toutes les archives d'une même lecture. */
export interface Budget {
  bytes: number;
}

const spend = (budget: Budget, bytes: number): void => {
  if (bytes > budget.bytes) throw new ArchiveError('tooBig');
  budget.bytes -= bytes;
};

async function inflate(
  data: Uint8Array,
  format: 'deflate-raw' | 'gzip',
  budget: Budget,
): Promise<Uint8Array> {
  const reader = new Blob([data as Uint8Array<ArrayBuffer>])
    .stream()
    .pipeThrough(new DecompressionStream(format))
    .getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      spend(budget, value.length);
      size += value.length;
      chunks.push(value);
    }
  } catch (e) {
    await reader.cancel().catch(() => {});
    throw e instanceof ArchiveError ? e : new ArchiveError('corrupt');
  }
  const out = new Uint8Array(size);
  let position = 0;
  for (const chunk of chunks) {
    out.set(chunk, position);
    position += chunk.length;
  }
  return out;
}

export const isZip = (b: Uint8Array): boolean =>
  b[0] === 0x50 && b[1] === 0x4b && ((b[2] === 3 && b[3] === 4) || (b[2] === 5 && b[3] === 6));
export const isGzip = (b: Uint8Array): boolean => b[0] === 0x1f && b[1] === 0x8b;

export const gunzip = (data: Uint8Array, budget: Budget): Promise<Uint8Array> =>
  inflate(data, 'gzip', budget);

export interface ZipEntry {
  name: string;
  read: (budget: Budget) => Promise<Uint8Array>;
}

/** Fichiers d'une archive ZIP (dossiers exclus), d'après son répertoire central. Rien n'est décompressé avant `read`. */
export function zipEntries(bytes: Uint8Array): ZipEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Fin du répertoire central : en fin de fichier, avant un commentaire de 65 535 octets au plus
  let end = bytes.length - 22;
  const lowest = Math.max(0, end - 0xffff);
  while (end >= lowest && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < lowest) throw new ArchiveError('corrupt');
  const count = view.getUint16(end + 10, true);
  let offset = view.getUint32(end + 16, true);
  if (count === 0xffff || offset === 0xffffffff) throw new ArchiveError('unsupported'); // ZIP64

  const entries: ZipEntry[] = [];
  try {
    for (let i = 0; i < count; i += 1) {
      if (view.getUint32(offset, true) !== 0x02014b50) throw new ArchiveError('corrupt');
      const flags = view.getUint16(offset + 8, true);
      const method = view.getUint16(offset + 10, true);
      const crc = view.getUint32(offset + 16, true);
      const packed = view.getUint32(offset + 20, true);
      const nameLength = view.getUint16(offset + 28, true);
      const local = view.getUint32(offset + 42, true);
      const rawName = bytes.subarray(offset + 46, offset + 46 + nameLength);
      const name = new TextDecoder(flags & 0x0800 ? 'utf-8' : 'windows-1252').decode(rawName);
      offset +=
        46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
      if (name.endsWith('/')) continue;
      entries.push({
        name,
        read: async (budget) => {
          if (flags & 1) throw new ArchiveError('encrypted');
          if (method !== 0 && method !== 8) throw new ArchiveError('unsupported');
          if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50)
            throw new ArchiveError('corrupt');
          const start =
            local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
          if (start + packed > bytes.length) throw new ArchiveError('corrupt');
          const data = bytes.subarray(start, start + packed);
          if (method === 0) spend(budget, data.length);
          const out = method === 0 ? data : await inflate(data, 'deflate-raw', budget);
          if (crc32(out) !== crc) throw new ArchiveError('corrupt');
          return out;
        },
      });
    }
  } catch (e) {
    throw e instanceof ArchiveError ? e : new ArchiveError('corrupt'); // lecture hors du fichier
  }
  return entries;
}
