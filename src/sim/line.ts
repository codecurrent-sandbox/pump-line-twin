import { evaluateRules, qualityRules, type QualityRule } from '../quality/rules';
import { computeKpis } from './kpis';
import { PRODUCT } from './product';
import { createRng, type Rng } from './rng';
import { STATIONS, type StationDef } from './stations';
import {
  FAULT_IDS,
  type DeviceHistoryRecord,
  type FaultId,
  type LineSnapshot,
  type StationRecord,
  type StationStatus,
  type Unit,
  type UnitPhase,
} from './types';

export const LINE_TIMING = {
  tickMs: 100,
  /** Average time between new units; each interval varies by ±8 %. */
  arrivalMs: 3400,
  /** Kitting to the first station. */
  feedMs: 1300,
  /** Between two stations. */
  transitMs: 1300,
  /** From a station to the quarantine bin. */
  divertMs: 1800,
  /** From packing to the shipped dock. */
  shipMs: 1200,
  /** Units in transit to or queued at one station; more units block the station before it. */
  maxIncoming: 3,
} as const;

const RECENT_LIMIT = 12;
const FINISHED_LIMIT = 400;

interface StationState {
  def: StationDef;
  down: boolean;
  current: Unit | null;
  queue: Unit[];
  freeAt: number;
  last: { serial: string; record: StationRecord } | null;
}

export interface LineSimulationOptions {
  seed?: number;
  /** Simulation start time (epoch ms). Defaults to now. */
  startTime?: number;
  /** Quality rules to apply. Defaults to the line's rules. */
  rules?: readonly QualityRule[];
  /** Counter of the first serial number. */
  serialStart?: number;
}

export function isFaultId(value: string): value is FaultId {
  return (FAULT_IDS as readonly string[]).includes(value);
}

/**
 * The digital twin of the line: an authoritative, deterministic simulation of every
 * station and unit. Call step() to advance it, or start() to run it in real time.
 */
export class LineSimulation {
  private readonly rng: Rng;
  private readonly rules: readonly QualityRule[];
  private readonly serialPrefix: string;
  private now: number;
  private resetAt: number;
  private stations: StationState[] = [];
  private units: Unit[] = [];
  private finished: Unit[] = [];
  private faults: Record<FaultId, boolean> = {
    'calibration-drift': false,
    'firmware-station-down': false,
    'wrong-firmware-image': false,
  };
  private nextArrivalAt = 0;
  private serialCounter: number;
  private shipped = 0;
  private quarantined = 0;
  private outOfSpecShipped = 0;
  private shippedTimes: number[] = [];
  private lineDownMs = 0;
  private firstFinishAt: number | null = null;
  private downSinceFirstFinishMs = 0;
  private finishedSinceFirst = 0;
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(options: LineSimulationOptions = {}) {
    this.rng = createRng(options.seed ?? 42);
    this.rules = options.rules ?? qualityRules;
    this.now = options.startTime ?? Date.now();
    this.resetAt = this.now;
    this.serialCounter = (options.serialStart ?? 1) - 1;
    const start = new Date(this.now);
    const yymm = `${String(start.getUTCFullYear()).slice(2)}${String(start.getUTCMonth() + 1).padStart(2, '0')}`;
    this.serialPrefix = `PX200-${yymm}-`;
    this.reset();
  }

  get time(): number {
    return this.now;
  }

