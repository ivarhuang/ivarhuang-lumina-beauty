/**
 * LUMINA BEAUTY WORLD — layout data and terrain maths.
 *
 * Everything here is deterministic (seeded), so the same world is built on
 * every visit and KOL positions placed on it later stay fixed.
 * World units: x to the right, z towards the viewer, y up. The town sits
 * roughly in x ∈ [-70, 70], z ∈ [-45, 45]; hills rise behind it (z < -40).
 */

export type V2 = [number, number];

export function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------------- River ---------------- */

export const RIVER: V2[] = [
  [-112, 10], [-92, 12], [-74, 15], [-60, 19], [-49, 25], [-40, 33],
  [-35, 43], [-34, 55], [-38, 68], [-44, 84],
];
export const RIVER_HALF = 5.4;
export const WATER_Y = -0.62;

/* ---------------- Plaza + roads ---------------- */

export const PLAZA = { x: 8, z: -1, rx: 15.5, rz: 11 };
/** Rotation of the LUMINA arch around y (radians). */
export const ARCH_ROTATION = -0.12;

function ellipse(cx: number, cz: number, rx: number, rz: number, count: number): V2[] {
  const points: V2[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    points.push([cx + Math.cos(angle) * rx, cz + Math.sin(angle) * rz]);
  }
  return points;
}

export type RoadDef = { points: V2[]; width: number; closed?: boolean; lamps?: boolean };

export const ROADS: RoadDef[] = [
  // Ring road around the LUMINA plaza.
  { points: ellipse(PLAZA.x, PLAZA.z, PLAZA.rx, PLAZA.rz, 18), width: 3.5, closed: true, lamps: true },
  // West main road.
  { points: [[-7.4, -0.6], [-20, 1], [-34, -1], [-48, 3], [-64, 5], [-84, 2], [-110, 4]], width: 3.2, lamps: true },
  // East main road.
  { points: [[23.4, -0.4], [36, 4], [50, 2], [64, 6], [82, 4], [110, 7]], width: 3.2, lamps: true },
  // North S-curve to the hill town.
  { points: [[8, -12], [3, -20], [-8, -26], [-7, -33], [6, -38], [26, -36], [46, -40], [66, -37], [90, -41]], width: 2.9 },
  // South-west over the bridge.
  { points: [[-3, 7.6], [-14, 14], [-28, 21], [-42, 30], [-55, 40], [-72, 53], [-90, 64]], width: 3.0, lamps: true },
  // South.
  { points: [[9, 10], [8, 20], [14, 30], [24, 37], [30, 48], [28, 64], [24, 84]], width: 2.8 },
  // North-west loop.
  { points: [[-34, -1], [-36, -10], [-44, -17], [-58, -19], [-78, -15], [-100, -18]], width: 2.6 },
  // North-east.
  { points: [[36, 4], [40, -8], [47, -18], [60, -22], [80, -24], [104, -21]], width: 2.6 },
  // South-east loop.
  { points: [[24, 37], [40, 31], [52, 20], [56, 10], [50, 2]], width: 2.6 },
  // Hill-town link.
  { points: [[-8, -26], [-22, -28], [-34, -24], [-44, -17]], width: 2.4 },
];

/* ---------------- Spatial index for distance queries ---------------- */

type Sample = { x: number; z: number; half: number };

/** Points along curves, hashed into a grid, for fast "distance to road/river" queries. */
export class CurveIndex {
  private readonly cell: number;
  private readonly grid = new Map<number, Sample[]>();

  constructor(cell = 6) {
    this.cell = cell;
  }

  private key(cx: number, cz: number) {
    return (cx + 1000) * 4096 + (cz + 1000);
  }

  add(x: number, z: number, half: number) {
    const key = this.key(Math.floor(x / this.cell), Math.floor(z / this.cell));
    const bucket = this.grid.get(key);
    const sample = { x, z, half };
    if (bucket) bucket.push(sample);
    else this.grid.set(key, [sample]);
  }

