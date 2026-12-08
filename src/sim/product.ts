import type { ProductInfo } from './types';

/** The fictitious product built on the line. Values are illustrative, not from a real device. */
export const PRODUCT: ProductInfo & { calibrationSetRateMlH: number } = {
  model: 'PX-200',
  name: 'PX-200 volumetric infusion pump',
  releasedFirmware: '4.2.1',
  /** Flow accuracy specification: the measured rate must be within ±5 % of the set rate. */
  flowAccuracyPct: 5,
  calibrationSetRateMlH: 100,
};

/** Limits of the end-of-line safety test. */
export const EOL_LIMITS = {
  maxLeakageCurrentUa: 100,
} as const;
