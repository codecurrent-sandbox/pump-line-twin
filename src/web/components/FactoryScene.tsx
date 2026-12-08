import { useEffect, useRef, type KeyboardEvent } from 'react';
import type { LineSnapshot, StationView, UnitView } from '../../sim/types';
import { LAYOUT, SCENE, boxFaces, cageSpot, floorRect, points, project, queueX, type Vec3 } from '../iso';

interface Props {
  snapshot: LineSnapshot;
  simNow: () => number;
  selected: string | null;
  onSelect: (serial: string) => void;
  /** Rules that appeared while this page was open, for example after a deployment. */
  newRules?: ReadonlySet<string>;
}

type Tone = readonly [top: string, front: string, side: string];
const TONES = {
  station: ['#ffffff', '#e5eaf0', '#c9d1db'],
  roof: ['#0f9f8f', '#0d8f80', '#0b7a6d'],
  frame: ['#3f4652', '#9aa3ae', '#7b8594'],
  belt: ['#2a303a', '#2a303a', '#2a303a'],
  leg: ['#9ca3af', '#7b8594', '#5f6977'],
  arm: ['#f59e0b', '#d97706', '#b45309'],
  chute: ['#9ca3af', '#6b7280', '#4b5563'],
  chuteBed: ['#374151', '#1f2937', '#111827'],
  lane: ['#a3aab4', '#7b8594', '#5f6977'],
  cageBase: ['#fca5a5', '#ef4444', '#dc2626'],
  wood: ['#d9a066', '#c08a4f', '#a8743d'],
  carton: ['#e7cfa5', '#d9b98a', '#c9a473'],
} satisfies Record<string, Tone>;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function Box({ at, size, tone, className }: { at: Vec3; size: Vec3; tone: Tone; className?: string }) {
  const f = boxFaces(at[0], at[1], at[2], size[0], size[1], size[2]);
  return (
    <g className={className}>
      <polygon points={f.front} fill={tone[1]} />
      <polygon points={f.side} fill={tone[2]} />
      <polygon points={f.top} fill={tone[0]} />
    </g>
  );
}

const PUMP = boxFaces(-10, -7, 0, 20, 14, 28, true);
const PUMP_SCREEN = points([[-7, 7, 14], [7, 7, 14], [7, 7, 24], [-7, 7, 24]], true);

/** A PX-200 unit drawn at the local origin; the parent group places it. */
function PumpShape() {
  return (
    <>
      <polygon className="u-front" points={PUMP.front} />
      <polygon className="u-side" points={PUMP.side} />
      <polygon className="u-top" points={PUMP.top} />
      <polygon className="u-screen" points={PUMP_SCREEN} />
    </>
  );
}

/** Makes a scene group a button that opens a unit's device history record, by mouse or keyboard. */
function opensRecord(serial: string, label: string, onSelect: (serial: string) => void) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    onClick: () => onSelect(serial),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      onSelect(serial);
    },
  };
}

function divertPath(stationX: number, p: number, serial: string): Vec3 {
  const { cage, laneY, belt } = LAYOUT;
  const [cx, cy] = cageSpot(serial);
  if (stationX > cage.x0 && stationX < cage.x1) {
    if (p < 0.45) {
      const e = ease(p / 0.45);
      return [stationX, lerp(belt.y, cage.y0 + 8, e), lerp(belt.z, 4, e)];
    }
    const e = ease((p - 0.45) / 0.55);
    return [lerp(stationX, cx, e), lerp(cage.y0 + 8, cy, e), 4];
  }
  if (p < 0.3) {
    const e = ease(p / 0.3);
    return [stationX, lerp(belt.y, laneY, e), lerp(belt.z, 14, e)];
  }
  if (p < 0.8) return [lerp(stationX, cage.x0 + 14, ease((p - 0.3) / 0.5)), laneY, 14];
  const e = ease((p - 0.8) / 0.2);
  return [lerp(cage.x0 + 14, cx, e), lerp(laneY, cy, e), lerp(14, 4, e)];
}

