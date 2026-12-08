/*
 * KOL display placement on the EXPERIENCE globe.
 *
 * KOLs only carry a country code. Each KOL gets a stable, seeded pseudo-random
 * display point inside that country's land borders (Natural Earth 1:50m via
 * world-atlas), spread with best-candidate sampling (a Poisson-disk style
 * algorithm): every new point is the candidate farthest from the points already
 * placed, so points stay evenly separated for any count. Points are display
 * positions only, never a KOL's real location.
 */
import { geoBounds } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { feature } from "topojson-client";

export type CountryInfo = {
  /** ISO 3166-1 numeric id used by Natural Earth / world-atlas. */
  isoNumeric: string;
  label: string;
};

/**
 * Countries the globe can place KOLs in, keyed by ISO 3166-1 alpha-2.
 * Adding a KOL with one of these codes needs no code change; a new country
 * only needs one line here.
 */
export const COUNTRIES: Record<string, CountryInfo> = {
  TW: { isoNumeric: "158", label: "TAIWAN" },
  CN: { isoNumeric: "156", label: "CHINA" },
  JP: { isoNumeric: "392", label: "JAPAN" },
  KR: { isoNumeric: "410", label: "KOREA" },
  HK: { isoNumeric: "344", label: "HONG KONG" },
  MO: { isoNumeric: "446", label: "MACAU" },
  VN: { isoNumeric: "704", label: "VIETNAM" },
  TH: { isoNumeric: "764", label: "THAILAND" },
  MY: { isoNumeric: "458", label: "MALAYSIA" },
  SG: { isoNumeric: "702", label: "SINGAPORE" },
  ID: { isoNumeric: "360", label: "INDONESIA" },
  PH: { isoNumeric: "608", label: "PHILIPPINES" },
  MM: { isoNumeric: "104", label: "MYANMAR" },
  KH: { isoNumeric: "116", label: "CAMBODIA" },
  LA: { isoNumeric: "418", label: "LAOS" },
  BN: { isoNumeric: "096", label: "BRUNEI" },
  TL: { isoNumeric: "626", label: "TIMOR-LESTE" },
};

export const countryLabel = (code: string) => COUNTRIES[code]?.label ?? code;

export type LatLon = { latitude: number; longitude: number };

type CountryFeature = Feature<Geometry>;

let featuresPromise: Promise<Map<string, CountryFeature>> | null = null;

/** Lazily loads country borders (kept out of the initial bundle). */
export function loadCountryFeatures() {
  featuresPromise ??= import("world-atlas/countries-50m.json").then((module) => {
    const topology = (module.default ?? module) as unknown as {
      objects: { countries: object };
    };
    const collection = feature(
      topology as never,
      topology.objects.countries as never,
    ) as unknown as { features: CountryFeature[] };
    const byId = new Map<string, CountryFeature>();
    for (const item of collection.features) byId.set(String(item.id), item);
    return byId;
  });
  return featuresPromise;
}

/** Small, fast seeded PRNG (mulberry32). */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const PLACEMENT_SEED = "lumina-experience-v1";
const CANDIDATES_PER_POINT = 14;
const MAX_TRIES_PER_CANDIDATE = 400;

type Ring = { points: Float64Array; minX: number; maxX: number; minY: number; maxY: number };
type Polygon = Ring[]; // first ring = outer border, rest = holes

/** Flattens a (Multi)Polygon into rings with bounding boxes for fast tests. */
function toPolygons(geometry: Geometry): Polygon[] {
  const coordinates =
    geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
  return coordinates.map((polygon) =>
    polygon.map((ring) => {
      const points = new Float64Array(ring.length * 2);
      let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
      ring.forEach(([x, y], index) => {
        points[index * 2] = x;
        points[index * 2 + 1] = y;
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      });
      return { points, minX, maxX, minY, maxY };
    }),
  );
}

