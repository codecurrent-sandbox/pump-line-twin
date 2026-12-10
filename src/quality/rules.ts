import { EOL_LIMITS, PRODUCT } from '../sim/product';
import type { StationId, StationRecord, Unit } from '../sim/types';

/**
 * A quality rule decides, from a station result, whether a unit may continue.
 * Every rule implements exactly one requirement from Azure Boards and uses its ID.
 */
export interface QualityRule {
  /** Requirement ID, for example REQ-EOL-011. */
  id: string;
  title: string;
  /** The station whose result the rule checks. */
  stationId: StationId;
  /** Returns the quarantine reason, or null when the unit may continue. */
  check(record: StationRecord, unit: Unit): string | null;
}

export interface RuleViolation {
  ruleId: string;
  reason: string;
}

export const firmwareReleasedRule: QualityRule = {
  id: 'REQ-FW-005',
  title: 'Only the released firmware ships',
  stationId: 'firmware',
  check: (record) => {
    const version = String(record.measurements.version);
    return version === PRODUCT.releasedFirmware
      ? null
      : `Firmware ${version} is not the released version ${PRODUCT.releasedFirmware}`;
  },
};

export const flowAccuracyRule: QualityRule = {
  id: 'REQ-EOL-014',
  title: 'Flow accuracy must stay within the product specification',
  stationId: 'calibration',
  check: (record) => {
    const deviation = Number(record.measurements.flowDeviationPct);
    return Math.abs(deviation) > PRODUCT.flowAccuracyPct
      ? `Flow deviation ${deviation > 0 ? '+' : ''}${deviation.toFixed(2)} % outside ±${PRODUCT.flowAccuracyPct} %`
      : null;
  },
};

export const eolSafetyTestRule: QualityRule = {
  id: 'REQ-EOL-011',
  title: 'End-of-line safety test must pass',
  stationId: 'eol-test',
  check: (record) => {
    const m = record.measurements;
    const failed: string[] = [];
    if (m.occlusionAlarm !== 'pass') failed.push('occlusion alarm');
    if (m.airInLineDetection !== 'pass') failed.push('air-in-line detection');
    if (Number(m.leakageCurrentUa) > EOL_LIMITS.maxLeakageCurrentUa) {
      failed.push(`leakage current ${m.leakageCurrentUa} µA above ${EOL_LIMITS.maxLeakageCurrentUa} µA`);
    }
    return failed.length > 0 ? `End-of-line safety test failed: ${failed.join(', ')}` : null;
  },
};

/** The rules the line applies, in order. */
export const qualityRules: readonly QualityRule[] = [
  firmwareReleasedRule,
  flowAccuracyRule,
  eolSafetyTestRule,
];

/** Applies the rules of the record's station; the first violation wins. */
export function evaluateRules(
  record: StationRecord,
  unit: Unit,
  rules: readonly QualityRule[] = qualityRules,
): RuleViolation | null {
  for (const rule of rules) {
    if (rule.stationId !== record.stationId) continue;
    const reason = rule.check(record, unit);
    if (reason) return { ruleId: rule.id, reason };
  }
  return null;
}
