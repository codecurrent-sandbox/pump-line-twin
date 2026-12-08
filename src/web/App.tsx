import { useEffect, useRef, useState } from 'react';
import type { FaultId } from '../sim/types';
import { setFault } from './api';
import { ControlPanel } from './components/ControlPanel';
import { DhrPanel } from './components/DhrPanel';
import { FactoryScene } from './components/FactoryScene';
import { Header } from './components/Header';
import { KpiBar } from './components/KpiBar';
import { SidePanel } from './components/SidePanel';
import { dropFault, planFaultRestore, type FaultRestore } from './faultRestore';
import { useLineState } from './useLineState';
import { useNewRules } from './useNewRules';

export function App() {
  const { snapshot, connected, simNow } = useLineState();
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState(false);

  // F toggles a full-width line for screen sharing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'f' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]')) return;
      setFocus((f) => !f);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const loadedVersion = useRef<string | null>(null);
  const previous = useRef<{ instance: string; resetAt: number; faults: Record<FaultId, boolean> } | null>(null);
  const restore = useRef<FaultRestore | null>(null);
  const [restoring, setRestoring] = useState<FaultId[]>([]);

  const newRules = useNewRules(snapshot?.build, snapshot?.rules.map((r) => r.id));

  useEffect(() => {
    if (!snapshot) return;
    loadedVersion.current ??= snapshot.build.version;
    const before = previous.current;
    const current = { instance: snapshot.build.instance, faults: snapshot.faults };
    // A new twin or a reset line no longer has the open unit.
    if (before && (before.instance !== current.instance || before.resetAt !== snapshot.resetAt)) setSelected(null);
    const plan = planFaultRestore(restore.current, before, current, Date.now());
    restore.current = plan.pending;
    for (const fault of plan.apply) void setFault(fault, true).catch(() => undefined);
    // Tell the presenter only when the first tries didn't bring a fault back.
    const shown = plan.pending && plan.pending.attempts > 2 ? plan.pending.faults : [];
    setRestoring((prev) => (prev.join() === shown.join() ? prev : shown));
    previous.current = { ...current, resetAt: snapshot.resetAt };
  }, [snapshot]);

  const onPresenterFault = (fault: FaultId) => {
    restore.current = dropFault(restore.current, fault);
    setRestoring((prev) => prev.filter((f) => f !== fault));
  };

  if (!snapshot) {
    return (
      <div className="loading" role="status">
        <span className="loading-dot" />
        Connecting to the line…
      </div>
    );
  }

  const updated = loadedVersion.current !== null && loadedVersion.current !== snapshot.build.version;

  return (
    <div className={focus ? 'app app--focus' : 'app'}>
      <Header product={snapshot.product} build={snapshot.build} connected={connected} updated={updated} />
      <KpiBar kpis={snapshot.kpis} specPct={snapshot.product.flowAccuracyPct} />
      <main className="main">
        <div className="scene-wrap">
          <FactoryScene snapshot={snapshot} simNow={simNow} selected={selected} onSelect={setSelected} newRules={newRules} />
        </div>
        <aside className="side">
          {selected ? (
            <DhrPanel serial={selected} onClose={() => setSelected(null)} />
          ) : (
            <SidePanel snapshot={snapshot} selected={selected} onSelect={setSelected} newRules={newRules} />
          )}
        </aside>
      </main>
      <ControlPanel
        faults={snapshot.faults}
        restoring={restoring}
        onPresenterFault={onPresenterFault}
        focus={focus}
        onToggleFocus={() => setFocus((f) => !f)}
      />
    </div>
  );
}