  /** Distance from (x, z) to the nearest curve edge (negative = on the curve). Infinity if far. */
  clearance(x: number, z: number) {
    const cx = Math.floor(x / this.cell);
    const cz = Math.floor(z / this.cell);
    let best = Number.POSITIVE_INFINITY;
    for (let ox = -1; ox <= 1; ox += 1) {
      for (let oz = -1; oz <= 1; oz += 1) {
        const bucket = this.grid.get(this.key(cx + ox, cz + oz));
        if (!bucket) continue;
        for (const sample of bucket) {
          const distance = Math.hypot(sample.x - x, sample.z - z) - sample.half;
          if (distance < best) best = distance;
        }
      }
    }
    return best;
  }
}

/** Evenly spaced points along a centripetal Catmull-Rom spline in the xz plane. */
export function sampleCurve(points: V2[], closed: boolean, spacing: number): V2[] {
  const n = points.length;
  const get = (i: number): V2 => {
    if (closed) return points[((i % n) + n) % n];
    return points[clamp(i, 0, n - 1)];
  };
  const dense: V2[] = [];
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i += 1) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    // Centripetal Catmull-Rom.
    const d01 = Math.max(1e-4, Math.sqrt(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])));
    const d12 = Math.max(1e-4, Math.sqrt(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
    const d23 = Math.max(1e-4, Math.sqrt(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])));
    const steps = 24;
    for (let s = 0; s < steps; s += 1) {
      const u = s / steps;
      const point: V2 = [0, 0];
      for (let axis = 0; axis < 2; axis += 1) {
        let t1 = (p1[axis] - p0[axis]) / d01 - (p2[axis] - p0[axis]) / (d01 + d12) + (p2[axis] - p1[axis]) / d12;
        let t2 = (p2[axis] - p1[axis]) / d12 - (p3[axis] - p1[axis]) / (d12 + d23) + (p3[axis] - p2[axis]) / d23;
        t1 *= d12;
        t2 *= d12;
        const c0 = p1[axis];
        const c1 = t1;
        const c2 = -3 * p1[axis] + 3 * p2[axis] - 2 * t1 - t2;
        const c3 = 2 * p1[axis] - 2 * p2[axis] + t1 + t2;
        point[axis] = c0 + c1 * u + c2 * u * u + c3 * u * u * u;
      }
      dense.push(point);
    }
  }
  if (!closed) dense.push(points[n - 1]);
  else dense.push(dense[0]);

  // Resample evenly by arc length.
  const lengths = [0];
  for (let i = 1; i < dense.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const total = lengths[lengths.length - 1];
  const count = Math.max(2, Math.round(total / spacing));
  const result: V2[] = [];
  let j = 1;
  for (let i = 0; i <= count; i += 1) {
    const target = (i / count) * total;
    while (j < lengths.length - 1 && lengths[j] < target) j += 1;
    const span = lengths[j] - lengths[j - 1] || 1;
    const t = clamp((target - lengths[j - 1]) / span, 0, 1);
    result.push([mix(dense[j - 1][0], dense[j][0], t), mix(dense[j - 1][1], dense[j][1], t)]);
  }
  return result;
}

/* ---------------- Terrain ---------------- */

type Hill = [x: number, z: number, rx: number, rz: number, height: number];

const HILLS: Hill[] = [
  // Back hills (the large central one sits behind the arch, as in the reference).
  [12, -68, 22, 13, 16],
  [-34, -64, 18, 11, 11],
  [-72, -58, 18, 11, 10],
  [52, -64, 20, 11, 12],
  [90, -56, 17, 11, 9],
  [-6, -80, 20, 9, 8],
  [74, -82, 20, 9, 9],
  [-54, -82, 20, 9, 8],

  // Rolling foothills between the town and the back hills.
  [-58, -46, 11, 7, 4.5],
  [-20, -48, 12, 7, 5],
  [28, -47, 11, 7, 4],
  [70, -45, 12, 7, 4.5],
  [-92, -44, 10, 7, 4],
  // Gentle rises around the town edge.
  [-90, -22, 16, 18, 5],
  [100, 12, 14, 24, 5],
  [-82, 52, 24, 12, 5.5],
  [48, 70, 26, 10, 4],
  [-6, 74, 20, 9, 3.5],
  [78, 50, 16, 10, 3],
];

