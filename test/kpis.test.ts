import { describe, expect, it } from 'vitest';
import { computeKpis, type KpiInput } from '../src/sim/kpis';

const base: KpiInput = {
  now: 600_000,
  elapsedMs: 600_000,
  lineDownMs: 0,
  sinceFirstFinishMs: 340_000,
  downSinceFirstFinishMs: 0,
  finishedSinceFirst: 100,
  idealCycleMs: 3_400,
  shipped: 95,
  quarantined: 5,
  outOfSpecShipped: 0,
  wip: 12,
  shippedTimes: [],
};

describe('REQ-UI-002 Line KPIs: throughput, first-pass yield, OEE', () => {
  it('calculates first-pass yield as shipped units divided by finished units', () => {
    expect(computeKpis(base).firstPassYield).toBeCloseTo(0.95);
  });

  it('calculates OEE as availability × performance × quality', () => {
    const kpis = computeKpis({ ...base, lineDownMs: 60_000, downSinceFirstFinishMs: 0 });
    expect(kpis.availability).toBeCloseTo(0.9);
    expect(kpis.performance).toBeCloseTo(1);
    expect(kpis.oee).toBeCloseTo(0.9 * 1 * 0.95);
  });

  it('reports throughput from the units shipped in the last minute', () => {
    const shippedTimes = [545_000, 560_000, 590_000, 595_000, 599_000, 500_000];
    expect(computeKpis({ ...base, shippedTimes }).throughputPerHour).toBe(300);
  });

  it('shows no yield or OEE before the first unit has finished', () => {
    const kpis = computeKpis({ ...base, shipped: 0, quarantined: 0, sinceFirstFinishMs: null, finishedSinceFirst: 0 });
    expect(kpis.firstPassYield).toBeNull();
    expect(kpis.oee).toBeNull();
  });
});