function inRing(ring: Ring, x: number, y: number) {
  if (x < ring.minX || x > ring.maxX || y < ring.minY || y > ring.maxY) return false;
  const { points } = ring;
  const count = points.length / 2;
  let inside = false;
  for (let i = 0, j = count - 1; i < count; j = i, i += 1) {
    const xi = points[i * 2]; const yi = points[i * 2 + 1];
    const xj = points[j * 2]; const yj = points[j * 2 + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Point-in-country test on longitude/latitude. Country borders here are made of
 * short segments and none of the supported countries cross the antimeridian,
 * so a planar even-odd test matches the spherical one and is far faster.
 */
function containsPoint(polygons: Polygon[], longitude: number, latitude: number) {
  for (const [outer, ...holes] of polygons) {
    if (!inRing(outer, longitude, latitude)) continue;
    if (holes.some((hole) => inRing(hole, longitude, latitude))) continue;
    return true;
  }
  return false;
}

/**
 * Places `count` points inside the country. Point i only depends on points
 * 0..i-1, so appending KOLs never moves existing ones.
 */
export function placePointsInCountry(
  countryFeature: CountryFeature,
  countryCode: string,
  count: number,
): LatLon[] {
  const random = mulberry32(hashString(`${PLACEMENT_SEED}:${countryCode}`));
  const polygons = toPolygons(countryFeature.geometry);
  const [[west, south], [east, north]] = geoBounds(countryFeature as never);
  const lonSpan = east >= west ? east - west : east + 360 - west;
  const sinSouth = Math.sin((south * Math.PI) / 180);
  const sinNorth = Math.sin((north * Math.PI) / 180);

  // Uniform on the sphere inside the bounding box, then rejected to the land
  // polygon, so no point lands in the sea or in a neighbouring country.
  const sampleInCountry = (): [number, number] | null => {
    for (let tries = 0; tries < MAX_TRIES_PER_CANDIDATE; tries += 1) {
      let longitude = west + random() * lonSpan;
      if (longitude > 180) longitude -= 360;
      const latitude =
        (Math.asin(sinSouth + random() * (sinNorth - sinSouth)) * 180) / Math.PI;
      if (containsPoint(polygons, longitude, latitude)) return [longitude, latitude];
    }
    return null;
  };

  // Unit vectors; squared chord length orders points like great-circle distance.
  const toVector = ([longitude, latitude]: [number, number]) => {
    const lat = (latitude * Math.PI) / 180;
    const lon = (longitude * Math.PI) / 180;
    return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
  };

  const placed: Array<[number, number]> = [];
  const vectors: number[][] = [];
  for (let index = 0; index < count; index += 1) {
    let best: [number, number] | null = null;
    let bestVector: number[] | null = null;
    let bestDistance = -1;
    for (let candidateIndex = 0; candidateIndex < CANDIDATES_PER_POINT; candidateIndex += 1) {
      const candidate = sampleInCountry();
      if (!candidate) continue;
      const vector = toVector(candidate);
      let nearest = Number.POSITIVE_INFINITY;
      for (const other of vectors) {
        const dx = vector[0] - other[0];
        const dy = vector[1] - other[1];
        const dz = vector[2] - other[2];
        const distance = dx * dx + dy * dy + dz * dz;
        if (distance < nearest) nearest = distance;
      }
      if (nearest > bestDistance) {
        bestDistance = nearest;
        best = candidate;
        bestVector = vector;
      }
    }
    if (!best || !bestVector) break;
    placed.push(best);
    vectors.push(bestVector);
  }
  return placed.map(([longitude, latitude]) => ({ latitude, longitude }));
}

/** Places every KOL of every country; returns positions keyed by KOL id. */
export async function placeKols(
  kols: Array<{ id: string; region: string }>,
): Promise<Map<string, LatLon>> {
  const features = await loadCountryFeatures();
  const byCountry = new Map<string, string[]>();
  for (const kol of kols) {
    const ids = byCountry.get(kol.region) ?? [];
    ids.push(kol.id);
    byCountry.set(kol.region, ids);
  }
  const result = new Map<string, LatLon>();
  for (const [code, ids] of byCountry) {
    const info = COUNTRIES[code];
    const countryFeature = info ? features.get(info.isoNumeric) : undefined;
    if (!countryFeature) {
      console.warn(`[experience] No border data for country "${code}"; its KOLs are not shown on the globe.`);
      continue;
    }
    const points = placePointsInCountry(countryFeature, code, ids.length);
    ids.forEach((id, index) => {
      const point = points[index];
      if (point) result.set(id, point);
    });
  }
  return result;
}

/** Border rings ([longitude, latitude] lists) of a country, for drawing its outline. */
export async function loadCountryRings(code: string): Promise<Array<Array<[number, number]>>> {
  const info = COUNTRIES[code];
  if (!info) return [];
  const countryFeature = (await loadCountryFeatures()).get(info.isoNumeric);
  const geometry = countryFeature?.geometry;
  if (!geometry) return [];
  const polygons =
    geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
  return polygons.flatMap((polygon) =>
    polygon.map((ring) => ring.map(([longitude, latitude]) => [longitude, latitude] as [number, number])),
  );
}
