import type { Kpis } from './types';

export interface KpiInput {
  now: number;
  /** Time since the last reset. */
  elapsedMs: number;
  /** Time in which at least one station was down. */
  lineDownMs: number;
  /** Time since the first unit finished, so the line fill-up doesn't count against performance. */
  sinceFirstFinishMs: number | null;
  /** Down time since the first unit finished. */
  downSinceFirstFinishMs: number;
  /** Units finished since the first one. */
  finishedSinceFirst: number;
  /** Ideal cycle time of the bottleneck station. */
  idealCycleMs: number;
  shipped: number;
  quarantined: number;
  outOfSpecShipped: number;
  wip: number;
  /** Finish times of shipped units. */
  shippedTimes: readonly number[];
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** OEE = availability × performance × quality. */
export function computeKpis(input: KpiInput): Kpis {
  const finished = input.shipped + input.quarantined;
  const quality = finished > 0 ? input.shipped / finished : null;
  const availability = input.elapsedMs > 0 ? clamp01((input.elapsedMs - input.lineDownMs) / input.elapsedMs) : 1;

  let performance: number | null = null;
  if (input.sinceFirstFinishMs !== null && input.sinceFirstFinishMs >= 10_000) {
    const runMs = input.sinceFirstFinishMs - input.downSinceFirstFinishMs;
    performance = runMs > 0 ? clamp01((input.finishedSinceFirst * input.idealCycleMs) / runMs) : 0;
  }

  const oee = quality !== null && performance !== null ? availability * performance * quality : null;

  const windowMs = Math.min(60_000, input.elapsedMs);
  const recentShipped = input.shippedTimes.filter((t) => t > input.now - 60_000).length;
  const throughputPerHour = windowMs >= 10_000 ? Math.round((recentShipped * 3_600_000) / windowMs) : 0;

  return {
    throughputPerHour,
    firstPassYield: quality,
    oee,
    availability,
    performance,
    quality,
    shipped: input.shipped,
    quarantined: input.quarantined,
    outOfSpecShipped: input.outOfSpecShipped,
    wip: input.wip,
  };
}