export type WorldIndex = {
  roads: CurveIndex;
  river: CurveIndex;
  roadSamples: { points: V2[]; def: RoadDef }[];
  riverSamples: V2[];
};

export function buildIndex(): WorldIndex {
  const roads = new CurveIndex(6);
  const roadSamples = ROADS.map((def) => {
    const points = sampleCurve(def.points, Boolean(def.closed), 0.7);
    for (const [x, z] of points) roads.add(x, z, def.width / 2);
    return { points, def };
  });
  const river = new CurveIndex(8);
  const riverSamples = sampleCurve(RIVER, false, 0.8);
  for (const [x, z] of riverSamples) river.add(x, z, RIVER_HALF);
  return { roads, river, roadSamples, riverSamples };
}

/** Height of the ground (without roads) at (x, z). */
export function groundHeight(index: WorldIndex, x: number, z: number) {
  let h = 0.32 * Math.sin(x * 0.085 + 1.3) * Math.cos(z * 0.1 - 0.4)
    + 0.22 * Math.sin(x * 0.045 - z * 0.06 + 2);

  for (const [hx, hz, rx, rz, height] of HILLS) {
    const dx = (x - hx) / rx;
    const dz = (z - hz) / rz;
    const d2 = dx * dx + dz * dz;
    if (d2 < 9) h += height * Math.exp(-d2);
  }

  // Continuous ridge of rolling hills behind the town.
  // A band of rolling hills behind the town that drops away again behind the crest,
  // so the hill tops read as silhouettes against the sky (the page gradient).
  const back = smoothstep(-44, -64, z) * (1 - smoothstep(-74, -92, z));
  if (back > 0) {
    const wave = 0.5 + 0.5 * Math.sin(x * 0.065 + 0.7) * Math.cos(x * 0.023 - 1.1);
    h += back * (3 + 9 * wave + 2 * Math.sin(x * 0.17 + 2.1));
  }

  // Keep the town gently rolling but walkable.
  const townE = (x / 72) ** 2 + ((z - 4) / 38) ** 2;
  const town = 1 - smoothstep(0.65, 1.2, townE);
  h = mix(h, h * 0.22, town);

  // Flat plaza for the arch.
  const plazaE = ((x - PLAZA.x) / (PLAZA.rx + 5)) ** 2 + ((z - PLAZA.z) / (PLAZA.rz + 5)) ** 2;
  h *= smoothstep(0.75, 1.35, plazaE);

  // River bed.
  const riverD = index.river.clearance(x, z) + RIVER_HALF;
  if (riverD < RIVER_HALF + 5) {
    const carve = 1 - smoothstep(RIVER_HALF - 1.5, RIVER_HALF + 3.6, riverD);
    h = mix(h, -1.7, carve);
  }
  return h;
}

/** Height of a road surface at (x, z): ground, raised into a bridge deck over the river. */
export function roadHeight(index: WorldIndex, x: number, z: number) {
  const ground = groundHeight(index, x, z);
  const riverD = index.river.clearance(x, z) + RIVER_HALF;
  const span = RIVER_HALF + 3.4;
  if (riverD < span) {
    const t = riverD / span;
    const deck = 0.55 + 0.95 * (1 - t * t);
    return { y: Math.max(ground, deck), bridge: riverD < RIVER_HALF + 2.2 };
  }
  return { y: ground, bridge: false };
}

/** Rectangle covered by the terrain mesh. */
export const TERRAIN = { cx: 0, cz: -6, width: 260, depth: 182 };
