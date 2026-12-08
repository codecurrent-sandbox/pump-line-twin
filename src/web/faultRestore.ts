import type { FaultId } from '../sim/types';

/** Faults the presenter had on when the twin restarted, to switch on again in the new twin. */
export interface FaultRestore {
  instance: string;
  faults: FaultId[];
  attempts: number;
  lastTry: number;
}

interface TwinFaults {
  instance: string;
  faults: Record<FaultId, boolean>;
}

const RETRY_MS = 1_000;

/**
 * A deployment or restart starts the twin with all faults off. This switches the presenter's
 * faults on again in the new twin, at most once a second, until the twin reports them on.
 */
export function planFaultRestore(
  pending: FaultRestore | null,
  before: TwinFaults | null,
  current: TwinFaults,
  now: number,
): { pending: FaultRestore | null; apply: FaultId[] } {
  let next = pending;
  if (before && before.instance !== current.instance) {
    // Keep what still had to be restored when the twin restarts again.
    const wanted = new Set<FaultId>(pending?.faults);
    for (const [fault, on] of Object.entries(before.faults) as [FaultId, boolean][]) if (on) wanted.add(fault);
    next = wanted.size > 0 ? { instance: current.instance, faults: [...wanted], attempts: 0, lastTry: -Infinity } : null;
  }
  const missing = next ? next.faults.filter((fault) => !current.faults[fault]) : [];
  if (!next || missing.length === 0) return { pending: null, apply: [] };
  if (now - next.lastTry < RETRY_MS) return { pending: next, apply: [] };
  return { pending: { ...next, faults: missing, attempts: next.attempts + 1, lastTry: now }, apply: missing };
}

/** The presenter switched a fault themselves, so it is no longer restored. */
export function dropFault(pending: FaultRestore | null, fault: FaultId): FaultRestore | null {
  const faults = pending?.faults.filter((f) => f !== fault) ?? [];
  return pending && faults.length > 0 ? { ...pending, faults } : null;
}
