import { useState } from 'react';
import type { FaultId } from '../../sim/types';
import { resetLine, setFault } from '../api';

const FAULTS: { id: FaultId; label: string; hint: string }[] = [
  { id: 'calibration-drift', label: 'Calibration drift', hint: 'Shifts the measured flow deviation by about +5.5 %' },
  { id: 'firmware-station-down', label: 'Firmware station down', hint: 'Stops the firmware station; the line backs up' },
  { id: 'wrong-firmware-image', label: 'Wrong firmware image', hint: 'Flashes an unreleased version on about a third of the units' },
];

interface Props {
  faults: Record<FaultId, boolean>;
  focus: boolean;
  onToggleFocus: () => void;
}

export function ControlPanel({ faults, focus, onToggleFocus }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch {
      setError('The twin did not respond. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="controls" aria-label="Presenter controls">
      <span className="controls-label">Presenter</span>
      {FAULTS.map((f) => (
        <button
          key={f.id}
          type="button"
          className={`btn btn--toggle${faults[f.id] ? ' is-on' : ''}`}
          aria-pressed={faults[f.id]}
          disabled={busy}
          title={f.hint}
          onClick={() => run(() => setFault(f.id, !faults[f.id]))}
        >
          <span className="toggle-dot" />
          {f.label}
        </button>
      ))}
      <button type="button" className="btn" disabled={busy} onClick={() => run(resetLine)}>
        Reset line
      </button>
      <button type="button" className="btn btn--ghost" aria-pressed={focus} onClick={onToggleFocus} title="Shortcut: F">
        {focus ? 'Show side panel' : 'Focus line'}
      </button>
      {error && (
        <span className="controls-error" role="alert">
          {error}
        </span>
      )}
    </footer>
  );
}
