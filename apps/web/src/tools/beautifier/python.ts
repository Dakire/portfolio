// Ruff compilé en WebAssembly (1 Mo compressé), servi par le site.
import init, { format as ruff, type Config } from '@wasm-fmt/ruff_fmt/web';

let ready: Promise<unknown> | undefined;
/** Télécharge et prépare le moteur ; un échec (réseau) n'est pas gardé en mémoire. */
export const start = (): Promise<unknown> =>
  (ready ??= init().catch((e: unknown) => {
    ready = undefined;
    throw e;
  }));
/** Appel tardif : le module ne remplace `format` par la vraie fonction qu'une fois le moteur prêt. */
export const format = (code: string, path: string, config: Config): string =>
  ruff(code, path, config);