/** Where a unit is on the floor at a given simulation time. */
function unitWorld(u: UnitView, now: number, snap: LineSnapshot): Vec3 {
  const { stationX, belt, feedX, palletX } = LAYOUT;
  const p = u.phaseDurationMs > 0 ? clamp01((now - u.phaseStartedAt) / u.phaseDurationMs) : 1;
  const sx = stationX[u.stage];
  switch (u.phase) {
    case 'transit': {
      const from = u.stage === 0 ? feedX : stationX[u.stage - 1];
      const target = snap.stations[u.stage];
      const free = target.status === 'idle' && target.queueLength === 0;
      return [lerp(from, free ? sx : queueX(u.stage, target.queueLength), ease(p)), belt.y, belt.z];
    }
    case 'queued':
      return [queueX(u.stage, u.queueIndex ?? 0), belt.y, belt.z];
    case 'diverting':
      return divertPath(sx, p, u.serial);
    case 'shipping':
      return [lerp(stationX[stationX.length - 1], palletX + 12, ease(p)), belt.y, belt.z];
    default:
      return [sx, belt.y, belt.z];
  }
}

function UnitsLayer({ snapshot, simNow, selected, onSelect }: Props) {
  const snapRef = useRef(snapshot);
  snapRef.current = snapshot;
  const nodes = useRef(new Map<string, SVGGElement>());
  const shown = useRef(new Map<string, [number, number]>());

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let last = performance.now();
    const frame = (t: number) => {
      const dt = Math.min(100, t - last);
      last = t;
      const snap = snapRef.current;
      // Under reduced motion, units step once a second instead of gliding.
      const still = reduce.matches;
      const now = still ? Math.floor(simNow() / 1_000) * 1_000 : simNow();
      const k = still ? 1 : 1 - Math.exp(-dt / 70);
      for (const u of snap.units) {
        const el = nodes.current.get(u.serial);
        if (!el) continue;
        const [tx, ty] = project(...unitWorld(u, now, snap));
        const cur = shown.current.get(u.serial);
        const next: [number, number] = cur ? [cur[0] + (tx - cur[0]) * k, cur[1] + (ty - cur[1]) * k] : [tx, ty];
        shown.current.set(u.serial, next);
        el.setAttribute('transform', `translate(${next[0].toFixed(1)} ${next[1].toFixed(1)})`);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [simNow]);

  useEffect(() => {
    const live = new Set(snapshot.units.map((u) => u.serial));
    for (const serial of shown.current.keys()) if (!live.has(serial)) shown.current.delete(serial);
  }, [snapshot]);

  return (
    <g>
      {snapshot.units.map((u) => (
        <g
          key={u.serial}
          ref={(el) => {
            if (!el) {
              nodes.current.delete(u.serial);
              return;
            }
            if (!nodes.current.has(u.serial)) {
              const start = shown.current.get(u.serial) ?? project(...unitWorld(u, simNow(), snapRef.current));
              shown.current.set(u.serial, start);
              el.setAttribute('transform', `translate(${start[0].toFixed(1)} ${start[1].toFixed(1)})`);
            }
            nodes.current.set(u.serial, el);
          }}
          className={`unit${u.phase === 'diverting' ? ' unit--quarantine' : ''}${u.phase === 'blocked' ? ' unit--blocked' : ''}${
            selected === u.serial ? ' unit--selected' : ''
          }`}
          {...opensRecord(u.serial, `Unit ${u.serial}: open device history record`, onSelect)}
        >
          <title>{u.serial}</title>
          <PumpShape />
        </g>
      ))}
    </g>
  );
}

const STATUS_LABEL = { running: 'Running', idle: 'Idle', blocked: 'Blocked', down: 'Down' } as const;

function Station({ station, index }: { station: StationView; index: number }) {
  const { stationX, station: s } = LAYOUT;
  const x = stationX[index] - s.width / 2;
  const [lx, ly] = project(x + 96, -110, s.height + 6);
  const lit = { down: 0, blocked: 1, running: 2, idle: -1 }[station.status];
  return (
    <g className={`station station--${station.status}`}>
      <polygon points={floorRect(x, s.y, s.width, s.depth + 5)} className="shadow" />
      <Box at={[x, s.y, 0]} size={[s.width, s.depth, s.height]} tone={TONES.station} />
      <polygon points={points([[x + 10, s.y + s.depth, 34], [x + 100, s.y + s.depth, 34], [x + 100, s.y + s.depth, 74], [x + 10, s.y + s.depth, 74]])} fill="#0e1726" />
      <polygon className="window" points={points([[x + 14, s.y + s.depth, 38], [x + 96, s.y + s.depth, 38], [x + 96, s.y + s.depth, 70], [x + 14, s.y + s.depth, 70]])} />
      <Box at={[x, s.y, s.height]} size={[s.width, s.depth, 6]} tone={TONES.roof} />
      <g className={station.status === 'running' ? 'arm arm--moving' : 'arm'}>
        <Box at={[stationX[index] - 6, -40, 60]} size={[12, 40, 10]} tone={TONES.arm} />
      </g>
      <rect x={lx - 5} y={ly - 44} width={10} height={44} rx={3} fill="#475569" />
      {['#dc2626', '#f59e0b', '#22c55e'].map((color, k) => (
        <g key={color} className={lit === k ? `lamp lamp--on${k === 0 ? ' lamp--blink' : ''}` : 'lamp'}>
          {lit === k && <circle cx={lx} cy={ly - 53 - (2 - k) * 16} r={13} fill={color} opacity={0.25} />}
          <rect x={lx - 7} y={ly - 60 - (2 - k) * 16} width={14} height={14} rx={3} fill={color} />
        </g>
      ))}
    </g>
  );
}

function Callout({ station, index, specPct, onSelect }: { station: StationView; index: number; specPct: number; onSelect: (serial: string) => void }) {
  const [cx, cy] = project(LAYOUT.stationX[index] - 20, -80, LAYOUT.station.height + 6);
  const gauge = station.id === 'calibration';
  const w = 156;
  const h = gauge ? 104 : 72;
  const bx = cx - w / 2 + 10;
  const by = 4 + (index % 2) * 12;
  const failed = station.lastRecord?.result === 'fail';
  const deviation = station.lastFlowDeviationPct;
  const outOfSpec = deviation !== null && Math.abs(deviation) > specPct;
  const scale = (w - 24) / 20;
  const needle = deviation === null ? null : bx + 12 + (Math.max(-10, Math.min(10, deviation)) + 10) * scale;
  // The card shows the last finished unit, so it opens that unit's record.
  const last = station.lastRecord;
  return (
    <g
      className={`callout${failed || outOfSpec ? ' callout--fail' : ''}${last ? ' callout--link' : ''}`}
      {...(last
        ? opensRecord(last.serial, `${station.name}, ${STATUS_LABEL[station.status]}. Last unit ${last.serial}: ${last.summary}. Open device history record`, onSelect)
        : {})}
    >
      <title>{last ? `${station.name}: ${last.serial}` : station.name}</title>
      <line x1={cx} y1={cy} x2={cx} y2={by + h} className="leader" />
      <rect x={bx} y={by} width={w} height={h} rx={10} className="callout-card" />
      <circle cx={bx + 17} cy={by + 19} r={5} className={`status-dot status-dot--${station.status}`}>
        <title>{STATUS_LABEL[station.status]}</title>
      </circle>
      <text x={bx + 28} y={by + 24} className="callout-name">
        {station.shortName}
      </text>
      {station.status === 'down' || station.status === 'blocked' ? (
        <text x={bx + 12} y={by + 56} className={`callout-value callout-value--${station.status}`}>
          {station.status === 'down' ? 'Station down' : 'Blocked: next full'}
          {station.queueLength > 0 && <tspan className="callout-queue">{`  +${station.queueLength}`}</tspan>}
        </text>
      ) : (
        <text x={bx + 12} y={by + 56} className={failed || outOfSpec ? 'callout-value is-fail' : 'callout-value'}>
          {station.lastRecord ? station.lastRecord.summary : 'No unit yet'}
          {station.queueLength > 0 && <tspan className="callout-queue">{`  +${station.queueLength}`}</tspan>}
        </text>
      )}
      {gauge && (
        <g className="gauge">
          <rect x={bx + 12} y={by + 68} width={w - 24} height={9} rx={4.5} className="gauge-track" />
          <rect x={bx + 12 + (10 - specPct) * scale} y={by + 68} width={specPct * 2 * scale} height={9} className="gauge-band" />
          {needle !== null && (
            <rect x={needle - 2.5} y={by + 63} width={5} height={19} rx={2.5} className={outOfSpec ? 'gauge-needle is-fail' : 'gauge-needle'} />
          )}
          <text x={bx + w / 2} y={by + 97} textAnchor="middle" className="gauge-label">
            spec ±{specPct} %
          </text>
        </g>
      )}
    </g>
  );
}

export function FactoryScene({ snapshot, simNow, selected, onSelect, newRules }: Props) {
  const { stationX, belt, cage, laneY, palletX } = LAYOUT;
  const gated = new Map<number, string[]>();
  for (const rule of snapshot.rules) {
    const index = snapshot.stations.findIndex((s) => s.id === rule.stationId);
    if (index >= 0) gated.set(index, [...(gated.get(index) ?? []), rule.id]);
  }
  const insideCage = (index: number) => stationX[index] > cage.x0 && stationX[index] < cage.x1;
  const laneStart = Math.min(...[...gated.keys()].filter((i) => !insideCage(i)).map((i) => stationX[i] - 18), cage.x0);

  const recentQuarantined = snapshot.recent.filter((r) => r.disposition === 'quarantined');
  const older = Math.max(0, Math.min(snapshot.kpis.quarantined - recentQuarantined.length, 11));
  const cartons = Math.min(6, snapshot.kpis.shipped);

  return (
    <svg className="scene" viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} role="group" aria-label="Animated view of the PX-200 assembly and test line">
      <defs>
        <pattern id="mesh" width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 0 L8 8 M8 0 L0 8" stroke="#dc2626" strokeWidth="1.2" opacity="0.7" />
        </pattern>
        <pattern id="hazard" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="14" fill="#dc2626" opacity="0.85" />
          <rect x="7" width="7" height="14" fill="#fff" opacity="0.7" />
        </pattern>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      <polygon points={floorRect(-60, -170, 1340, 440)} className="floor" />
      {Array.from({ length: 21 }, (_, i) => -60 + i * 67).map((gx) => {
        const [x1, y1] = project(gx, -170, 0);
        const [x2, y2] = project(gx, 270, 0);
        return <line key={`gx${gx}`} x1={x1} y1={y1} x2={x2} y2={y2} className="grid" />;
      })}
      {Array.from({ length: 9 }, (_, i) => -170 + i * 55).map((gy) => {
        const [x1, y1] = project(-60, gy, 0);
        const [x2, y2] = project(1280, gy, 0);
        return <line key={`gy${gy}`} x1={x1} y1={y1} x2={x2} y2={y2} className="grid" />;
      })}
      <polygon points={floorRect(-40, 70, 1300, 8)} fill="#facc15" />
      <polygon points={floorRect(-40, -24, 1300, 6)} fill="#facc15" />
      <polygon points={floorRect(cage.x0 - 20, cage.y0 - 10, cage.x1 - cage.x0 + 40, cage.y1 - cage.y0 + 20)} fill="url(#hazard)" />
      <polygon points={floorRect(palletX - 10, -10, 100, 70)} fill="#bbf7d0" />

      {snapshot.stations.map((station, i) => (
        <Station key={station.id} station={station} index={i} />
      ))}

      <polygon points={floorRect(belt.x0, -10, belt.x1 - belt.x0, 70)} className="shadow" />
      {Array.from({ length: 11 }, (_, i) => -20 + i * 118).map((lx) => (
        <Box key={`leg${lx}`} at={[lx, -4, 0]} size={[10, 52, 30]} tone={TONES.leg} />
      ))}
      <Box at={[belt.x0, -10, 30]} size={[belt.x1 - belt.x0, 64, 10]} tone={TONES.frame} />
      <Box at={[belt.x0, -4, 40]} size={[belt.x1 - belt.x0, 52, 2]} tone={TONES.belt} />
      <g className="rollers">
        {Array.from({ length: 50 }, (_, i) => -20 + i * 24).map((rx) => {
          const [x1, y1] = project(rx, -4, 42);
          const [x2, y2] = project(rx, 48, 42);
          return <line key={`r${rx}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>

      {laneStart < cage.x0 && <Box at={[laneStart, laneY - 10, 0]} size={[cage.x0 - laneStart, 20, 12]} tone={TONES.lane} />}
      {[...gated.entries()].map(([i, ids]) => {
        const depth = insideCage(i) ? cage.y0 - 48 : laneY - 10 - 48;
        const fresh = ids.some((id) => newRules?.has(id));
        return (
          <g key={`chute${i}`} className={fresh ? 'chute chute--new' : 'chute'}>
            <Box at={[stationX[i] - 18, 48, 0]} size={[36, depth, 22]} tone={TONES.chute} />
            <Box at={[stationX[i] - 14, 48, 22]} size={[28, depth, 3]} tone={TONES.chuteBed} />
          </g>
        );
      })}

      <Box at={[cage.x0, cage.y0, 0]} size={[cage.x1 - cage.x0, cage.y1 - cage.y0, 4]} tone={TONES.cageBase} />
      {Array.from({ length: older }, (_, k) => {
        const [x, y] = project(cage.x0 + 30 + k * 32, cage.y0 + 20, 4);
        return (
          <g key={`old${k}`} className="unit unit--quarantine unit--static" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <PumpShape />
          </g>
        );
      })}
      {recentQuarantined.map((r) => {
        const [x, y] = project(...cageSpot(r.serial), 4);
        return (
          <g
            key={`q${r.serial}`}
            className={`unit unit--quarantine${selected === r.serial ? ' unit--selected' : ''}`}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            {...opensRecord(r.serial, `Quarantined unit ${r.serial}${r.ruleId ? `, held by ${r.ruleId}` : ''}: open device history record`, onSelect)}
          >
            <title>{`${r.serial} · ${r.ruleId ?? ''}`}</title>
            <PumpShape />
          </g>
        );
      })}

      <UnitsLayer snapshot={snapshot} simNow={simNow} selected={selected} onSelect={onSelect} />

      <polygon points={points([[cage.x0, cage.y1, 0], [cage.x1, cage.y1, 0], [cage.x1, cage.y1, 66], [cage.x0, cage.y1, 66]])} className="mesh" />
      <polygon points={points([[cage.x1, cage.y0, 0], [cage.x1, cage.y1, 0], [cage.x1, cage.y1, 66], [cage.x1, cage.y0, 66]])} className="mesh" />

      <Box at={[palletX, -6, 0]} size={[80, 62, 10]} tone={TONES.wood} />
      {Array.from({ length: cartons }, (_, k) => (
        <Box key={`c${k}`} at={[palletX + 6 + (k % 3) * 24, 0, 10 + Math.floor(k / 3) * 22]} size={[22, 50, 20]} tone={TONES.carton} />
      ))}

      {[...gated.entries()].map(([i, ids]) => {
        const [px, py] = project(stationX[i] - 30, 64, 0);
        const [gx, gy] = project(stationX[i] - 30, 64, 70);
        return (
          <g key={`gate${i}`} className="gate">
            <line x1={px} y1={py} x2={gx} y2={gy} />
            {ids.map((id, k) => (
              <g key={id} transform={`translate(${gx - 8} ${gy - 30 - k * 38})`}>
                <g className={newRules?.has(id) ? 'gate-sign gate-sign--new' : 'gate-sign'}>
                  <rect width={id.length * 10.4 + 22} height={32} rx={7} />
                  <text x={11} y={22}>
                    {id}
                  </text>
                </g>
              </g>
            ))}
          </g>
        );
      })}

      {(() => {
        const [qx, qy] = project((cage.x0 + cage.x1) / 2, cage.y1 + 26, 0);
        const [sx, sy] = project(palletX + 40, 90, 0);
        return (
          <>
            <text x={qx} y={qy + 24} textAnchor="middle" className="area-label area-label--quarantine">
              Quarantine cage · {snapshot.kpis.quarantined}
            </text>
            <text x={sx} y={sy + 18} textAnchor="middle" className="area-label area-label--shipped">
              Shipped · {snapshot.kpis.shipped}
            </text>
          </>
        );
      })()}

      {snapshot.stations.map((station, i) => (
        <Callout key={station.id} station={station} index={i} specPct={snapshot.product.flowAccuracyPct} onSelect={onSelect} />
      ))}
    </svg>
  );
}

