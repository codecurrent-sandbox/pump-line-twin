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
  /** Faults that are still being switched back on after a deployment or restart. */
  restoring: FaultId[];
  onPresenterFault: (fault: FaultId) => void;
  focus: boolean;
  onToggleFocus: () => void;
}

export function ControlPanel({ faults, restoring, onPresenterFault, focus, onToggleFocus }: Props) {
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
          onClick={() => {
            onPresenterFault(f.id);
            void run(() => setFault(f.id, !faults[f.id]));
          }}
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
      {restoring.length > 0 && (
        <span className="controls-error" role="status">
          {`${FAULTS.filter((f) => restoring.includes(f.id))
            .map((f) => f.label)
            .join(' and ')} ${restoring.length > 1 ? 'are' : 'is'} off after the restart. Switching ${restoring.length > 1 ? 'them' : 'it'} back on…`}
        </span>
      )}
      {error && (
        <span className="controls-error" role="alert">
          {error}
        </span>
      )}
    </footer>
  );
}
