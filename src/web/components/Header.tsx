import type { HealthInfo, ProductInfo } from '../../sim/types';

interface Props {
  product: ProductInfo;
  health: HealthInfo | null;
  connected: boolean;
  /** The server now runs another build than the one this page loaded with. */
  updated: boolean;
}

export function Header({ product, health, connected, updated }: Props) {
  const environment = health?.environment ?? '…';
  const version = health ? health.version.slice(0, 7) : '…';
  return (
    <header className="topbar">
      <div className="brand">
        <h1>
          {product.model} final assembly and test · Line 1
        </h1>
        <p>Digital twin · simulation, not a medical device</p>
      </div>
      <div className="topbar-tags">
        {updated && (
          <button type="button" className="tag tag--new" onClick={() => window.location.reload()}>
            New build live · reload
          </button>
        )}
        <span className={`tag${connected ? '' : ' tag--warn'}`} aria-live="polite">
          <span className="tag-dot" />
          {connected ? 'Live' : 'Reconnecting'}
        </span>
        <span className={`tag tag--env tag--${environment}`}>{environment.toUpperCase()}</span>
        <span className="tag" title={health?.version}>
          <span className="tag-key">Build</span>
          <span className="mono">{version}</span>
        </span>
      </div>
    </header>
  );
}
