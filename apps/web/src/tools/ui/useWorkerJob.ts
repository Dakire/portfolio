import { useEffect, useRef, useState } from 'preact/hooks';
import type { WorkerCall, WorkerReply } from './serveWorker';

interface Pending<Res> {
  resolve: (result: Res) => void;
  reject: () => void;
  guard: ReturnType<typeof setTimeout>;
}

/** Appels à un worker créé au premier besoin. Un appel trop long l'arrête ; le suivant en crée un autre. */
function createClient<Req, Res>(create: () => Worker, timeoutMs: number) {
  const pending = new Map<number, Pending<Res>>();
  let worker: Worker | null = null;
  let seq = 0;
  const stop = () => {
    worker?.terminate();
    worker = null;
    for (const { reject, guard } of pending.values()) {
      clearTimeout(guard);
      reject();
    }
    pending.clear();
  };
  const call = (body: Req): Promise<Res> =>
    new Promise((resolve, reject) => {
      if (!worker) {
        worker = create();
        worker.onerror = stop; // script introuvable (hors ligne) : inutile d'attendre le délai de garde
        worker.onmessage = ({ data }: MessageEvent<WorkerReply<Res>>) => {
          const waiting = pending.get(data.id);
          if (!waiting) return;
          pending.delete(data.id);
          clearTimeout(waiting.guard);
          if (data.ok) waiting.resolve(data.body);
          else waiting.reject();
        };
      }
      const id = ++seq;
      pending.set(id, { resolve, reject, guard: setTimeout(stop, timeoutMs) });
      worker.postMessage({ id, body } satisfies WorkerCall<Req>);
    });
  return { call, stop, busy: () => pending.size > 0 };
}

interface State<Req, Res> {
  /** Dernier calcul abouti, avec la demande à laquelle il répond (elle peut avoir changé depuis). `id` change à chaque calcul. */
  done: { id: number; job: Req; result: Res } | null;
  running: boolean;
  /** Calcul trop long ou worker indisponible. */
  failed: boolean;
}

interface Options<Req> {
  /** Attente après la frappe. Sans objet quand `sameText` dit que seul un réglage a changé : le calcul part aussitôt. */
  delayMs?: number;
  sameText?: (a: Req, b: Req) => boolean;
  timeoutMs?: number;
  /** Laisse finir un calcul dépassé au lieu de l'arrêter : utile quand son travail (analyse d'un fichier) resservira. */
  keepAlive?: boolean;
}

/**
 * Calcul lourd hors du fil principal : `job` (à mémoriser par l'appelant) est envoyé au worker, seule la réponse à la dernière
 * demande compte. `null` : rien à calculer.
 */
export function useWorkerJob<Req, Res>(
  create: () => Worker,
  job: Req | null,
  { delayMs = 200, sameText, timeoutMs = 15_000, keepAlive = false }: Options<Req> = {},
) {
  const [state, setState] = useState<State<Req, Res>>({
    done: null,
    running: false,
    failed: false,
  });
  const [client] = useState(() => createClient<Req, Res>(create, timeoutMs));
  const last = useRef<Req | null>(null);
  const count = useRef(0);

  useEffect(() => () => client.stop(), [client]);
  useEffect(() => {
    const previous = last.current;
    last.current = job;
    if (!job) {
      setState({ done: null, running: false, failed: false });
      return;
    }
    let live = true;
    setState((s) => ({ ...s, running: true, failed: false }));
    const timer = setTimeout(
      () => {
        client.call(job).then(
          (result) => {
            if (live)
              setState({
                done: { id: ++count.current, job, result },
                running: false,
                failed: false,
              });
          },
          () => {
            if (live) setState({ done: null, running: false, failed: true });
          },
        );
      },
      previous && sameText?.(previous, job) ? 0 : delayMs,
    );
    return () => {
      live = false;
      clearTimeout(timer);
      if (!keepAlive && client.busy()) client.stop();
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);

  return { ...state, call: client.call };
}