  /** Runs the simulation in real time. */
  start(tickMs: number = LINE_TIMING.tickMs): void {
    this.stop();
    let last = Date.now();
    this.timer = setInterval(() => {
      const wall = Date.now();
      this.step(Math.min(wall - last, 5_000));
      last = wall;
    }, tickMs);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** Clears all units and counters. Active faults stay as they are. */
  reset(): void {
    this.stations = STATIONS.map((def) => ({ def, down: false, current: null, queue: [], freeAt: this.now, last: null }));
    this.applyStationFaults();
    this.units = [];
    this.finished = [];
    this.nextArrivalAt = this.now;
    this.shipped = 0;
    this.quarantined = 0;
    this.outOfSpecShipped = 0;
    this.shippedTimes = [];
    this.lineDownMs = 0;
    this.firstFinishAt = null;
    this.downSinceFirstFinishMs = 0;
    this.finishedSinceFirst = 0;
    this.resetAt = this.now;
  }

  setFault(fault: FaultId, active: boolean): void {
    this.faults[fault] = active;
    this.applyStationFaults();
  }

  /** Advances the simulation by dtMs, in ticks of at most 100 ms. */
  step(dtMs: number): void {
    let remaining = Math.max(0, dtMs);
    while (remaining > 0) {
      const d = Math.min(LINE_TIMING.tickMs, remaining);
      this.advance(d);
      remaining -= d;
    }
  }

  snapshot(): LineSnapshot {
    const kpis = computeKpis({
      now: this.now,
      elapsedMs: this.now - this.resetAt,
      lineDownMs: this.lineDownMs,
      sinceFirstFinishMs: this.firstFinishAt === null ? null : this.now - this.firstFinishAt,
      downSinceFirstFinishMs: this.downSinceFirstFinishMs,
      finishedSinceFirst: this.finishedSinceFirst,
      idealCycleMs: Math.max(LINE_TIMING.arrivalMs, ...STATIONS.map((s) => s.cycleMs)),
      shipped: this.shipped,
      quarantined: this.quarantined,
      outOfSpecShipped: this.outOfSpecShipped,
      wip: this.units.length,
      shippedTimes: this.shippedTimes,
    });

    return {
      time: this.now,
      resetAt: this.resetAt,
      product: {
        model: PRODUCT.model,
        name: PRODUCT.name,
        releasedFirmware: PRODUCT.releasedFirmware,
        flowAccuracyPct: PRODUCT.flowAccuracyPct,
      },
      stations: this.stations.map((s) => ({
        id: s.def.id,
        name: s.def.name,
        shortName: s.def.shortName,
        status: this.statusOf(s),
        currentSerial: s.current?.serial ?? null,
        queueLength: s.queue.length,
        lastRecord: s.last
          ? {
              serial: s.last.serial,
              result: s.last.record.result,
              summary: s.def.summarize(s.last.record.measurements),
              ruleId: s.last.record.ruleId,
            }
          : null,
        lastFlowDeviationPct:
          s.def.id === 'calibration' && s.last ? Number(s.last.record.measurements.flowDeviationPct) : null,
      })),
      units: this.units.map((u) => ({
        serial: u.serial,
        stage: u.stage,
        phase: u.phase,
        phaseStartedAt: u.phaseStartedAt,
        phaseDurationMs: u.phaseDurationMs,
        queueIndex: u.phase === 'queued' ? this.stations[u.stage].queue.indexOf(u) : null,
        disposition: u.disposition,
        ruleId: u.quarantine?.ruleId,
      })),
      kpis,
      recent: this.finished
        .slice(-RECENT_LIMIT)
        .reverse()
        .map((u) => ({
          serial: u.serial,
          disposition: u.disposition,
          finishedAt: u.finishedAt ?? this.now,
          ruleId: u.quarantine?.ruleId,
          reason: u.quarantine?.reason,
        })),
      faults: { ...this.faults },
      rules: this.rules.map((r) => ({ id: r.id, title: r.title, stationId: r.stationId })),
    };
  }

  /** The device history record of a unit on the line or recently finished. */
  getDeviceHistory(serial: string): DeviceHistoryRecord | null {
    const unit =
      this.units.find((u) => u.serial === serial) ?? this.finished.findLast((u) => u.serial === serial);
    if (!unit) return null;
    return {
      serial: unit.serial,
      model: PRODUCT.model,
      createdAt: unit.createdAt,
      finishedAt: unit.finishedAt,
      firmwareVersion: unit.firmwareVersion,
      disposition: unit.disposition,
      quarantine: unit.quarantine ? { ...unit.quarantine } : undefined,
      records: unit.records.map((r) => ({ ...r, measurements: { ...r.measurements } })),
    };
  }

  private applyStationFaults(): void {
    const firmware = this.stations.find((s) => s.def.id === 'firmware');
    if (firmware) firmware.down = this.faults['firmware-station-down'];
  }

  private advance(d: number): void {
    this.now += d;

    if (this.stations.some((s) => s.down)) {
      this.lineDownMs += d;
      if (this.firstFinishAt !== null) this.downSinceFirstFinishMs += d;
    }
    // A down station pauses the unit it is working on and can't start new ones, so its
    // free time only begins when it runs again.
    for (const s of this.stations) {
      if (!s.down) continue;
      if (s.current?.phase === 'processing') s.current.phaseStartedAt += d;
      s.freeAt = this.now;
    }

    while (this.now >= this.nextArrivalAt) {
      if (this.incoming(0) < LINE_TIMING.maxIncoming) this.spawnUnit(this.nextArrivalAt);
      this.nextArrivalAt += LINE_TIMING.arrivalMs * (0.92 + this.rng() * 0.16);
    }

    for (const unit of [...this.units]) this.update(unit);
    for (const s of this.stations) this.pullNext(s);
    this.units = this.units.filter((u) => u.phase !== 'done');
  }

  private update(unit: Unit): void {
    const end = unit.phaseStartedAt + unit.phaseDurationMs;
    switch (unit.phase) {
      case 'transit':
        if (this.now >= end) this.arrive(unit, end);
        break;
      case 'processing': {
        const station = this.stations[unit.stage];
        if (!station.down && this.now >= end) this.complete(unit, station, end);
        break;
      }
      case 'blocked':
        this.tryMoveOn(unit, this.now);
        break;
      case 'diverting':
        if (this.now >= end) this.finish(unit, 'quarantined', end);
        break;
      case 'shipping':
        if (this.now >= end) this.finish(unit, 'shipped', end);
        break;
      default:
        break;
    }
  }

  private spawnUnit(at: number): void {
    this.serialCounter += 1;
    this.units.push({
      serial: `${this.serialPrefix}${String(this.serialCounter).padStart(5, '0')}`,
      createdAt: at,
      stage: 0,
      phase: 'transit',
      phaseStartedAt: at,
      phaseDurationMs: LINE_TIMING.feedMs,
      disposition: 'in-process',
      records: [],
    });
  }

  private arrive(unit: Unit, at: number): void {
    this.setPhase(unit, 'queued', at, 0);
    this.stations[unit.stage].queue.push(unit);
  }

  private pullNext(station: StationState): void {
    if (station.down || station.current || station.queue.length === 0) return;
    const unit = station.queue.shift()!;
    const start = Math.min(this.now, Math.max(unit.phaseStartedAt, station.freeAt));
    station.current = unit;
    unit.processingStartedAt = start;
    this.setPhase(unit, 'processing', start, Math.round(station.def.cycleMs * (0.92 + this.rng() * 0.16)));
  }

  private complete(unit: Unit, station: StationState, at: number): void {
    const measurements = station.def.measure({ rng: this.rng, faults: this.faults, unit });
    const record: StationRecord = {
      stationId: station.def.id,
      stationName: station.def.name,
      startedAt: unit.processingStartedAt ?? at,
      finishedAt: at,
      result: 'pass',
      measurements,
    };
    if (station.def.id === 'firmware') unit.firmwareVersion = String(measurements.version);

    const violation = evaluateRules(record, unit, this.rules);
    if (violation) {
      record.result = 'fail';
      record.ruleId = violation.ruleId;
      record.reason = violation.reason;
      unit.quarantine = { ...violation, stationId: station.def.id };
    }
    unit.records.push(record);
    station.last = { serial: unit.serial, record };

    if (violation) {
      this.release(station, at);
      this.setPhase(unit, 'diverting', at, LINE_TIMING.divertMs);
    } else if (unit.stage === this.stations.length - 1) {
      this.release(station, at);
      this.setPhase(unit, 'shipping', at, LINE_TIMING.shipMs);
    } else {
      this.setPhase(unit, 'blocked', at, 0);
      this.tryMoveOn(unit, at);
    }
  }

  /** Moves a finished unit to the next station, unless that station has no room. */
  private tryMoveOn(unit: Unit, at: number): void {
    const next = unit.stage + 1;
    if (this.incoming(next) >= LINE_TIMING.maxIncoming) return;
    this.release(this.stations[unit.stage], at);
    unit.stage = next;
    this.setPhase(unit, 'transit', at, LINE_TIMING.transitMs);
  }

  private release(station: StationState, at: number): void {
    station.current = null;
    station.freeAt = at;
  }

  private finish(unit: Unit, disposition: 'shipped' | 'quarantined', at: number): void {
    this.setPhase(unit, 'done', at, 0);
    unit.disposition = disposition;
    unit.finishedAt = at;
    if (disposition === 'shipped') {
      this.shipped += 1;
      this.shippedTimes.push(at);
      if (this.isOutOfFlowSpec(unit)) this.outOfSpecShipped += 1;
    } else {
      this.quarantined += 1;
    }
    if (this.firstFinishAt === null) this.firstFinishAt = at;
    else this.finishedSinceFirst += 1;

    this.finished.push(unit);
    if (this.finished.length > FINISHED_LIMIT) this.finished.shift();
    const cutoff = this.now - 60_000;
    while (this.shippedTimes.length > 0 && this.shippedTimes[0] <= cutoff) this.shippedTimes.shift();
  }

  /** Monitoring only: a shipped unit whose flow deviation is outside the product specification. */
  private isOutOfFlowSpec(unit: Unit): boolean {
    const calibration = unit.records.find((r) => r.stationId === 'calibration');
    return (
      calibration !== undefined &&
      Math.abs(Number(calibration.measurements.flowDeviationPct)) > PRODUCT.flowAccuracyPct
    );
  }

  private incoming(stage: number): number {
    let count = 0;
    for (const u of this.units) {
      if (u.stage === stage && (u.phase === 'transit' || u.phase === 'queued')) count += 1;
    }
    return count;
  }

  private statusOf(station: StationState): StationStatus {
    if (station.down) return 'down';
    if (!station.current) return 'idle';
    return station.current.phase === 'blocked' ? 'blocked' : 'running';
  }

  private setPhase(unit: Unit, phase: UnitPhase, at: number, durationMs: number): void {
    unit.phase = phase;
    unit.phaseStartedAt = at;
    unit.phaseDurationMs = durationMs;
  }
}
