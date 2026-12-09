import { AsyncLocalStorage } from 'node:async_hooks';
import { guestbookReadOnly } from './read-only';

type Task = () => Promise<unknown>;
const tasks = new AsyncLocalStorage<Task[]>();
/** Adapter for Next's request-scoped after(). It never starts a polling worker. */
export function after(task: Task): void {
  if (guestbookReadOnly()) return;
  const pending = tasks.getStore();
  if (!pending) throw Error('Guestbook background task requires a request scope.');
  pending.push(task);
}
export async function withBackgroundTasks(
  handler: () => Promise<Response>,
  waitUntil: (task: Promise<unknown>) => void,
): Promise<Response> {
  const pending: Task[] = [];
  const response = await tasks.run(pending, handler);
  if (pending.length)
    waitUntil(Promise.allSettled(pending.map((task) => Promise.resolve().then(task))));
  return response;
}
