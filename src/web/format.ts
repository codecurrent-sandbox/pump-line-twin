import type { Measurement } from '../sim/types';

export function pct(value: number | null, decimals = 1): string {
  return value === null ? '—' : `${(value * 100).toFixed(decimals)} %`;
}

export function time(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB', { hour12: false });
}

export function signedPct(value: number): string {
  return `${value > 0 ? '+' : ''}${value.toFixed(2)} %`;
}

const LABELS: Record<string, string> = {
  supplyVoltageV: 'Supply voltage (V)',
  selfTest: 'Self-test',
  version: 'Firmware version',
  checksumVerified: 'Checksum verified',
  screwTorqueNm: 'Screw torque (N·m)',
  housingSealed: 'Housing sealed',
  setRateMlH: 'Set rate (ml/h)',
  measuredRateMlH: 'Measured rate (ml/h)',
  flowDeviationPct: 'Flow deviation (%)',
  occlusionAlarm: 'Occlusion alarm',
  airInLineDetection: 'Air-in-line detection',
  leakageCurrentUa: 'Leakage current (µA)',
  udi: 'UDI',
  labelVerified: 'Label verified',
};

export function measurementLabel(key: string): string {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function measurementValue(value: Measurement): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return String(value);
}
