import { describe, expect, it } from 'vitest';
import {
  eolSafetyTestRule,
  evaluateRules,
  firmwareReleasedRule,
  qualityRules,
} from '../src/quality/rules';
import type { Measurement, StationId, StationRecord, Unit } from '../src/sim/types';

function record(stationId: StationId, measurements: Record<string, Measurement>): StationRecord {
  return {
    stationId,
    stationName: stationId,
    startedAt: 0,
    finishedAt: 1_000,
    result: 'pass',
    measurements,
  };
}

const unit: Unit = {
  serial: 'PX200-2612-00001',
  createdAt: 0,
  stage: 0,
  phase: 'processing',
  phaseStartedAt: 0,
  phaseDurationMs: 1_000,
  disposition: 'in-process',
  records: [],
};

const eolPass = { occlusionAlarm: 'pass', airInLineDetection: 'pass', leakageCurrentUa: 38 };

describe('REQ-EOL-011 Quarantine units that fail the end-of-line safety test', () => {
  it('lets a unit continue when all end-of-line checks pass', () => {
    expect(eolSafetyTestRule.check(record('eol-test', eolPass), unit)).toBeNull();
  });

  it('quarantines a unit when the occlusion alarm check fails', () => {
    const reason = eolSafetyTestRule.check(record('eol-test', { ...eolPass, occlusionAlarm: 'fail' }), unit);
    expect(reason).toContain('occlusion alarm');
  });

  it('quarantines a unit when air-in-line detection fails', () => {
    const reason = eolSafetyTestRule.check(record('eol-test', { ...eolPass, airInLineDetection: 'fail' }), unit);
    expect(reason).toContain('air-in-line detection');
  });

  it('quarantines a unit when the leakage current is above 100 µA, and passes exactly 100 µA', () => {
    expect(eolSafetyTestRule.check(record('eol-test', { ...eolPass, leakageCurrentUa: 100 }), unit)).toBeNull();
    expect(eolSafetyTestRule.check(record('eol-test', { ...eolPass, leakageCurrentUa: 100.1 }), unit)).toContain(
      'leakage current 100.1 µA',
    );
  });

  it('names every failed check and the rule ID in the violation', () => {
    const violation = evaluateRules(
      record('eol-test', { occlusionAlarm: 'fail', airInLineDetection: 'fail', leakageCurrentUa: 38 }),
      unit,
    );
    expect(violation).toEqual({
      ruleId: 'REQ-EOL-011',
      reason: 'End-of-line safety test failed: occlusion alarm, air-in-line detection',
    });
  });
});

describe('REQ-FW-005 Quarantine units that run an unreleased firmware version', () => {
  it('lets a unit with the released firmware continue', () => {
    expect(firmwareReleasedRule.check(record('firmware', { version: '4.2.1' }), unit)).toBeNull();
  });

  it('quarantines a unit with another version and names the found and the released version', () => {
    const violation = evaluateRules(record('firmware', { version: '4.3.0-rc2' }), unit);
    expect(violation).toEqual({
      ruleId: 'REQ-FW-005',
      reason: 'Firmware 4.3.0-rc2 is not the released version 4.2.1',
    });
  });

  it('only checks results of the firmware station', () => {
    expect(evaluateRules(record('assembly', { version: '0.0.0' }), unit)).toBeNull();
  });

  it('is part of the rules the line applies', () => {
    expect(qualityRules.map((r) => r.id)).toContain('REQ-FW-005');
  });
});

describe('REQ-EOL-014 Quarantine units outside ±5 % flow accuracy', () => {
  it.each([-5, -4.99, 0, 4.99, 5])('lets a flow deviation of %s percent continue', (flowDeviationPct) => {
    expect(evaluateRules(record('calibration', { flowDeviationPct }), unit)).toBeNull();
  });

  it.each([
    [-5.01, 'Flow deviation -5.01 % outside ±5 %'],
    [5.01, 'Flow deviation +5.01 % outside ±5 %'],
  ])('quarantines a flow deviation of %s percent with the requirement ID, value and limit', (flowDeviationPct, reason) => {
    expect(evaluateRules(record('calibration', { flowDeviationPct }), unit)).toEqual({
      ruleId: 'REQ-EOL-014',
      reason,
    });
  });

  it('only checks results of the calibration station', () => {
    expect(evaluateRules(record('assembly', { flowDeviationPct: 6.2 }), unit)).toBeNull();
  });
});
