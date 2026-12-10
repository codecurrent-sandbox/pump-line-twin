import { describe, expect, it } from 'vitest';
import { LineSimulation } from '../src/sim/line';
import { PRODUCT } from '../src/sim/product';
import { STATIONS } from '../src/sim/stations';
import type { FaultId, LineSnapshot } from '../src/sim/types';
import { dropFault, planFaultRestore } from '../src/web/faultRestore';

const START = Date.UTC(2026, 11, 10, 13, 0, 0);

function run(sim: LineSimulation, ms: number, onTick?: (s: LineSnapshot) => void): void {
  for (let t = 0; t < ms; t += 500) {
    sim.step(500);
    onTick?.(sim.snapshot());
  }
}

function finishedSerials(sim: LineSimulation): string[] {
  return sim.snapshot().recent.map((r) => r.serial);
}

describe('REQ-SIM-001 Simulate the six-station line in real time', () => {
  it('has the six stations in the specified order', () => {
    const sim = new LineSimulation({ seed: 1, startTime: START });
    expect(sim.snapshot().stations.map((s) => s.id)).toEqual([
      'pcb-test',
      'firmware',
      'assembly',
      'calibration',
      'eol-test',
      'packing',
    ]);
  });

  it('gives every unit a unique serial number in the format PX200-YYMM-NNNNN', () => {
    const sim = new LineSimulation({ seed: 1, startTime: START });
    const serials = new Set<string>();
    run(sim, 120_000, (s) => s.units.forEach((u) => serials.add(u.serial)));
    expect(serials.size).toBeGreaterThan(20);
    for (const serial of serials) expect(serial).toMatch(/^PX200-2612-\d{5}$/);
  });

  it('works on at most one unit per station at a time', () => {
    const sim = new LineSimulation({ seed: 2, startTime: START });
    run(sim, 180_000, (s) => {
      for (let stage = 0; stage < STATIONS.length; stage += 1) {
        const inStation = s.units.filter(
          (u) => u.stage === stage && (u.phase === 'processing' || u.phase === 'blocked'),
        );
        expect(inStation.length).toBeLessThanOrEqual(1);
      }
    });
  });

  it('starts a new unit about every 3.4 seconds', () => {
    const sim = new LineSimulation({ seed: 3, startTime: START });
    run(sim, 340_000);
    const { shipped, quarantined, wip } = sim.snapshot().kpis;
    expect(shipped + quarantined + wip).toBeGreaterThanOrEqual(95);
    expect(shipped + quarantined + wip).toBeLessThanOrEqual(105);
  });

  it('moves units through all six stations in order and ships them', () => {
    const sim = new LineSimulation({ seed: 4, startTime: START });
    run(sim, 120_000);
    const shipped = sim.snapshot().recent.filter((r) => r.disposition === 'shipped');
    expect(shipped.length).toBeGreaterThan(0);
    const record = sim.getDeviceHistory(shipped[0].serial)!;
    expect(record.records.map((r) => r.stationId)).toEqual(STATIONS.map((s) => s.id));
  });
});

