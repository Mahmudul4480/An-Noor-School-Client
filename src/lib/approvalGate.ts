import { isOwnerLevel, readStoredRole } from './roles';

let depth = 0;

/** Principal approval replays the original write. Those writes must not queue again. */
export async function bypassApproval<T>(fn: () => Promise<T>): Promise<T> {
  depth += 1;
  try {
    return await fn();
  } finally {
    depth -= 1;
  }
}

/**
 * Accounts (and anyone who is not Principal / Managing Partner) queues
 * asset and stock changes. Demo mode stays immediate so local practice still works.
 */
export function queuesForApproval(): boolean {
  if (depth > 0 || import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true') return false;
  return !isOwnerLevel(readStoredRole());
}
