import { useEffect, useMemo, useState } from 'react';
import type { BuildInfo } from '../sim/types';

interface Remembered {
  version: string;
  rules: string[];
  baseline: string[];
}

// Kept in memory per environment, so the highlight works even when localStorage doesn't.
const memory = new Map<string, Remembered>();

/**
 * Rules the running build added compared with the build before it. The rules of the
 * previous build are remembered per environment, so the highlight survives a reload.
 */
export function useNewRules(build: BuildInfo | undefined, rules: string[] | undefined): ReadonlySet<string> {
  const [baseline, setBaseline] = useState<string[] | null>(null);
  const version = build?.version;
  const environment = build?.environment;
  const rulesKey = rules?.join(',');

  useEffect(() => {
    if (!version || !environment || rulesKey === undefined) return;
    const key = `plt-rules-${environment}`;
    const current = rulesKey ? rulesKey.split(',') : [];
    let remembered = memory.get(key) ?? null;
    if (!remembered) {
      try {
        remembered = JSON.parse(localStorage.getItem(key) ?? 'null') as Remembered | null;
      } catch {
        remembered = null;
      }
    }
    // A build's rules never change while it runs, so only a new version moves the baseline.
    const next: Remembered =
      remembered?.version === version
        ? remembered
        : { version, rules: current, baseline: remembered ? remembered.rules : current };
    memory.set(key, next);
    if (next !== remembered) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage can be unavailable, for example in private windows; the highlight then lasts until a reload.
      }
    }
    setBaseline(next.baseline);
  }, [version, environment, rulesKey]);

  return useMemo(() => {
    if (baseline === null || !rulesKey) return new Set<string>();
    return new Set(rulesKey.split(',').filter((id) => !baseline.includes(id)));
  }, [baseline, rulesKey]);
}
