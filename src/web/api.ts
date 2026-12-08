import type { DeviceHistoryRecord, FaultId, HealthInfo, LineSnapshot } from '../sim/types';

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return (await res.json()) as T;
}

export const fetchState = () => getJson<LineSnapshot>('/api/state');

export const fetchHealth = () => getJson<HealthInfo>('/api/health');

export async function fetchDeviceHistory(serial: string): Promise<DeviceHistoryRecord | null> {
  const res = await fetch(`/api/units/${encodeURIComponent(serial)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`device history: ${res.status}`);
  return (await res.json()) as DeviceHistoryRecord;
}

export async function setFault(fault: FaultId, active: boolean): Promise<void> {
  const res = await fetch(`/api/faults/${fault}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ active }),
  });
  if (!res.ok) throw new Error(`fault: ${res.status}`);
}

export async function resetLine(): Promise<void> {
  const res = await fetch('/api/reset', { method: 'POST' });
  if (!res.ok) throw new Error(`reset: ${res.status}`);
}
