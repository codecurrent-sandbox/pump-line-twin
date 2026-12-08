import { useEffect, useRef, useState } from 'react';
import type { FaultId } from '../sim/types';
import { setFault } from './api';
import { ControlPanel } from './components/ControlPanel';
import { DhrPanel } from './components/DhrPanel';
import { FactoryScene } from './components/FactoryScene';
import { Header } from './components/Header';
import { KpiBar } from './components/KpiBar';
import { SidePanel } from './components/SidePanel';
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

  const newRules = useNewRules(snapshot?.build, snapshot?.rules.map((r) => r.id));

  useEffect(() => {
    if (!snapshot) return;
    loadedVersion.current ??= snapshot.build.version;
    const before = previous.current;
    const restarted = before !== null && before.instance !== snapshot.build.instance;
    // A new twin or a reset line no longer has the open unit.
    if (restarted || (before && before.resetAt !== snapshot.resetAt)) setSelected(null);
    // A deployment or restart starts the twin with all faults off; keep the presenter's faults on.
    if (restarted) {
      for (const [fault, on] of Object.entries(before.faults) as [FaultId, boolean][]) {
        if (on && !snapshot.faults[fault]) void setFault(fault, true).catch(() => undefined);
      }
    }
    previous.current = { instance: snapshot.build.instance, resetAt: snapshot.resetAt, faults: snapshot.faults };
  }, [snapshot]);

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
      <ControlPanel faults={snapshot.faults} focus={focus} onToggleFocus={() => setFocus((f) => !f)} />
    </div>
  );
}
