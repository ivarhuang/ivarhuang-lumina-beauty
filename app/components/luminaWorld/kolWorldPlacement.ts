/**
 * Fixed world positions for KOLs in LUMINA BEAUTY WORLD.
 *
 * - Every KOL gets candidate spots from a hash of its own id (seeded random),
 *   so a KOL's spot never depends on random state shared with others.
 * - KOLs are placed in list order and keep a minimum spacing from the ones
 *   before them. New KOLs appended to the list never move existing ones.
 * - Spots are on walkable ground: beside roads, on the plaza, on grass and
 *   around buildings; never inside a building, in the river or off the map.
 */

import { PLAZA, clamp, groundHeight, type WorldIndex } from "./worldLayout";

export type Footprint = { x: number; z: number; r: number };
export type KolSpot = { x: number; y: number; z: number };

/** Minimum distance between two KOLs (world units). Relaxed only when a spot can't be found. */
const MIN_SPACING = 2.3;
const RELAXED_SPACING = 1.25;
const ATTEMPTS = 48;

// Walkable town area (an ellipse, so the edges of the map stay clear).
const AREA = { cx: 0, cz: 2, rx: 84, rz: 44 };

function hash32(text: string, salt: number) {
  let h = 0x811c9dc5 ^ salt;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

export function placeKolsInWorld(
  ids: string[],
  index: WorldIndex,
  buildings: Footprint[],
): Map<string, KolSpot> {
  const cell = 6;
  const key = (cx: number, cz: number) => (cx + 500) * 2048 + (cz + 500);

  const buildingGrid = new Map<number, Footprint[]>();
  for (const building of buildings) {
    const k = key(Math.floor(building.x / cell), Math.floor(building.z / cell));
    const bucket = buildingGrid.get(k);
    if (bucket) bucket.push(building);
    else buildingGrid.set(k, [building]);
  }
  const insideBuilding = (x: number, z: number) => {
    const cx = Math.floor(x / cell);
    const cz = Math.floor(z / cell);
    for (let ox = -1; ox <= 1; ox += 1) {
      for (let oz = -1; oz <= 1; oz += 1) {
        for (const b of buildingGrid.get(key(cx + ox, cz + oz)) ?? []) {
          if (Math.hypot(b.x - x, b.z - z) < b.r + 0.6) return true;
        }
      }
    }
    return false;
  };

  const placedGrid = new Map<number, KolSpot[]>();
  const tooClose = (x: number, z: number, spacing: number) => {
    const cx = Math.floor(x / cell);
    const cz = Math.floor(z / cell);
    for (let ox = -1; ox <= 1; ox += 1) {
      for (let oz = -1; oz <= 1; oz += 1) {
        for (const p of placedGrid.get(key(cx + ox, cz + oz)) ?? []) {
          if (Math.hypot(p.x - x, p.z - z) < spacing) return true;
        }
      }
    }
    return false;
  };

  const walkable = (x: number, z: number) => {
    if (((x - AREA.cx) / AREA.rx) ** 2 + ((z - AREA.cz) / AREA.rz) ** 2 > 1) return false;
    if (index.river.clearance(x, z) < 1.4) return false;
    // Keep the middle of roads clear; road edges are fine.
    if (index.roads.clearance(x, z) < -0.9) return false;
    // The arch itself (the plaza around it is walkable).
    if (((x - PLAZA.x) / 12.5) ** 2 + ((z - PLAZA.z + 0.6) / 8.5) ** 2 < 1) return false;
    if (insideBuilding(x, z)) return false;
    return true;
  };

  const result = new Map<string, KolSpot>();
  for (const id of ids) {
    if (result.has(id)) continue;
    let spot: KolSpot | null = null;
    let fallback: KolSpot | null = null;
    for (let attempt = 0; attempt < ATTEMPTS && !spot; attempt += 1) {
      const u = hash32(id, attempt * 2 + 1) / 4294967296;
      const v = hash32(id, attempt * 2 + 2) / 4294967296;
      // Uniform point in the ellipse.
      const radius = Math.sqrt(u);
      const angle = v * Math.PI * 2;
      const x = AREA.cx + Math.cos(angle) * radius * AREA.rx;
      const z = AREA.cz + Math.sin(angle) * radius * AREA.rz;
      if (!walkable(x, z)) continue;
      const y = groundHeight(index, x, z);
      if (!tooClose(x, z, MIN_SPACING)) spot = { x, y, z };
      else if (!fallback && !tooClose(x, z, RELAXED_SPACING)) fallback = { x, y, z };
    }
    let chosen = spot ?? fallback;
    // Very crowded worlds: any walkable spot rather than none.
    for (let attempt = ATTEMPTS; !chosen && attempt < ATTEMPTS + 400; attempt += 1) {
      const u = hash32(id, attempt * 2 + 1) / 4294967296;
      const v = hash32(id, attempt * 2 + 2) / 4294967296;
      const x = AREA.cx + Math.cos(v * Math.PI * 2) * Math.sqrt(u) * AREA.rx;
      const z = AREA.cz + Math.sin(v * Math.PI * 2) * Math.sqrt(u) * AREA.rz;
      if (walkable(x, z)) chosen = { x, y: groundHeight(index, x, z), z };
    }
    if (!chosen) continue;
    chosen.y = clamp(chosen.y, -0.2, 30);
    result.set(id, chosen);
    const k = key(Math.floor(chosen.x / cell), Math.floor(chosen.z / cell));
    const bucket = placedGrid.get(k);
    if (bucket) bucket.push(chosen);
    else placedGrid.set(k, [chosen]);
  }
  return result;
}
