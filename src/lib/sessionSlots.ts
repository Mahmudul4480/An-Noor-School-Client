import { DIRECTOR_SESSION_LIMIT, DIRECTOR_SESSION_STALE_MS } from './roles';

export interface SessionDevice {
  heartbeatMs: number;
  email?: string;
}

export function pruneDevices(
  devices: Record<string, SessionDevice>,
  now: number,
  staleMs = DIRECTOR_SESSION_STALE_MS,
): Record<string, SessionDevice> {
  return Object.fromEntries(
    Object.entries(devices).filter(([, device]) => now - Number(device?.heartbeatMs || 0) <= staleMs),
  );
}

export function canClaimDevice(
  devices: Record<string, SessionDevice>,
  id: string,
  limit = DIRECTOR_SESSION_LIMIT,
): boolean {
  if (devices[id]) return true;
  return Object.keys(devices).length < limit;
}
