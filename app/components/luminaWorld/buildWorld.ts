/**
 * LUMINA BEAUTY WORLD — procedural Three.js miniature world.
 *
 * All terrain, roads, river, buildings, trees and the LUMINA arch are real 3D
 * geometry built in code (no images, no GLB). Repeated parts (building
 * pieces, trees, lamps, cars, cloud puffs) are drawn with InstancedMesh and
 * shared geometry/materials.
 *
 * This module is loaded with a dynamic import only when the EXPERIENCE
 * section approaches the viewport, so it never delays the homepage intro.
 */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ARCH_ROTATION,
  PLAZA,
  RIVER_HALF,
  TERRAIN,
  WATER_Y,
  buildIndex,
  clamp,
  groundHeight,
  mix,
  mulberry32,
  roadHeight,
  smoothstep,
  type V2,
  type WorldIndex,
} from "./worldLayout";
import { placeKolsInWorld, type Footprint } from "./kolWorldPlacement";

export type WorldOptions = { mobile: boolean };

export type WorldHandle = {
  canvas: HTMLCanvasElement;
  setSize: (width: number, height: number) => void;
  /** Advance animation and render one frame. */
  frame: (dt: number) => void;
  zoomBy: (factor: number) => void;
  resetView: () => void;
  dispose: () => void;
  /** Fixed, seeded world positions for KOLs (no scene rebuild). */
  setKols: (ids: string[]) => Map<string, THREE.Vector3>;
  /** Screen position (CSS px inside the canvas) of a world point; null when off screen. */
  project: (point: THREE.Vector3) => { x: number; y: number } | null;
  /** Ground height (plus pin lift) at (x, z). */
  heightAt: (x: number, z: number) => number;
  /** Smoothly move the view to centre on (x, z), optionally zooming. */
  focus: (x: number, z: number, zoom?: number) => void;
  /** Current zoom (1 = starting view). */
  getZoom: () => number;
  /**
   * On-screen size (CSS px, at the current zoom) of a group of world points,
   * and the smallest on-screen distance between two of them. Ignores clipping.
   */
  measure: (points: THREE.Vector3[]) => { width: number; height: number; minSpacing: number };
  /** Zoom range allowed by the controls. */
  zoomLimits: () => { min: number; max: number };
  /** World point on the ground under a canvas position (CSS px), or null. */
  groundPointAt: (x: number, y: number) => THREE.Vector3 | null;
};

/* ---------------- Palette (from the reference art) ---------------- */

const C = {
  sand: new THREE.Color("#f1d8d0"),
  sandLight: new THREE.Color("#f6e2dc"),
  khaki: new THREE.Color("#dccab0"),
  hillTop: new THREE.Color("#ecd6cf"),
  olive: new THREE.Color("#c9c08f"),
  bank: new THREE.Color("#f7e6da"),
  fog: new THREE.Color("#f6d5e6"),
  road: "#fdeef3",
  roadSkirt: "#e9b3c6",
  water: "#9ea9ee",
  arch: "#f59fba",
  archShade: "#ea86a5",
  doorGlow: "#ffd383",
  plaza: "#fadbe6",
  plinth: "#f7c8d8",
};

const WALLS = ["#fad3df", "#f7c3d4", "#e8d7f7", "#fcf0f4", "#f9d9cf", "#f4c9e1", "#fbe3ea"];
const ROOFS = ["#f290b1", "#b9a3ee", "#a6e2d3", "#f6abc6", "#cab6f4", "#ee84a8", "#f4b8cf"];
const LEAVES = ["#aabf6c", "#b7c878", "#9fb466", "#c2cd82", "#b0c36f"];
const BLOSSOM = ["#f9c0d7", "#f6adca", "#fbd3e3", "#f7b6cf"];
const CARS = ["#ffffff", "#ffd36b", "#ffa45c", "#f7a8c4", "#c6b5f5", "#ffffff"];

/* ---------------- Small helpers ---------------- */

