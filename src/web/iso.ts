// Axonometric projection of the factory floor. World units: x runs along the line,
// y points towards the viewer, z points up. The scene's SVG viewBox is 1250 × 680.
export const SCENE = { width: 1250, height: 680 } as const;

const OX = 130;
const OY = 262;

export type Vec3 = readonly [number, number, number];

/** Screen offset of a world vector, without the scene origin. */
export function offset(x: number, y: number, z: number): [number, number] {
  return [x * 0.84 - y * 0.56, x * 0.25 + y * 0.4 - z];
}

/** Screen position of a world point. */
export function project(x: number, y: number, z: number): [number, number] {
  const [dx, dy] = offset(x, y, z);
  return [OX + dx, OY + dy];
}

export function points(corners: readonly Vec3[], local = false): string {
  return corners
    .map(([x, y, z]) => (local ? offset(x, y, z) : project(x, y, z)).map((n) => n.toFixed(1)).join(','))
    .join(' ');
}

export interface BoxFaces {
  front: string;
  side: string;
  top: string;
}

/** The three visible faces of an axis-aligned box: front (+y), side (+x) and top. */
export function boxFaces(x: number, y: number, z: number, w: number, d: number, h: number, local = false): BoxFaces {
  return {
    front: points([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], local),
    side: points([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], local),
    top: points([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], local),
  };
}

export function floorRect(x: number, y: number, w: number, d: number): string {
  return points([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]]);
}

// Layout of the line in world units.
export const LAYOUT = {
  stationX: [100, 290, 480, 670, 860, 1050],
  belt: { x0: -30, x1: 1170, y: 22, z: 42 },
  feedX: -20,
  queueGap: 26,
  station: { y: -125, depth: 90, width: 110, height: 92 },
  cage: { x0: 620, x1: 1000, y0: 128, y1: 224 },
  laneY: 100,
  palletX: 1180,
} as const;

export const queueX = (stage: number, index: number) => LAYOUT.stationX[stage] - 40 - index * LAYOUT.queueGap;

/** A deterministic spot inside the quarantine cage for a serial number. */
export function cageSpot(serial: string): [number, number] {
  let hash = 0;
  for (const ch of serial) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const { x0, x1, y0, y1 } = LAYOUT.cage;
  return [x0 + 30 + (hash % 11) * ((x1 - x0 - 60) / 10), y0 + 24 + ((hash >>> 4) % 3) * ((y1 - y0 - 48) / 2)];
}
