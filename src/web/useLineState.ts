import { useCallback, useEffect, useRef, useState } from 'react';
import type { LineSnapshot } from '../sim/types';
import { fetchState } from './api';

/**
 * Polls the twin and keeps an estimate of the server clock, so the line view can
 * interpolate unit movement smoothly between snapshots.
 */
export function useLineState(intervalMs = 250) {
  const [snapshot, setSnapshot] = useState<LineSnapshot | null>(null);
  const [connected, setConnected] = useState(true);
  const offset = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const poll = async () => {
      try {
        const sent = performance.now();
        const data = await fetchState();
        const received = performance.now();
        const sample = data.time - (sent + received) / 2;
        // Smooth the offset; jump when it is far off, for example after a server restart.
        offset.current =
          offset.current === null || Math.abs(sample - offset.current) > 2_000
            ? sample
            : offset.current * 0.8 + sample * 0.2;
        if (!cancelled) {
          setSnapshot(data);
          setConnected(true);
        }
      } catch {
        if (!cancelled) setConnected(false);
      } finally {
        if (!cancelled) timer = setTimeout(poll, intervalMs);
      }
    };

    void poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [intervalMs]);

  const simNow = useCallback(() => performance.now() + (offset.current ?? 0), []);

  return { snapshot, connected, simNow };
}