describe('REQ-SIM-002 Switch line faults on and off for demonstrations', () => {
  it('stops the firmware station while it is down, queues units and resumes afterwards', () => {
    const sim = new LineSimulation({ seed: 5, startTime: START });
    run(sim, 30_000);
    sim.setFault('firmware-station-down', true);
    const before = sim.snapshot().kpis.shipped;
    run(sim, 60_000);
    const down = sim.snapshot();
    const firmware = down.stations.find((s) => s.id === 'firmware')!;
    expect(firmware.status).toBe('down');
    expect(firmware.queueLength).toBeGreaterThan(0);
    expect(down.kpis.availability).toBeLessThan(1);
    // Only units already past the firmware station can still ship.
    expect(down.kpis.shipped - before).toBeLessThanOrEqual(10);

    sim.setFault('firmware-station-down', false);
    run(sim, 60_000);
    expect(sim.snapshot().stations.find((s) => s.id === 'firmware')!.status).not.toBe('down');
    expect(sim.snapshot().kpis.shipped).toBeGreaterThan(down.kpis.shipped + 5);
  });

  it('starts no firmware work while the station is down, also when it was idle before', () => {
    const sim = new LineSimulation({ seed: 5, startTime: START });
    sim.setFault('firmware-station-down', true);
    run(sim, 60_000);
    const clearedAt = sim.time;
    sim.setFault('firmware-station-down', false);
    run(sim, 40_000);
    // The first units queued in front of the station while it was down.
    const firmwareStarts = Array.from({ length: 6 }, (_, i) => `PX200-2612-${String(i + 1).padStart(5, '0')}`)
      .map((serial) => sim.getDeviceHistory(serial))
      .flatMap((record) => record?.records.filter((rec) => rec.stationId === 'firmware') ?? [])
      .map((rec) => rec.startedAt);
    expect(firmwareStarts.length).toBeGreaterThan(0);
    for (const startedAt of firmwareStarts) expect(startedAt).toBeGreaterThanOrEqual(clearedAt);
  });

  it('shifts the measured flow deviation by about +5.5 % while calibration drift is on', () => {
    const sim = new LineSimulation({ seed: 6, startTime: START });
    sim.setFault('calibration-drift', true);
    run(sim, 240_000);
    const deviations = finishedSerials(sim)
      .map((serial) => sim.getDeviceHistory(serial)!)
      .flatMap((r) => r.records.filter((rec) => rec.stationId === 'calibration'))
      .map((rec) => Number(rec.measurements.flowDeviationPct));
    const mean = deviations.reduce((a, b) => a + b, 0) / deviations.length;
    expect(deviations.length).toBeGreaterThan(5);
    expect(mean).toBeGreaterThan(4);
    expect(mean).toBeLessThan(7);
  });

  it('flashes an unreleased firmware while the wrong image is loaded, and REQ-FW-005 quarantines those units', () => {
    const sim = new LineSimulation({ seed: 7, startTime: START });
    sim.setFault('wrong-firmware-image', true);
    run(sim, 180_000);
    const quarantined = sim.snapshot().recent.filter((r) => r.ruleId === 'REQ-FW-005');
    expect(quarantined.length).toBeGreaterThan(0);
    const record = sim.getDeviceHistory(quarantined[0].serial)!;
    expect(record.firmwareVersion).toBe('4.3.0-rc2');
    expect(record.records.at(-1)?.stationId).toBe('firmware');
  });

  it('clears units and counters on reset and keeps active faults', () => {
    const sim = new LineSimulation({ seed: 8, startTime: START });
    sim.setFault('calibration-drift', true);
    run(sim, 60_000);
    sim.reset();
    const s = sim.snapshot();
    expect(s.units).toHaveLength(0);
    expect(s.kpis.shipped + s.kpis.quarantined).toBe(0);
    expect(s.faults['calibration-drift']).toBe(true);
  });

  const allOff: Record<FaultId, boolean> = { 'calibration-drift': false, 'firmware-station-down': false, 'wrong-firmware-image': false };

  it("switches the presenter's faults on again after a restart, retrying until the twin reports them on", () => {
    const fresh = { instance: 'b', faults: allOff };
    const first = planFaultRestore(null, { instance: 'a', faults: { ...allOff, 'calibration-drift': true } }, fresh, 1_000);
    expect(first.apply).toEqual(['calibration-drift']);
    // The request failed, so the next polls still show drift off: it is sent again after a second.
    expect(planFaultRestore(first.pending, fresh, fresh, 1_500).apply).toEqual([]);
    const retry = planFaultRestore(first.pending, fresh, fresh, 2_000);
    expect(retry.apply).toEqual(['calibration-drift']);
    const confirmed = { instance: 'b', faults: { ...allOff, 'calibration-drift': true } };
    expect(planFaultRestore(retry.pending, fresh, confirmed, 2_250)).toEqual({ pending: null, apply: [] });
  });

  it('keeps restoring across another restart and stops for a fault the presenter switches', () => {
    const first = planFaultRestore(null, { instance: 'a', faults: { ...allOff, 'calibration-drift': true } }, { instance: 'b', faults: allOff }, 0);
    const again = planFaultRestore(first.pending, { instance: 'b', faults: allOff }, { instance: 'c', faults: allOff }, 100);
    expect(again.apply).toEqual(['calibration-drift']);
    expect(dropFault(again.pending, 'calibration-drift')).toBeNull();
  });
});

