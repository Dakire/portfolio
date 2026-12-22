// Côté worker : répond à chaque demande numérotée de `useWorkerJob`.
export interface WorkerCall<Req> {
  id: number;
  body: Req;
}
export type WorkerReply<Res> = { id: number; ok: true; body: Res } | { id: number; ok: false };

export function serveWorker<Req, Res>(handler: (request: Req) => Res | Promise<Res>): void {
  const scope = self as unknown as {
    onmessage: ((event: MessageEvent<WorkerCall<Req>>) => void) | null;
    postMessage: (message: WorkerReply<Res>) => void;
  };
  scope.onmessage = async ({ data: { id, body } }) => {
    try {
      scope.postMessage({ id, ok: true, body: await handler(body) });
    } catch {
      scope.postMessage({ id, ok: false });
    }
  };
}
