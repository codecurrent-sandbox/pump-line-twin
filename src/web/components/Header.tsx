import type { BuildInfo, ProductInfo } from '../../sim/types';

interface Props {
  product: ProductInfo;
  build: BuildInfo;
  connected: boolean;
  /** The server now runs another build than the one this page loaded with. */
  updated: boolean;
}

export function Header({ product, build, connected, updated }: Props) {
  const environment = build.environment;
  // Show commit SHAs short, any other version label in full.
  const version = /^[0-9a-f]{40}$/.test(build.version) ? build.version.slice(0, 7) : build.version;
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
        <span className="tag" title={build.version}>
          <span className="tag-key">Build</span>
          <span className="mono">{version}</span>
        </span>
      </div>
    </header>
  );
}