describe('REQ-DHR-001 Device history record per serial number', () => {
  it('records every station with times, result and measurements for a shipped unit', () => {
    const sim = new LineSimulation({ seed: 9, startTime: START });
    run(sim, 120_000);
    const shipped = sim.snapshot().recent.find((r) => r.disposition === 'shipped')!;
    const record = sim.getDeviceHistory(shipped.serial)!;
    expect(record.disposition).toBe('shipped');
    expect(record.firmwareVersion).toBe('4.2.1');
    for (const r of record.records) {
      expect(r.finishedAt).toBeGreaterThan(r.startedAt);
      expect(r.result).toBe('pass');
      expect(Object.keys(r.measurements).length).toBeGreaterThan(0);
    }
  });

  it('names the rule ID and the reason for a quarantined unit', () => {
    const sim = new LineSimulation({ seed: 10, startTime: START });
    sim.setFault('wrong-firmware-image', true);
    run(sim, 180_000);
    const quarantined = sim.snapshot().recent.find((r) => r.disposition === 'quarantined')!;
    const record = sim.getDeviceHistory(quarantined.serial)!;
    expect(record.quarantine?.ruleId).toMatch(/^REQ-/);
    expect(record.quarantine?.reason).toBeTruthy();
    const failed = record.records.find((r) => r.result === 'fail')!;
    expect(failed.ruleId).toBe(record.quarantine?.ruleId);
  });

  it('returns no record for an unknown serial number', () => {
    expect(new LineSimulation({ seed: 11, startTime: START }).getDeviceHistory('PX200-0000-00000')).toBeNull();
  });
});

describe('REQ-UI-002 Line KPIs: throughput, first-pass yield, OEE', () => {
  it('counts units shipped outside the flow accuracy specification when no rule stops them', () => {
    const sim = new LineSimulation({ seed: 12, startTime: START, rules: [] });
    sim.setFault('calibration-drift', true);
    run(sim, 180_000);
    expect(sim.snapshot().kpis.outOfSpecShipped).toBeGreaterThan(0);
  });

  it('reports a throughput close to the line rate of about 1,060 units per hour', () => {
    const sim = new LineSimulation({ seed: 13, startTime: START });
    run(sim, 180_000);
    const { throughputPerHour, oee } = sim.snapshot().kpis;
    expect(throughputPerHour).toBeGreaterThan(850);
    expect(throughputPerHour).toBeLessThanOrEqual(1_300);
    expect(oee).not.toBeNull();
  });
});

describe('REQ-EOL-014 Quarantine units outside ±5 % flow accuracy', () => {
  it('quarantines drifted units at calibration, records the reason and keeps out-of-spec shipments at zero', () => {
    const sim = new LineSimulation({ seed: 12, startTime: START });
    sim.setFault('calibration-drift', true);
    run(sim, 180_000, (snapshot) => {
      expect(snapshot.kpis.outOfSpecShipped).toBe(0);
    });

    const snapshot = sim.snapshot();
    expect(snapshot.kpis.shipped).toBeGreaterThan(0);
    const quarantined = snapshot.recent.filter((unit) => unit.ruleId === 'REQ-EOL-014');
    expect(quarantined.length).toBeGreaterThan(0);
    for (const unit of quarantined) {
      const history = sim.getDeviceHistory(unit.serial)!;
      expect(history.disposition).toBe('quarantined');
      expect(history.records.map((record) => record.stationId)).toEqual([
        'pcb-test',
        'firmware',
        'assembly',
        'calibration',
      ]);
      const calibration = history.records.at(-1)!;
      expect(calibration).toMatchObject({ result: 'fail', ruleId: 'REQ-EOL-014' });
      const deviation = Number(calibration.measurements.flowDeviationPct);
      expect(Math.abs(deviation)).toBeGreaterThan(PRODUCT.flowAccuracyPct);
      expect(calibration.reason).toContain(`${deviation.toFixed(2)} %`);
      expect(calibration.reason).toContain(`outside ±${PRODUCT.flowAccuracyPct} %`);
      expect(history.quarantine).toEqual({
        stationId: 'calibration',
        ruleId: 'REQ-EOL-014',
        reason: calibration.reason,
      });
    }
  });
});
