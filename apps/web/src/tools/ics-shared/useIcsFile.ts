import { useCallback, useState } from 'preact/hooks';
import { MAX_BYTES, readIcs, type IcsRead } from './readIcs';

interface State extends IcsRead {
  file: File | null;
  loading: boolean;
}

const EMPTY: State = { file: null, parsed: null, error: null, loading: false, encoding: false };

/** Lecture d'un fichier .ics choisi par l'utilisateur, entièrement dans le navigateur. */
export function useIcsFile() {
  const [state, setState] = useState<State>(EMPTY);

  const load = useCallback(async (file: File) => {
    if (file.size > MAX_BYTES) {
      setState({ ...EMPTY, error: 'tooBig' });
      return;
    }
    setState({ ...EMPTY, file, loading: true });
    await new Promise((resolve) => setTimeout(resolve)); // laisse le navigateur afficher « chargement » avant l'analyse
    const read = await readIcs(file);
    setState({ ...read, file: read.error ? null : file, loading: false });
  }, []);

  return { ...state, load };
}
