export type StationId = 'pcb-test' | 'firmware' | 'assembly' | 'calibration' | 'eol-test' | 'packing';

export type FaultId = 'calibration-drift' | 'firmware-station-down' | 'wrong-firmware-image';

export const FAULT_IDS: readonly FaultId[] = ['calibration-drift', 'firmware-station-down', 'wrong-firmware-image'];

export type StationStatus = 'running' | 'idle' | 'blocked' | 'down';

export type UnitPhase = 'transit' | 'queued' | 'processing' | 'blocked' | 'diverting' | 'shipping' | 'done';

export type Disposition = 'in-process' | 'shipped' | 'quarantined';

export type Measurement = number | string | boolean;

export interface StationRecord {
  stationId: StationId;
  stationName: string;
  startedAt: number;
  finishedAt: number;
  result: 'pass' | 'fail';
  measurements: Record<string, Measurement>;
  /** Requirement ID of the quality rule that quarantined the unit at this station. */
  ruleId?: string;
  reason?: string;
}

export interface QuarantineInfo {
  ruleId: string;
  reason: string;
  stationId: StationId;
}

export interface Unit {
  serial: string;
  createdAt: number;
  /** Index of the station the unit is heading to, waiting for or in. */
  stage: number;
  phase: UnitPhase;
  phaseStartedAt: number;
  phaseDurationMs: number;
  processingStartedAt?: number;
  disposition: Disposition;
  firmwareVersion?: string;
  records: StationRecord[];
  quarantine?: QuarantineInfo;
  finishedAt?: number;
}

export interface StationView {
  id: StationId;
  name: string;
  shortName: string;
  status: StationStatus;
  currentSerial: string | null;
  queueLength: number;
  lastRecord: { serial: string; result: 'pass' | 'fail'; summary: string; ruleId?: string } | null;
  /** Last measured flow deviation in percent; only set for the calibration station. */
  lastFlowDeviationPct: number | null;
}

export interface UnitView {
  serial: string;
  stage: number;
  phase: UnitPhase;
  phaseStartedAt: number;
  phaseDurationMs: number;
  queueIndex: number | null;
  disposition: Disposition;
  ruleId?: string;
}

export interface Kpis {
  throughputPerHour: number;
  firstPassYield: number | null;
  oee: number | null;
  availability: number;
  performance: number | null;
  quality: number | null;
  shipped: number;
  quarantined: number;
  outOfSpecShipped: number;
  wip: number;
}

export interface RecentUnitView {
  serial: string;
  disposition: Disposition;
  finishedAt: number;
  ruleId?: string;
  reason?: string;
}

export interface RuleView {
  id: string;
  title: string;
  stationId: StationId;
}

export interface ProductInfo {
  model: string;
  name: string;
  releasedFirmware: string;
  flowAccuracyPct: number;
}

export interface LineSnapshot {
  time: number;
  resetAt: number;
  product: ProductInfo;
  stations: StationView[];
  units: UnitView[];
  kpis: Kpis;
  recent: RecentUnitView[];
  faults: Record<FaultId, boolean>;
  rules: RuleView[];
}

export interface DeviceHistoryRecord {
  serial: string;
  model: string;
  createdAt: number;
  finishedAt?: number;
  firmwareVersion?: string;
  disposition: Disposition;
  quarantine?: QuarantineInfo;
  records: StationRecord[];
}

export interface BuildInfo {
  version: string;
  environment: string;
  /** Identifies the running twin process: changes with every deployment and restart. */
  instance: string;
}

/** The /api/state response: the line snapshot plus the build that produced it. */
export interface LineState extends LineSnapshot {
  build: BuildInfo;
}

export interface HealthInfo {
  status: 'ok';
  version: string;
  environment: string;
  startedAt: string;
}
