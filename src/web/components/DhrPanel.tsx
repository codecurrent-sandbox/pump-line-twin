import { Fragment, useEffect, useState } from 'react';
import type { DeviceHistoryRecord } from '../../sim/types';
import { fetchDeviceHistory } from '../api';
import { measurementLabel, measurementValue, time } from '../format';

interface Props {
  serial: string;
  onClose: () => void;
}

export function DhrPanel({ serial, onClose }: Props) {
  const [record, setRecord] = useState<DeviceHistoryRecord | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    setRecord(undefined);
    const load = async () => {
      try {
        const next = await fetchDeviceHistory(serial);
        if (cancelled) return;
        setRecord(next);
        // Follow a unit that is still on the line.
        if (next?.disposition === 'in-process') timer = setTimeout(load, 1_000);
      } catch {
        if (!cancelled) timer = setTimeout(load, 2_000);
      }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [serial]);

  return (
    <section className="panel dhr" aria-label={`Device history record ${serial}`}>
      <div className="panel-head">
        <div>
          <h2>Device history record</h2>
          <p className="mono dhr-serial">{serial}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Back
        </button>
      </div>

      {record === undefined && <p className="muted">Loading the record…</p>}
      {record === null && <p className="muted">This unit is no longer in the twin's memory. The twin keeps the last 400 finished units.</p>}
      {record && (
        <>
          <dl className="dhr-meta">
            <dt>Model</dt>
            <dd>{record.model}</dd>
            <dt>Firmware</dt>
            <dd className="mono">{record.firmwareVersion ?? 'not flashed yet'}</dd>
            <dt>Disposition</dt>
            <dd>
              <span className={`chip chip--${record.disposition}`}>
                {record.disposition === 'in-process' ? 'On the line' : record.disposition === 'shipped' ? 'Shipped' : 'Quarantined'}
              </span>
            </dd>
          </dl>
          {record.quarantine && (
            <p className="dhr-reason">
              <span className="req">{record.quarantine.ruleId}</span> {record.quarantine.reason}
            </p>
          )}
          <ol className="dhr-steps">
            {record.records.map((r) => (
              <li key={r.stationId} className={`dhr-step dhr-step--${r.result}`}>
                <div className="dhr-step-head">
                  <span>{r.stationName}</span>
                  <span className={`chip chip--${r.result}`}>{r.result === 'pass' ? 'Pass' : 'Fail'}</span>
                </div>
                <p className="muted small">
                  {time(r.startedAt)} – {time(r.finishedAt)}
                </p>
                <dl className="measures">
                  {Object.entries(r.measurements).map(([key, value]) => (
                    <Fragment key={key}>
                      <dt>{measurementLabel(key)}</dt>
                      <dd className="mono">{measurementValue(value)}</dd>
                    </Fragment>
                  ))}
                </dl>
              </li>
            ))}
            {record.disposition === 'in-process' && <li className="dhr-step dhr-step--pending">Next station pending…</li>}
          </ol>
        </>
      )}
    </section>
  );
}