function radialTexture(inner: string, outer: string, size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function roadTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const context = canvas.getContext("2d")!;
  context.fillStyle = C.road;
  context.fillRect(0, 0, 64, 128);
  // Soft lighter edges, like the reference's raised white kerbs.
  const edge = context.createLinearGradient(0, 0, 64, 0);
  edge.addColorStop(0, "rgba(255,255,255,1)");
  edge.addColorStop(0.1, "rgba(255,255,255,0.9)");
  edge.addColorStop(0.16, "rgba(255,255,255,0)");
  edge.addColorStop(0.84, "rgba(255,255,255,0)");
  edge.addColorStop(0.9, "rgba(255,255,255,0.9)");
  edge.addColorStop(1, "rgba(255,255,255,1)");
  context.fillStyle = edge;
  context.fillRect(0, 0, 64, 128);
  // Faint dashed centre line.
  context.fillStyle = "rgba(255,255,255,0.55)";
  context.fillRect(30, 10, 4, 44);
  context.fillRect(30, 74, 4, 44);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function waterTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, 128, 256);
  const random = mulberry32(77);
  for (let i = 0; i < 70; i += 1) {
    const x = random() * 128;
    const y = random() * 256;
    const w = 10 + random() * 30;
    context.fillStyle = `rgba(235,240,255,${0.5 + random() * 0.5})`;
    context.beginPath();
    context.ellipse(x, y, w / 2, 1.2, 0, 0, Math.PI * 2);
    context.fill();
  }
  // Slight darkening so the streaks read as highlights.
  context.globalCompositeOperation = "multiply";
  context.fillStyle = "#e2e6fb";
  context.fillRect(0, 0, 128, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function signTexture(text: string, background: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const context = canvas.getContext("2d")!;
  context.fillStyle = background;
  context.beginPath();
  context.roundRect(0, 0, 256, 64, 18);
  context.fill();
  context.fillStyle = "#ffffff";
  context.font = "800 40px 'Arial Rounded MT Bold', 'Helvetica Neue', Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 128, 35);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/* ---------------- Instance batching ---------------- */

type BatchEntry = {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  matrices: THREE.Matrix4[];
  colors: THREE.Color[];
  castShadow: boolean;
  receiveShadow: boolean;
};

class Batcher {
  private readonly entries = new Map<string, BatchEntry>();

  add(
    key: string,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    matrix: THREE.Matrix4,
    color: THREE.ColorRepresentation = "#ffffff",
    shadows: { cast?: boolean; receive?: boolean } = {},
  ) {
    let entry = this.entries.get(key);
    if (!entry) {
      entry = {
        geometry,
        material,
        matrices: [],
        colors: [],
        castShadow: shadows.cast ?? true,
        receiveShadow: shadows.receive ?? true,
      };
      this.entries.set(key, entry);
    }
    entry.matrices.push(matrix.clone());
    entry.colors.push(new THREE.Color(color));
  }

  build(parent: THREE.Object3D) {
    for (const entry of this.entries.values()) {
      const mesh = new THREE.InstancedMesh(entry.geometry, entry.material, entry.matrices.length);
      entry.matrices.forEach((matrix, index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, entry.colors[index]);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = entry.castShadow;
      mesh.receiveShadow = entry.receiveShadow;
      mesh.computeBoundingSphere();
      parent.add(mesh);
    }
  }
}

/* ---------------- The world ---------------- */

export function buildWorld(host: HTMLElement, options: WorldOptions): WorldHandle {
  const { mobile } = options;
  const index: WorldIndex = buildIndex();
  const random = mulberry32(20261209);
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  /* Renderer */
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  // Phones fill far fewer pixels at 1.25x; the soft pastel scene hides the difference.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Nothing that casts a shadow ever moves and the sun is fixed in world space,
  // so the shadow map is drawn once instead of on every frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.fog, 235, 370);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment();
  const envTexture = pmrem.fromScene(environment, 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.28;
  environment.dispose();
  pmrem.dispose();
  track(envTexture);

  /* Lights: soft sky fill + warm sun with soft shadows */
  const hemisphere = new THREE.HemisphereLight("#fff0f7", "#d9a99f", 0.8);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight("#fff1e6", 3.1);
  sun.position.set(-96, 78, 34);
  sun.target.position.set(0, 0, -6);
  sun.castShadow = true;
  const shadowSize = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const shadowCamera = sun.shadow.camera;
  shadowCamera.left = -112;
  shadowCamera.right = 112;
  shadowCamera.top = 100;
  shadowCamera.bottom = -100;
  shadowCamera.near = 20;
  shadowCamera.far = 280;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = mobile ? 2 : 4;
  scene.add(sun, sun.target);

  /* Shared geometry */
  const geo = {
    box: track(new RoundedBoxGeometry(1, 1, 1, 3, 0.14)),
    softBox: track(new RoundedBoxGeometry(1, 1, 1, 4, 0.3)),
    pyramid: track(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0)),
    cylinder: track(new THREE.CylinderGeometry(0.5, 0.5, 1, 14)),
    sphere: track(new THREE.SphereGeometry(0.5, mobile ? 14 : 20, mobile ? 10 : 14)),
    cone: track(new THREE.ConeGeometry(0.5, 1, 18).translate(0, 0.5, 0)),
    flare: track(new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.78, 0),
        new THREE.Vector2(0.7, 0.1),
        new THREE.Vector2(0.52, 0.32),
        new THREE.Vector2(0.3, 0.62),
        new THREE.Vector2(0.12, 0.88),
        new THREE.Vector2(0, 1),
      ],
      4,
      Math.PI / 4,
    )),
    disc: track(new THREE.CylinderGeometry(0.5, 0.5, 1, 28).rotateX(Math.PI / 2)),
    flat: track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
  };
  geo.flare.computeVertexNormals();

  /* Shared materials (instance colours multiply the white base colour) */
  const mat = {
    matte: track(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78, metalness: 0 })),
    satin: track(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5, metalness: 0 })),
    window: track(new THREE.MeshStandardMaterial({
      color: "#e4eeff", emissive: "#a9c0ff", emissiveIntensity: 0.28, roughness: 0.18, metalness: 0.05,
    })),
    lit: track(new THREE.MeshStandardMaterial({
      color: "#ffe9b8", emissive: "#ffc56a", emissiveIntensity: 1.15, roughness: 0.4,
    })),
    leaf: track(new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.88 })),
    trunk: track(new THREE.MeshStandardMaterial({ color: "#9c6e5c", roughness: 0.9 })),
    cloud: track(new THREE.MeshStandardMaterial({
      color: "#ffffff", emissive: "#ffe6f1", emissiveIntensity: 0.42, roughness: 1,
    })),
    blob: track(new THREE.MeshBasicMaterial({
      color: "#8f5876",
      map: track(radialTexture("rgba(255,255,255,1)", "rgba(255,255,255,0)")),
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })),
  };

  const batch = new Batcher();
  const m4 = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);

  /** World matrix for a part placed in a building's local frame. */
  const partMatrix = (
    base: THREE.Matrix4,
    x: number, y: number, z: number,
    sx: number, sy: number, sz: number,
    rotationY = 0,
  ) => {
    position.set(x, y, z);
    quaternion.setFromAxisAngle(yAxis, rotationY);
    scale.set(sx, sy, sz);
    local.compose(position, quaternion, scale);
    return m4.multiplyMatrices(base, local);
  };

  const baseMatrix = (x: number, y: number, z: number, rotationY: number) => {
    position.set(x, y, z);
    quaternion.setFromAxisAngle(yAxis, rotationY);
    scale.set(1, 1, 1);
    return new THREE.Matrix4().compose(position, quaternion, scale);
  };

  const blobShadow = (x: number, z: number, radius: number, strength = 1) => {
    const y = groundHeight(index, x, z) + 0.05;
    position.set(x, y, z);
    quaternion.identity();
    scale.set(radius * 2, 1, radius * 2);
    m4.compose(position, quaternion, scale);
    const shade = new THREE.Color().setScalar(clamp(strength, 0, 1));
    batch.add("blob", geo.flat, mat.blob, m4, shade, { cast: false, receive: false });
  };

  /* ---------- Occupancy (buildings, trees, landmarks) ---------- */
  const occupied: Footprint[] = [];
  const occGrid = new Map<number, Footprint[]>();
  const OCC_CELL = 8;
  const occKey = (cx: number, cz: number) => (cx + 500) * 2048 + (cz + 500);
  const occupy = (x: number, z: number, r: number) => {
    const footprint = { x, z, r };
    occupied.push(footprint);
    const key = occKey(Math.floor(x / OCC_CELL), Math.floor(z / OCC_CELL));
    const bucket = occGrid.get(key);
    if (bucket) bucket.push(footprint);
    else occGrid.set(key, [footprint]);
  };
  const isFree = (x: number, z: number, r: number) => {
    const cx = Math.floor(x / OCC_CELL);
    const cz = Math.floor(z / OCC_CELL);
    for (let ox = -2; ox <= 2; ox += 1) {
      for (let oz = -2; oz <= 2; oz += 1) {
        const bucket = occGrid.get(occKey(cx + ox, cz + oz));
        if (!bucket) continue;
        for (const other of bucket) {
          if (Math.hypot(other.x - x, other.z - z) < other.r + r) return false;
        }
      }
    }
    return true;
  };
  const buildingFootprints: Footprint[] = [];
  const inPlaza = (x: number, z: number, pad = 0) =>
    ((x - PLAZA.x) / (PLAZA.rx + pad)) ** 2 + ((z - PLAZA.z) / (PLAZA.rz + pad)) ** 2 < 1;

  /* ---------- Terrain ---------- */
  {
    const segmentsX = mobile ? 170 : 250;
    const segmentsZ = mobile ? 130 : 190;
    const geometry = new THREE.PlaneGeometry(TERRAIN.width, TERRAIN.depth, segmentsX, segmentsZ);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(TERRAIN.cx, 0, TERRAIN.cz);
    const positions = geometry.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(positions.count * 4);
    const color = new THREE.Color();
    const halfW = TERRAIN.width / 2;
    const halfD = TERRAIN.depth / 2;
    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const h = groundHeight(index, x, z);
      positions.setY(i, h);

      color.copy(C.sand);
      // Hills: khaki-olive on the slopes, paler and pinker towards the tops,
      // with soft patches so they don't read as one flat colour.
      const patch = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.19 - x * 0.05);
      color.lerp(C.khaki, smoothstep(1.0, 6.5, h) * (0.7 + 0.3 * patch));
      color.lerp(C.olive, smoothstep(2.5, 8, h) * (1 - smoothstep(9, 15, h)) * patch * 0.35);
      color.lerp(C.hillTop, smoothstep(9, 16, h) * 0.6);
      const roadNear = index.roads.clearance(x, z);
      if (roadNear < 3) color.lerp(C.sandLight, (1 - smoothstep(0, 3, roadNear)) * 0.5);
      const riverD = index.river.clearance(x, z);
      if (riverD < 6) color.lerp(C.bank, (1 - smoothstep(-1, 6, riverD)) * 0.8);
      const noise = 0.03 * Math.sin(x * 0.7 + z * 0.3) * Math.cos(z * 0.5 - x * 0.2);
      color.offsetHSL(0, 0, noise);

      // Soft fade at the edges of the terrain so it melts into the page gradient.
      const edge = Math.min(halfW - Math.abs(x - TERRAIN.cx), halfD - Math.abs(z - TERRAIN.cz));
      const alpha = smoothstep(0, 22, edge);
      colors.set([color.r, color.g, color.b, alpha], i * 4);
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
    });
    const terrain = new THREE.Mesh(track(geometry), track(material));
    terrain.receiveShadow = true;
    terrain.renderOrder = -1;
    scene.add(terrain);
  }

  /* ---------- River ---------- */
  let waterMap: THREE.Texture | null = null;
  {
    const points = index.riverSamples;
    const vertices: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let travelled = 0;
    const width = RIVER_HALF + 1.6;
    for (let i = 0; i < points.length; i += 1) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      let tx = next[0] - prev[0];
      let tz = next[1] - prev[1];
      const length = Math.hypot(tx, tz) || 1;
      tx /= length;
      tz /= length;
      const nx = -tz;
      const nz = tx;
      if (i > 0) travelled += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      const wobble = 1 + 0.08 * Math.sin(travelled * 0.08);
      vertices.push(
        points[i][0] + nx * width * wobble, WATER_Y, points[i][1] + nz * width * wobble,
        points[i][0] - nx * width * wobble, WATER_Y, points[i][1] - nz * width * wobble,
      );
      uvs.push(0, travelled / 26, 1, travelled / 26);
      if (i > 0) {
        const a = (i - 1) * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    waterMap = track(waterTexture());
    const material = new THREE.MeshPhysicalMaterial({
      color: C.water,
      map: waterMap,
      roughness: 0.14,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.9,
    });
    const water = new THREE.Mesh(track(geometry), track(material));
    water.receiveShadow = true;
    scene.add(water);
  }

  /* ---------- Roads + bridge ---------- */
  const roadMap = track(roadTexture());
  const roadMaterial = track(new THREE.MeshStandardMaterial({
    map: roadMap,
    roughness: 0.62,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  const skirtMaterial = track(new THREE.MeshStandardMaterial({ color: C.roadSkirt, roughness: 0.7, side: THREE.DoubleSide }));
  const bridgeMaterial = track(new THREE.MeshStandardMaterial({ color: "#fff6f9", roughness: 0.45 }));
  const lampSpots: { x: number; z: number; y: number }[] = [];
  const carSpots: { x: number; z: number; y: number; angle: number }[] = [];

  index.roadSamples.forEach(({ points, def }, roadIndex) => {
    const half = def.width / 2;
    const lift = 0.14 + roadIndex * 0.004;
    const top: number[] = [];
    const uv: number[] = [];
    const skirt: number[] = [];
    const topIndex: number[] = [];
    const skirtIndex: number[] = [];
    const railLeft: THREE.Vector3[][] = [];
    const railRight: THREE.Vector3[][] = [];
    let travelled = 0;
    let lampTravel = 6 + roadIndex * 3;
    let inBridge = false;

    for (let i = 0; i < points.length; i += 1) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      let tx = next[0] - prev[0];
      let tz = next[1] - prev[1];
      const length = Math.hypot(tx, tz) || 1;
      tx /= length;
      tz /= length;
      const nx = -tz;
      const nz = tx;
      const [px, pz] = points[i];
      if (i > 0) {
        const step = Math.hypot(px - points[i - 1][0], pz - points[i - 1][1]);
        travelled += step;
        lampTravel += step;
      }
      const lx = px + nx * half;
      const lz = pz + nz * half;
      const rx = px - nx * half;
      const rz = pz - nz * half;
      const centre = roadHeight(index, px, pz);
      const ly = Math.max(roadHeight(index, lx, lz).y, centre.bridge ? centre.y : -Infinity) + lift;
      const ry = Math.max(roadHeight(index, rx, rz).y, centre.bridge ? centre.y : -Infinity) + lift;
      const depth = centre.bridge ? 0.75 : 0.42;
      top.push(lx, ly, lz, rx, ry, rz);
      uv.push(0, travelled / 7, 1, travelled / 7);
      skirt.push(lx, ly, lz, lx, ly - depth, lz, rx, ry, rz, rx, ry - depth, rz);
      if (i > 0) {
        const a = (i - 1) * 2;
        topIndex.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        const s = (i - 1) * 4;
        // left skirt (faces outwards on the left), right skirt
        skirtIndex.push(s, s + 4, s + 1, s + 1, s + 4, s + 5);
        skirtIndex.push(s + 2, s + 3, s + 6, s + 3, s + 7, s + 6);
      }

      if (centre.bridge) {
        if (!inBridge) {
          railLeft.push([]);
          railRight.push([]);
          inBridge = true;
        }
        const inset = half - 0.18;
        railLeft[railLeft.length - 1].push(new THREE.Vector3(px + nx * inset, ly + 0.85, pz + nz * inset));
        railRight[railRight.length - 1].push(new THREE.Vector3(px - nx * inset, ry + 0.85, pz - nz * inset));
      } else {
        inBridge = false;
      }

      if (def.lamps && !centre.bridge && lampTravel > 15) {
        lampTravel = 0;
        const side = (i % 2 === 0 ? 1 : -1);
        const sx = px + nx * side * (half + 0.9);
        const sz = pz + nz * side * (half + 0.9);
        if (index.river.clearance(sx, sz) > 1) {
          lampSpots.push({ x: sx, z: sz, y: groundHeight(index, sx, sz) });
        }
      }
      if (!centre.bridge && i % 37 === 11 && random() < 0.5 && roadIndex !== 0) {
        const laneOffset = half * 0.45 * (random() < 0.5 ? 1 : -1);
        carSpots.push({
          x: px + nx * laneOffset,
          z: pz + nz * laneOffset,
          y: centre.y + lift,
          angle: Math.atan2(tx, tz),
        });
      }
    }

    const geometry = new THREE.BufferGeometry();
    const all = [...top, ...skirt];
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(all, 3));
    const skirtUv = new Array((skirt.length / 3) * 2).fill(0);
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute([...uv, ...skirtUv], 2));
    const offset = top.length / 3;
    geometry.setIndex([...topIndex, ...skirtIndex.map((value) => value + offset)]);
    geometry.addGroup(0, topIndex.length, 0);
    geometry.addGroup(topIndex.length, skirtIndex.length, 1);
    geometry.computeVertexNormals();
    const road = new THREE.Mesh(track(geometry), [roadMaterial, skirtMaterial]);
    road.receiveShadow = true;
    road.castShadow = false;
    scene.add(road);

    // Bridge railings: rounded rails with posts.
    for (const rail of [...railLeft, ...railRight]) {
      if (rail.length < 3) continue;
      const curve = new THREE.CatmullRomCurve3(rail);
      const tube = new THREE.Mesh(
        track(new THREE.TubeGeometry(curve, rail.length * 2, 0.13, 8, false)),
        bridgeMaterial,
      );
      tube.castShadow = true;
      scene.add(tube);
      const posts = Math.max(2, Math.round(curve.getLength() / 1.5));
      for (let p = 0; p <= posts; p += 1) {
        const point = curve.getPointAt(p / posts);
        position.set(point.x, point.y - 0.42, point.z);
        quaternion.identity();
        scale.set(0.2, 0.85, 0.2);
        m4.compose(position, quaternion, scale);
        batch.add("bridge-post", geo.cylinder, bridgeMaterial, m4);
      }
    }
  });

  /* ---------- Plaza + LUMINA arch ---------- */
  const archGroup = new THREE.Group();
  {
    const plazaMaterial = track(new THREE.MeshStandardMaterial({ color: C.plaza, roughness: 0.6 }));
    const plaza = new THREE.Mesh(track(new THREE.CylinderGeometry(1, 1, 0.32, 96)), plazaMaterial);
    plaza.scale.set(PLAZA.rx - 1.75, 1, PLAZA.rz - 1.75);
    plaza.position.set(PLAZA.x, 0.08, PLAZA.z);
    plaza.receiveShadow = true;
    scene.add(plaza);
    occupy(PLAZA.x, PLAZA.z, Math.min(PLAZA.rx, PLAZA.rz));

    archGroup.position.set(PLAZA.x, 0.24, PLAZA.z - 0.6);
    archGroup.scale.setScalar(1.18);
    archGroup.rotation.y = ARCH_ROTATION;
    scene.add(archGroup);

    const plinth = new THREE.Mesh(
      track(new RoundedBoxGeometry(19.5, 0.7, 12.5, 4, 0.32)),
      track(new THREE.MeshStandardMaterial({ color: C.plinth, roughness: 0.55 })),
    );
    plinth.position.y = 0.2;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    archGroup.add(plinth);

    const archMaterial = track(new THREE.MeshPhysicalMaterial({
      color: C.arch,
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.4,
      sheen: 0.6,
      sheenColor: new THREE.Color("#ffd6e4"),
    }));
    const ribWidth = 3.9;
    const depth = 8.2;
    const bevel = 0.65;
    const ribHeights = [8.4, 8.0, 7.7, 7.3];
    ribHeights.forEach((height, rib) => {
      const shape = new THREE.Shape();
      const r = ribWidth / 2;
      shape.moveTo(-r, 0);
      shape.lineTo(-r, height - r);
      shape.absarc(0, height - r, r, Math.PI, 0, true);
      shape.lineTo(r, 0);
      shape.lineTo(-r, 0);
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: mobile ? 5 : 8,
        curveSegments: mobile ? 18 : 28,
      });
      geometry.translate(0, 0, -depth / 2);
      const mesh = new THREE.Mesh(track(geometry), archMaterial);
      mesh.position.set(-5.85 + rib * ribWidth, 0.55, rib * 0.18);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      archGroup.add(mesh);
    });

    // Glowing arched doorways on the front face.
    const doorShape = (w: number, h: number) => {
      const shape = new THREE.Shape();
      const r = w / 2;
      shape.moveTo(-r, 0);
      shape.lineTo(-r, h - r);
      shape.absarc(0, h - r, r, Math.PI, 0, true);
      shape.lineTo(r, 0);
      shape.lineTo(-r, 0);
      return shape;
    };
    const frameMaterial = track(new THREE.MeshStandardMaterial({ color: C.archShade, roughness: 0.5 }));
    const glowMaterial = track(new THREE.MeshStandardMaterial({
      color: "#fff0c8",
      emissive: C.doorGlow,
      emissiveIntensity: 1.9,
      roughness: 0.6,
    }));
    const frameGeometry = track(new THREE.ExtrudeGeometry(doorShape(3.0, 4.0), {
      depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3, curveSegments: 20,
    }));
    const glowGeometry = track(new THREE.ExtrudeGeometry(doorShape(2.4, 3.5), {
      depth: 0.3, bevelEnabled: false, curveSegments: 20,
    }));
    const front = depth / 2 + bevel;
    [-3.9, 0, 3.9].forEach((x, door) => {
      const z = front + 0.18 * (door + 1) - 0.05;
      const frame = new THREE.Mesh(frameGeometry, frameMaterial);
      frame.position.set(x, 0.55, z - 0.12);
      archGroup.add(frame);
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      glow.position.set(x, 0.55, z + 0.08);
      archGroup.add(glow);
    });

    // "LUMINA" lettering: rounded 3D strokes (capsules + a half torus for U).
    const letterMaterial = track(new THREE.MeshStandardMaterial({
      color: "#ffffff", emissive: "#fff4f8", emissiveIntensity: 0.35, roughness: 0.35,
    }));
    const stroke = 0.27;
    const letterHeight = 1.85;
    const letters = new THREE.Group();
    const segment = (ax: number, ay: number, bx: number, by: number) => {
      // The capsule's round caps sit exactly on the stroke's end points.
      const length = Math.hypot(bx - ax, by - ay) * letterHeight;
      const capsule = track(new THREE.CapsuleGeometry(stroke, Math.max(0.01, length), 6, 14));
      const mesh = new THREE.Mesh(capsule, letterMaterial);
      mesh.position.set(((ax + bx) / 2) * letterHeight, ((ay + by) / 2) * letterHeight, 0);
      mesh.rotation.z = -Math.atan2(bx - ax, by - ay);
      mesh.castShadow = true;
      letters.add(mesh);
    };
    const halfTorus = track(new THREE.TorusGeometry(0.36 * letterHeight, stroke, 10, 24, Math.PI));
    let cursor = 0;
    const L = () => { segment(cursor, 0, cursor, 1); segment(cursor, 0, cursor + 0.52, 0); cursor += 0.86; };
    const U = () => {
      segment(cursor, 1, cursor, 0.36);
      segment(cursor + 0.72, 1, cursor + 0.72, 0.36);
      const bowl = new THREE.Mesh(halfTorus, letterMaterial);
      bowl.rotation.z = Math.PI;
      bowl.position.set((cursor + 0.36) * letterHeight, 0.36 * letterHeight, 0);
      bowl.castShadow = true;
      letters.add(bowl);
      cursor += 1.06;
    };
    const M = () => {
      segment(cursor, 0, cursor, 1);
      segment(cursor, 1, cursor + 0.42, 0.42);
      segment(cursor + 0.42, 0.42, cursor + 0.84, 1);
      segment(cursor + 0.84, 1, cursor + 0.84, 0);
      cursor += 1.18;
    };
    const I = () => { segment(cursor, 0, cursor, 1); cursor += 0.36; };
    const N = () => {
      segment(cursor, 0, cursor, 1);
      segment(cursor, 1, cursor + 0.72, 0);
      segment(cursor + 0.72, 0, cursor + 0.72, 1);
      cursor += 1.06;
    };
    const A = () => {
      segment(cursor, 0, cursor + 0.4, 1);
      segment(cursor + 0.4, 1, cursor + 0.8, 0);
      segment(cursor + 0.17, 0.38, cursor + 0.63, 0.38);
      cursor += 0.8;
    };
    L(); U(); M(); I(); N(); A();
    letters.visible = false;
    const textWidth = cursor * letterHeight;
    letters.position.set(-textWidth / 2 - 0.1, 4.35, front + 0.95);
    letters.rotation.x = -0.12;

    const terrainLogoTexture = track(new THREE.TextureLoader().load("/terrain-logo.png"));
    terrainLogoTexture.colorSpace = THREE.SRGBColorSpace;
    const terrainLogo = new THREE.Mesh(
      track(new THREE.PlaneGeometry(8.8, 0.64)),
      track(new THREE.MeshBasicMaterial({
        map: terrainLogoTexture,
        transparent: true,
        color: "#ffffff",
        depthWrite: false,
      })),
    );
    terrainLogo.position.set(0, 5.45, front + 0.98);
    terrainLogo.rotation.x = -0.12;
    archGroup.add(terrainLogo);
    archGroup.add(letters);

    // Warm light pooling on the plaza in front of the doors.
    const pool = new THREE.Mesh(
      geo.flat,
      track(new THREE.MeshBasicMaterial({
        map: track(radialTexture("rgba(255,214,140,0.85)", "rgba(255,214,140,0)")),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })),
    );
    pool.scale.set(16, 1, 7);
    pool.position.set(0, 0.62, front + 3.4);
    archGroup.add(pool);
    const doorLight = new THREE.PointLight("#ffc77a", 26, 18, 1.6);
    doorLight.position.set(0, 2.2, front + 2.5);
    archGroup.add(doorLight);
  }

  /* ---------- Buildings ---------- */
  type BuildingKind = "cottage" | "shop" | "townhouse" | "pagoda" | "tower" | "clinic" | "beauty" | "villa";
  const signTextures = new Map<string, THREE.Texture>();
  const signGeometry = track(new THREE.PlaneGeometry(1, 1));

  const addWindows = (
    base: THREE.Matrix4,
    width: number,
    depthHalf: number,
    rows: number[],
    columns: number,
    litChance: number,
  ) => {
    for (const y of rows) {
      for (let c = 0; c < columns; c += 1) {
        const x = columns === 1 ? 0 : mix(-width * 0.32, width * 0.32, c / (columns - 1));
        const lit = random() < litChance;
        batch.add(
          lit ? "window-lit" : "window",
          geo.box,
          lit ? mat.lit : mat.window,
          partMatrix(base, x, y, depthHalf + 0.02, 0.62, 0.72, 0.14),
        );
      }
    }
  };

  const addBuilding = (kind: BuildingKind, x: number, z: number, rotation: number, seed: number) => {
    const rng = mulberry32(seed);
    const pick = <T,>(list: T[]) => list[Math.floor(rng() * list.length)];
    const wall = pick(WALLS);
    let roof = pick(ROOFS);
    const ground = groundHeight(index, x, z);
    const base = baseMatrix(x, ground, z, rotation);
    let footprint = 2.6;

    const body = (w: number, h: number, d: number, y0 = -0.4, color = wall) => {
      batch.add("body", geo.box, mat.matte, partMatrix(base, 0, (y0 + h) / 2, 0, w, h - y0, d), color);
    };
    const door = (d: number, color = roof) => {
      batch.add("door", geo.box, mat.satin, partMatrix(base, 0, 0.62, d / 2 + 0.03, 0.82, 1.3, 0.16), color);
    };

    switch (kind) {
      case "cottage": {
        const w = 3.1 + rng() * 0.9;
        const d = 2.9 + rng() * 0.7;
        const h = 2.1 + rng() * 0.6;
        body(w, h, d);
        batch.add("roof-pyr", geo.pyramid, mat.satin, partMatrix(base, 0, h - 0.08, 0, w + 0.55, 1.5 + rng() * 0.4, d + 0.55), roof);
        door(d);
        addWindows(base, w, d / 2, [h * 0.55], 2, 0.25);
        if (rng() < 0.4) {
          batch.add("body", geo.box, mat.matte, partMatrix(base, w * 0.25, h + 0.7, -d * 0.15, 0.4, 0.9, 0.4), wall);
        }
        footprint = Math.max(w, d) * 0.62;
        break;
      }
      case "shop":
      case "clinic": {
        const w = 4.2 + rng() * 1.2;
        const d = 3.4 + rng() * 0.8;
        const h = 2.5 + rng() * 0.6;
        body(w, h, d);
        if (kind === "clinic") roof = "#f7f2f5";
        batch.add("roof-slab", geo.box, mat.satin, partMatrix(base, 0, h + 0.12, 0, w + 0.45, 0.38, d + 0.45), roof);
        batch.add("body", geo.box, mat.matte, partMatrix(base, -w * 0.2, h + 0.55, -d * 0.1, w * 0.35, 0.5, d * 0.4), wall);
        // Awning over the shop front.
        batch.add("awning", geo.box, mat.satin, partMatrix(base, 0, 1.75, d / 2 + 0.38, w * 0.78, 0.14, 0.8), kind === "clinic" ? "#a6e2d3" : roof);
        door(d, kind === "clinic" ? "#a6e2d3" : roof);
        addWindows(base, w, d / 2, [1.0], 4, 0.45);
        if (kind === "clinic") {
          batch.add("sign", geo.box, mat.satin, partMatrix(base, 0, h - 0.35, d / 2 + 0.12, 1.3, 1.05, 0.12), "#ffffff");
          batch.add("cross", geo.box, mat.lit, partMatrix(base, 0, h - 0.35, d / 2 + 0.22, 0.75, 0.24, 0.1), "#8fd8ff");
          batch.add("cross", geo.box, mat.lit, partMatrix(base, 0, h - 0.35, d / 2 + 0.22, 0.24, 0.75, 0.1), "#8fd8ff");
        }
        footprint = Math.max(w, d) * 0.62;
        break;
      }
      case "townhouse":
      case "beauty": {
        const w = 4.4 + rng() * 1.4;
        const d = 3.8 + rng() * 0.8;
        const h = 4.4 + rng() * 1.2;
        body(w, h, d);
        batch.add("roof-slab", geo.box, mat.satin, partMatrix(base, 0, h + 0.14, 0, w + 0.5, 0.42, d + 0.5), roof);
        // Stepped cornice band between the floors.
        batch.add("band", geo.box, mat.satin, partMatrix(base, 0, h * 0.5, 0, w + 0.18, 0.2, d + 0.18), "#ffffff");
        door(d);
        addWindows(base, w, d / 2, [h * 0.28, h * 0.72], 3, 0.35);
        if (kind === "beauty") {
          let texture = signTextures.get("BEAUTY");
          if (!texture) {
            texture = track(signTexture("BEAUTY", "#f07ba3"));
            signTextures.set("BEAUTY", texture);
          }
          const sign = new THREE.Mesh(signGeometry, track(new THREE.MeshStandardMaterial({
            map: texture, roughness: 0.5, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.25, transparent: true,
          })));
          const signMatrix = partMatrix(base, 0, h + 0.95, d / 2 - 0.2, 3.6, 0.9, 1);
          sign.applyMatrix4(signMatrix);
          scene.add(sign);
          batch.add("sign", geo.box, mat.satin, partMatrix(base, 0, h + 0.95, d / 2 - 0.32, 3.8, 1.05, 0.16), "#f6a0bf");
        } else if (rng() < 0.5) {
          batch.add("roof-pyr", geo.pyramid, mat.satin, partMatrix(base, 0, h + 0.3, 0, w * 0.7, 1.2, d * 0.7), roof);
        }
        footprint = Math.max(w, d) * 0.62;
        break;
      }
      case "villa": {
        const w = 5.6;
        const d = 4.4;
        const h = 3.4;
        body(w, h, d);
        batch.add("roof-slab", geo.box, mat.satin, partMatrix(base, 0, h + 0.14, 0, w + 0.5, 0.4, d + 0.5), roof);
        batch.add("body", geo.box, mat.matte, partMatrix(base, w * 0.18, h + 1.15, 0, w * 0.55, 2.0, d * 0.75), wall);
        batch.add("roof-slab", geo.box, mat.satin, partMatrix(base, w * 0.18, h + 2.25, 0, w * 0.62, 0.32, d * 0.85), roof);
        door(d);
        addWindows(base, w, d / 2, [1.4], 4, 0.3);
        footprint = 3.7;
        break;
      }
      case "pagoda": {
        const tiers = [
          { w: 5.2, h: 2.6 },
          { w: 3.8, h: 1.9 },
          { w: 2.6, h: 1.4 },
        ];
        let y = 0;
        const roofColor = rng() < 0.5 ? "#ee84a8" : "#b9a3ee";
        tiers.forEach((tier, t) => {
          batch.add("body", geo.box, mat.matte, partMatrix(base, 0, y + tier.h / 2 - (t === 0 ? 0.2 : 0), 0, tier.w, tier.h + (t === 0 ? 0.4 : 0), tier.w), wall);
          if (t === 0) door(tier.w, roofColor);
          addWindows(base, tier.w, tier.w / 2, [y + tier.h * 0.55], t === 0 ? 2 : 1, 0.5);
          y += tier.h;
          batch.add("flare", geo.flare, mat.satin, partMatrix(base, 0, y - 0.15, 0, tier.w + 1.7, 1.25, tier.w + 1.7), roofColor);
          y += 0.55;
        });
        batch.add("spire", geo.cone, mat.satin, partMatrix(base, 0, y + 0.2, 0, 0.42, 1.5, 0.42), "#f9c9da");
        batch.add("spire-ball", geo.sphere, mat.lit, partMatrix(base, 0, y + 1.8, 0, 0.42, 0.42, 0.42), "#ffe7b0");
        footprint = 4.1;
        break;
      }
      case "tower": {
        const w = 3.2;
        const h = 8.5;
        body(w, h, w, -0.4, "#f8c3d5");
        batch.add("roof-slab", geo.box, mat.satin, partMatrix(base, 0, h + 0.1, 0, w + 0.6, 0.4, w + 0.6), "#f290b1");
        batch.add("body", geo.box, mat.matte, partMatrix(base, 0, h + 1.2, 0, w * 0.72, 1.9, w * 0.72), "#fbe3ea");
        batch.add("roof-pyr", geo.pyramid, mat.satin, partMatrix(base, 0, h + 2.1, 0, w * 0.95, 2.6, w * 0.95), "#ee84a8");
        batch.add("clock", geo.disc, mat.lit, partMatrix(base, 0, h - 1.3, w / 2 + 0.05, 1.7, 1.7, 0.16), "#fff6e6");
        batch.add("door", geo.box, mat.satin, partMatrix(base, 0, 0.9, w / 2 + 0.03, 1.0, 1.8, 0.16), "#ee84a8");
        addWindows(base, w, w / 2, [3.0, 5.0], 1, 0.4);
        footprint = 2.6;
        break;
      }
    }
    blobShadow(x, z, footprint * 1.35, 1);
    occupy(x, z, footprint);
    buildingFootprints.push({ x, z, r: footprint });
  };

  // Landmarks first, at fixed spots matching the reference composition.
  const landmarks: [BuildingKind, number, number, number][] = [
    ["pagoda", -14, -5, 0.15],
    ["pagoda", 38, 21, -0.3],
    ["tower", 74, -44, -0.2],
    ["clinic", 30, -12, 0.2],
    ["clinic", -36, 8, 0.1],
    ["beauty", 66, -10, -0.15],
    ["beauty", 40, 13, -0.35],
    ["villa", 47, 29, -0.4],
    ["townhouse", 5, -24, 0.1],
    ["shop", 12, 26, 0.3],
    ["villa", -46, -9, 0.4],
    ["townhouse", 56, -30, 0],
  ];
  landmarks.forEach(([kind, x, z, rotation], i) => {
    addBuilding(kind, x, z, rotation, 1000 + i);
  });

  // Fill buildings along the roads, facing the road.
  const kinds: BuildingKind[] = ["cottage", "cottage", "cottage", "shop", "townhouse", "cottage", "shop", "villa"];
  index.roadSamples.forEach(({ points, def }, roadIndex) => {
    if (roadIndex === 0) return;
    const half = def.width / 2;
    let i = 4;
    while (i < points.length - 2) {
      const [px, pz] = points[i];
      const next = points[i + 1];
      const tx = next[0] - px;
      const tz = next[1] - pz;
      const length = Math.hypot(tx, tz) || 1;
      const nx = -tz / length;
      const nz = tx / length;
      for (const side of [1, -1]) {
        const centreDistance = Math.hypot(px - 6, (pz + 4) * 1.3);
        const density = mix(0.75, 0.12, smoothstep(30, 95, centreDistance));
        if (random() > density) continue;
        const kind = kinds[Math.floor(random() * kinds.length)];
        const setback = half + 3.1 + random() * 1.8;
        const bx = px + nx * side * setback;
        const bz = pz + nz * side * setback;
        const r = kind === "villa" ? 3.8 : 3.0;
        if (Math.abs(bx) > 98 || bz < -60 || bz > 62) continue;
        if (index.roads.clearance(bx, bz) < r - 0.4) continue;
        if (index.river.clearance(bx, bz) < r + 1.5) continue;
        if (inPlaza(bx, bz, 4)) continue;
        if (!isFree(bx, bz, r)) continue;
        const slope = Math.abs(groundHeight(index, bx + 2, bz) - groundHeight(index, bx - 2, bz))
          + Math.abs(groundHeight(index, bx, bz + 2) - groundHeight(index, bx, bz - 2));
        if (slope > 2.2) continue;
        const facing = Math.atan2(-nx * side, -nz * side);
        addBuilding(kind, bx, bz, facing, Math.floor(random() * 1e9));
      }
      i += 8 + Math.floor(random() * 6);
    }
  });

  /* ---------- Street lamps ---------- */
  const glowPositions: number[] = [];
  for (const lamp of lampSpots) {
    if (!isFree(lamp.x, lamp.z, 0.4)) continue;
    position.set(lamp.x, lamp.y + 1.0, lamp.z);
    quaternion.identity();
    scale.set(0.14, 2.0, 0.14);
    m4.compose(position, quaternion, scale);
    batch.add("lamp-post", geo.cylinder, mat.satin, m4, "#fff7fa");
    position.set(lamp.x, lamp.y + 2.15, lamp.z);
    scale.set(0.55, 0.55, 0.55);
    m4.compose(position, quaternion, scale);
    batch.add("lamp-bulb", geo.sphere, mat.lit, m4, "#fff3d6", { cast: false });
    glowPositions.push(lamp.x, lamp.y + 2.15, lamp.z);
    occupy(lamp.x, lamp.z, 0.5);
  }

  /* ---------- Cars ---------- */
  for (const car of carSpots) {
    const base = baseMatrix(car.x, car.y, car.z, car.angle);
    const color = CARS[Math.floor(random() * CARS.length)];
    batch.add("car-body", geo.box, mat.satin, partMatrix(base, 0, 0.35, 0, 0.95, 0.5, 1.8), color);
    batch.add("car-top", geo.box, mat.window, partMatrix(base, 0, 0.75, -0.1, 0.8, 0.42, 0.95), "#ffffff");
  }

  /* ---------- Trees ---------- */
  {
    const target = mobile ? 360 : 560;
    let placed = 0;
    let attempts = 0;
    const leafScale = new THREE.Vector3();
    while (placed < target && attempts < target * 30) {
      attempts += 1;
      const x = mix(-112, 112, random());
      const z = mix(-92, 72, random());
      const edge = Math.min(TERRAIN.width / 2 - Math.abs(x - TERRAIN.cx), TERRAIN.depth / 2 - Math.abs(z - TERRAIN.cz));
      if (edge < 14) continue;
      const roadGap = index.roads.clearance(x, z);
      if (roadGap < 1.3) continue;
      if (index.river.clearance(x, z) < 1.8) continue;
      if (inPlaza(x, z, 2.5)) continue;
      // More trees along roads and around the town, fewer far up the hills.
      const h = groundHeight(index, x, z);
      let keep = roadGap < 7 ? 0.9 : 0.45;
      if (z < -52) keep *= 0.45;
      if (h > 6) keep *= 0.55;
      if (random() > keep) continue;
      const size = 0.85 + random() * 0.45;
      if (!isFree(x, z, 1.15 * size)) continue;
      occupy(x, z, 1.05 * size);
      placed += 1;

      const blossom = random() < 0.24;
      const trunkHeight = (blossom ? 1.0 : 1.2) * size;
      position.set(x, h + trunkHeight / 2 - 0.1, z);
      quaternion.identity();
      scale.set(0.3 * size, trunkHeight + 0.2, 0.3 * size);
      m4.compose(position, quaternion, scale);
      batch.add("trunk", geo.cylinder, mat.trunk, m4);

      const palette = blossom ? BLOSSOM : LEAVES;
      const puffs = blossom ? 5 : 3;
      const crownY = h + trunkHeight + (blossom ? 0.75 : 0.95) * size;
      for (let p = 0; p < puffs; p += 1) {
        const angle = (p / puffs) * Math.PI * 2 + random();
        const spread = p === 0 ? 0 : (blossom ? 0.62 : 0.5) * size;
        const r = (p === 0 ? (blossom ? 1.45 : 1.95) : (blossom ? 1.05 : 1.25)) * size;
        position.set(
          x + Math.cos(angle) * spread,
          crownY + (p === 0 ? 0.1 : -0.25 + random() * 0.3) * size,
          z + Math.sin(angle) * spread,
        );
        quaternion.identity();
        leafScale.set(r, r * (blossom ? 0.82 : 0.92), r);
        m4.compose(position, quaternion, leafScale);
        const tint = new THREE.Color(palette[Math.floor(random() * palette.length)]);
        tint.offsetHSL(0, 0, (random() - 0.5) * 0.04);
        batch.add(blossom ? "blossom" : "leaf", geo.sphere, mat.leaf, m4, tint);
      }
      blobShadow(x, z, 1.35 * size, 0.8);
    }
  }

  /* ---------- Clouds ---------- */
  {
    const clouds: [number, number, number, number][] = [
      [64, 3, 46, 1.4],
      [86, 6, 24, 1.1],
      [-88, 5, 4, 1.2],
      [-74, 7, -34, 1.0],
      [-34, 9, -96, 1.7],
      [44, 10, -98, 1.6],
      [96, 8, -88, 1.3],
      [-96, 7, -86, 1.3],
      [-8, 2, 70, 1.0],
      [-64, 2, 64, 1.1],
    ];
    for (const [cx, cy, cz, size] of clouds) {
      const puffs = 9;
      for (let p = 0; p < puffs; p += 1) {
        const angle = random() * Math.PI * 2;
        const spread = random() * 6 * size;
        const r = (3.2 + random() * 3.2) * size * (p === 0 ? 1.4 : 1);
        position.set(cx + Math.cos(angle) * spread * 1.6, cy + random() * 1.5 * size, cz + Math.sin(angle) * spread * 0.7);
        quaternion.identity();
        scale.set(r, r * 0.62, r * 0.9);
        m4.compose(position, quaternion, scale);
        batch.add("cloud", geo.sphere, mat.cloud, m4, "#ffffff", { cast: false, receive: false });
      }
    }
  }

  batch.build(scene);

  /* ---------- Lamp glow points ---------- */
  const glowTexture = track(radialTexture("rgba(255,226,170,1)", "rgba(255,226,170,0)", 64));
  const glowMaterial = track(new THREE.PointsMaterial({
    map: glowTexture,
    color: "#ffe1a6",
    size: 10,
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.85,
  }));
  const glowGeometry = track(new THREE.BufferGeometry());
  glowGeometry.setAttribute("position", new THREE.Float32BufferAttribute(glowPositions, 3));
  scene.add(new THREE.Points(glowGeometry, glowMaterial));

  /* ---------- Camera + controls ---------- */
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 800);
  const HOME_TARGET = new THREE.Vector3(-2, 0, -20);
  const HOME_POLAR = 0.95;
  const HOME_AZIMUTH = 0.1;
  const CAMERA_DISTANCE = 240;
  const placeCamera = () => {
    camera.position.set(
      HOME_TARGET.x + Math.sin(HOME_AZIMUTH) * Math.sin(HOME_POLAR) * CAMERA_DISTANCE,
      HOME_TARGET.y + Math.cos(HOME_POLAR) * CAMERA_DISTANCE,
      HOME_TARGET.z + Math.cos(HOME_AZIMUTH) * Math.sin(HOME_POLAR) * CAMERA_DISTANCE,
    );
    camera.zoom = 1;
    camera.lookAt(HOME_TARGET);
    camera.updateProjectionMatrix();
  };
  placeCamera();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = false;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.15;
  controls.minAzimuthAngle = HOME_AZIMUTH - 0.9;
  controls.maxAzimuthAngle = HOME_AZIMUTH + 0.9;
  controls.minZoom = 0.8;
  controls.maxZoom = 7;
  controls.zoomToCursor = true;
  controls.rotateSpeed = 0.6;
  controls.update();
  // Keep the page scrollable on phones: vertical swipes scroll, horizontal ones rotate.
  if (mobile) renderer.domElement.style.touchAction = "pan-y";

  const clampTarget = () => {
    controls.target.x = clamp(controls.target.x, -70, 70);
    controls.target.z = clamp(controls.target.z, -48, 48);
    controls.target.y = 0;
  };
  controls.addEventListener("change", clampTarget);

  const VIEW_HALF_WIDTH = 78;
  const MIN_HALF_HEIGHT = 26;
  const setSize = (width: number, height: number) => {
    renderer.setSize(width, height, false);
    css.width = width;
    css.height = height;
    const aspect = width / Math.max(1, height);
    // Narrow (phone) frames show a tighter crop of the same view.
    let halfW = VIEW_HALF_WIDTH * clamp(0.62 + (aspect - 1) * 1.2, 0.62, 1);
    let halfH = halfW / aspect;
    if (halfH < MIN_HALF_HEIGHT) {
      halfH = MIN_HALF_HEIGHT;
      halfW = halfH * aspect;
    }
    camera.left = -halfW;
    camera.right = halfW;
    camera.top = halfH;
    camera.bottom = -halfH;
    camera.updateProjectionMatrix();
  };

  // Smooth zoom/reset animation driven from frame().
  let zoomGoal: number | null = null;
  let resetting = false;
  const zoomBy = (factor: number) => {
    zoomGoal = clamp((zoomGoal ?? camera.zoom) * factor, controls.minZoom, controls.maxZoom);
  };
  const resetView = () => {
    resetting = true;
    focusGoal = null;
    zoomGoal = 1;
  };
  let focusGoal: THREE.Vector3 | null = null;
  const focusDelta = new THREE.Vector3();
  const focus = (x: number, z: number, zoom?: number) => {
    resetting = false;
    focusGoal = new THREE.Vector3(clamp(x, -70, 70), 0, clamp(z, -48, 48));
    if (zoom !== undefined) zoomGoal = clamp(zoom, controls.minZoom, controls.maxZoom);
  };

  /* ---------- KOL spots ---------- */
  // KOLs are drawn as HTML avatar pins by LuminaWorld.tsx; the world only owns their fixed spots.
  const PIN_LIFT = 0.3;
  const setKols = (ids: string[]) => {
    const spots = placeKolsInWorld(ids, index, buildingFootprints);
    const positions = new Map<string, THREE.Vector3>();
    for (const id of ids) {
      const spot = spots.get(id);
      if (spot) positions.set(id, new THREE.Vector3(spot.x, spot.y + PIN_LIFT, spot.z));
    }
    return positions;
  };
  const heightAt = (x: number, z: number) => groundHeight(index, x, z) + PIN_LIFT;

  const css = { width: 1, height: 1 };
  const projected = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundPointAt = (x: number, y: number) => {
    const ndc = new THREE.Vector2((x / css.width) * 2 - 1, -(y / css.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = new THREE.Vector3();
    return raycaster.ray.intersectPlane(groundPlane, hit) ? hit : null;
  };

  const viewPoint = new THREE.Vector3();
  const measure = (points: THREE.Vector3[]) => {
    camera.updateMatrixWorld();
    const pxPerUnit = (css.height / (camera.top - camera.bottom)) * camera.zoom;
    const screen = points.map((point) => {
      viewPoint.copy(point).applyMatrix4(camera.matrixWorldInverse);
      return [viewPoint.x * pxPerUnit, viewPoint.y * pxPerUnit] as const;
    });
    let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
    for (const [x, y] of screen) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    let minSpacing = Infinity;
    const limit = Math.min(screen.length, 400);
    for (let i = 0; i < limit; i += 1) {
      for (let j = 0; j < i; j += 1) {
        const d = Math.hypot(screen[i][0] - screen[j][0], screen[i][1] - screen[j][1]);
        if (d < minSpacing) minSpacing = d;
      }
    }
    return { width: points.length ? maxX - minX : 0, height: points.length ? maxY - minY : 0, minSpacing };
  };

  const project = (point: THREE.Vector3) => {
    projected.copy(point).project(camera);
    if (projected.z < -1 || projected.z > 1) return null;
    const x = (projected.x * 0.5 + 0.5) * css.width;
    const y = (-projected.y * 0.5 + 0.5) * css.height;
    if (x < -40 || x > css.width + 40 || y < -40 || y > css.height + 40) return null;
    return { x, y };
  };

  const homeOffset = new THREE.Vector3();

  let time = 0;
  const frame = (dt: number) => {
    time += dt;
    if (waterMap) waterMap.offset.y = -time * 0.018;
    glowMaterial.opacity = 0.75 + Math.sin(time * 1.6) * 0.08;
    // Glow sized in world units (~1.5) so it matches the lamps at any zoom or screen size.
    const pxPerUnit = (renderer.domElement.height / (camera.top - camera.bottom)) * camera.zoom;
    glowMaterial.size = clamp(1.5 * pxPerUnit, 4, 48);

    const blend = 1 - Math.exp(-dt / 0.18);
    if (zoomGoal !== null) {
      camera.zoom += (zoomGoal - camera.zoom) * blend;
      camera.updateProjectionMatrix();
      if (Math.abs(zoomGoal - camera.zoom) < 0.002) {
        camera.zoom = zoomGoal;
        camera.updateProjectionMatrix();
        zoomGoal = null;
      }
    }
    if (focusGoal) {
      focusDelta.subVectors(focusGoal, controls.target).multiplyScalar(blend);
      controls.target.add(focusDelta);
      camera.position.add(focusDelta);
      if (controls.target.distanceTo(focusGoal) < 0.02) focusGoal = null;
    }
    if (resetting) {
      controls.target.lerp(HOME_TARGET, blend);
      homeOffset.set(
        Math.sin(HOME_AZIMUTH) * Math.sin(HOME_POLAR),
        Math.cos(HOME_POLAR),
        Math.cos(HOME_AZIMUTH) * Math.sin(HOME_POLAR),
      ).multiplyScalar(CAMERA_DISTANCE).add(controls.target);
      camera.position.lerp(homeOffset, blend);
      if (camera.position.distanceTo(homeOffset) < 0.05 && controls.target.distanceTo(HOME_TARGET) < 0.05) {
        resetting = false;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  };

  const stopReset = () => {
    resetting = false;
    focusGoal = null;
    zoomGoal = null;
  };
  controls.addEventListener("start", stopReset);

  const dispose = () => {
    controls.removeEventListener("change", clampTarget);
    controls.removeEventListener("start", stopReset);
    controls.dispose();
    scene.traverse((object) => {
      if ((object as THREE.InstancedMesh).isInstancedMesh) (object as THREE.InstancedMesh).dispose();
    });
    for (const item of disposables) item.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };

  return {
    canvas: renderer.domElement,
    setSize,
    frame,
    zoomBy,
    resetView,
    dispose,
    setKols,
    project,
    heightAt,
    focus,
    getZoom: () => camera.zoom,
    zoomLimits: () => ({ min: controls.minZoom, max: controls.maxZoom }),
    measure,
    groundPointAt,
  };
}

// Re-exported for later phases (KOL placement uses the same terrain data).
export { groundHeight, buildIndex, type V2 };
