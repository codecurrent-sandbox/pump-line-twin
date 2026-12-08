import { EOL_LIMITS, PRODUCT } from './product';
import { gaussian, round, type Rng } from './rng';
import type { FaultId, Measurement, StationId, Unit } from './types';

export interface MeasureContext {
  rng: Rng;
  faults: Readonly<Record<FaultId, boolean>>;
  unit: Unit;
}

export interface StationDef {
  id: StationId;
  name: string;
  shortName: string;
  /** Nominal cycle time; each cycle varies by ±8 %. */
  cycleMs: number;
  measure(ctx: MeasureContext): Record<string, Measurement>;
  /** One-line summary of a station result for the dashboard. */
  summarize(measurements: Record<string, Measurement>): string;
}

const signed = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)}`;

export const STATIONS: readonly StationDef[] = [
  {
    id: 'pcb-test',
    name: 'PCB functional test',
    shortName: 'PCB test',
    cycleMs: 2600,
    measure: ({ rng }) => ({
      supplyVoltageV: round(gaussian(rng, 5, 0.02), 3),
      selfTest: 'pass',
    }),
    summarize: (m) => `${Number(m.supplyVoltageV).toFixed(2)} V · ${m.selfTest}`,
  },
  {
    id: 'firmware',
    name: 'Firmware flash',
    shortName: 'Firmware',
    cycleMs: 3000,
    measure: ({ rng, faults }) => ({
      version: faults['wrong-firmware-image'] && rng() < 0.35 ? '4.3.0-rc2' : PRODUCT.releasedFirmware,
      checksumVerified: true,
    }),
    summarize: (m) => `v${m.version}`,
  },
  {
    id: 'assembly',
    name: 'Final assembly',
    shortName: 'Assembly',
    cycleMs: 3200,
    measure: ({ rng }) => ({
      screwTorqueNm: round(gaussian(rng, 0.6, 0.015), 3),
      housingSealed: true,
    }),
    summarize: (m) => `${Number(m.screwTorqueNm).toFixed(2)} N·m · sealed`,
  },
  {
    id: 'calibration',
    name: 'Flow calibration',
    shortName: 'Calibration',
    cycleMs: 3000,
    measure: ({ rng, faults }) => {
      const deviation = round(gaussian(rng, faults['calibration-drift'] ? 5.5 : 0, 1.6), 2);
      return {
        setRateMlH: PRODUCT.calibrationSetRateMlH,
        measuredRateMlH: round(PRODUCT.calibrationSetRateMlH * (1 + deviation / 100), 2),
        flowDeviationPct: deviation,
      };
    },
    summarize: (m) => `${signed(Number(m.flowDeviationPct))} % flow`,
  },
  {
    id: 'eol-test',
    name: 'End-of-line safety test',
    shortName: 'EOL test',
    cycleMs: 3100,
    measure: ({ rng }) => ({
      occlusionAlarm: rng() < 0.985 ? 'pass' : 'fail',
      airInLineDetection: rng() < 0.99 ? 'pass' : 'fail',
      leakageCurrentUa: round(Math.max(0, gaussian(rng, 38, 6)), 1),
    }),
    summarize: (m) =>
      m.occlusionAlarm === 'pass' && m.airInLineDetection === 'pass' && Number(m.leakageCurrentUa) <= EOL_LIMITS.maxLeakageCurrentUa
        ? 'all checks pass'
        : 'check failed',
  },
  {
    id: 'packing',
    name: 'Packing and labelling',
    shortName: 'Packing',
    cycleMs: 2200,
    measure: ({ unit }) => ({
      udi: `(01)04260000002007(21)${unit.serial}`,
      labelVerified: true,
    }),
    summarize: () => 'UDI label verified',
  },
];
