import { useEffect, useRef, useState } from 'react';
import type { HealthInfo } from '../sim/types';
import { fetchHealth } from './api';
import { ControlPanel } from './components/ControlPanel';
import { DhrPanel } from './components/DhrPanel';
import { FactoryScene } from './components/FactoryScene';
import { Header } from './components/Header';
import { KpiBar } from './components/KpiBar';
import { SidePanel } from './components/SidePanel';
import { useLineState } from './useLineState';

export function App() {
  const { snapshot, connected, simNow } = useLineState();
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [loadedVersion, setLoadedVersion] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  // Poll the build info: a deployment swaps the running revision while the page stays open.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      try {
        const next = await fetchHealth();
        if (cancelled) return;
        setHealth(next);
        setLoadedVersion((v) => v ?? next.version);
      } catch {
        // Keep the last known build; the Live tag shows the connection state.
      } finally {
        if (!cancelled) timer = setTimeout(load, 5_000);
      }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const updated = health !== null && loadedVersion !== null && health.version !== loadedVersion;

  // Rules that show up while the page is open, for example after a deployment, get highlighted.
  const initialRules = useRef<Set<string> | null>(null);
  if (snapshot && initialRules.current === null) initialRules.current = new Set(snapshot.rules.map((r) => r.id));
  const newRules = new Set((snapshot?.rules ?? []).map((r) => r.id).filter((id) => !initialRules.current?.has(id)));

  if (!snapshot) {
    return (
      <div className="loading" role="status">
        <span className="loading-dot" />
        Connecting to the line…
      </div>
    );
  }

  return (
    <div className="app">
      <Header product={snapshot.product} health={health} connected={connected} updated={updated} />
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
      <ControlPanel faults={snapshot.faults} />
    </div>
  );
}
