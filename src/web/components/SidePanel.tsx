import type { LineSnapshot } from '../../sim/types';
import { time } from '../format';

interface Props {
  snapshot: LineSnapshot;
  selected: string | null;
  onSelect: (serial: string) => void;
  newRules: ReadonlySet<string>;
}

export function SidePanel({ snapshot, selected, onSelect, newRules }: Props) {
  const stationName = (id: string) => snapshot.stations.find((s) => s.id === id)?.name ?? id;
  return (
    <>
      <section className="panel" aria-label="Quality gates">
        <h2>Quality gates</h2>
        <ul className="gates">
          {snapshot.rules.map((rule) => (
            <li key={rule.id} className={newRules.has(rule.id) ? 'is-new' : undefined}>
              <span className="req">{rule.id}</span>
              <span>
                {rule.title}
                <span className="muted small"> · {stationName(rule.stationId)}</span>
                {newRules.has(rule.id) && <span className="chip chip--new">New in this build</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="panel panel--grow" aria-label="Recent units">
        <h2>Recent units</h2>
        {snapshot.recent.length === 0 ? (
          <p className="muted">The first units are still on the line. Finished units show up here with their disposition.</p>
        ) : (
          <ul className="recent">
            {snapshot.recent.map((r) => (
              <li key={r.serial}>
                <button
                  type="button"
                  className={`recent-row${selected === r.serial ? ' is-selected' : ''}`}
                  onClick={() => onSelect(r.serial)}
                >
                  <span className="mono">{r.serial}</span>
                  <span className={`chip chip--${r.disposition}`}>{r.disposition === 'shipped' ? 'Shipped' : 'Quarantined'}</span>
                  {r.ruleId ? (
                    <span className="recent-why">
                      <span className="req req--small">{r.ruleId}</span> {r.reason}
                    </span>
                  ) : (
                    <span className="recent-why muted">All quality gates passed · {time(r.finishedAt)}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
