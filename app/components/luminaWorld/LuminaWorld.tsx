"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import type * as THREE from "three";
import type { WorldHandle } from "./buildWorld";
import styles from "../ExperienceV2.module.css";

const MOBILE_BREAKPOINT = 700;
/** Region value meaning "no country picked": every KOL wanders as a small avatar. */
export const ALL_REGIONS = "ALL";

export type WorldKol = { id: string; region: string; name: string; avatar: string };

type Props = {
  kols: WorldKol[];
  activeRegion: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

/* Pin sizes in CSS px: [desktop, mobile]. */
const SIZE_WANDER = [20, 16];
const SIZE_REGION = [40, 32];
const SIZE_SELECTED = [64, 48];

/** How far (world units) a wandering KOL strolls from their fixed spot. */
const WANDER_RADIUS = 1.7;

type Walker = {
  phaseX: number;
  phaseZ: number;
  speedX: number;
  speedZ: number;
  /** 0 = wandering, 1 = standing still at the home spot. */
  still: number;
};

function hashUnit(text: string, salt: number) {
  let h = 0x811c9dc5 ^ salt;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

function makeWalker(id: string): Walker {
  return {
    phaseX: hashUnit(id, 1) * Math.PI * 2,
    phaseZ: hashUnit(id, 2) * Math.PI * 2,
    speedX: 0.16 + hashUnit(id, 3) * 0.18,
    speedZ: 0.13 + hashUnit(id, 4) * 0.18,
    still: 0,
  };
}

type ScreenPin = { el: HTMLButtonElement; x: number; y: number; size: number; selected: boolean };

/**
 * Screen-space avoidance for the highlighted (named) pins: pushes overlapping
 * pins apart, never merges them. A spatial grid keeps it cheap.
 */
function separatePins(pins: ScreenPin[], width: number, height: number) {
  if (pins.length < 2) return;
  const cell = 64;
  const grid = new Map<number, number[]>();
  const keyOf = (cx: number, cy: number) => (cx + 100) * 1000 + (cy + 100);
  for (let iteration = 0; iteration < 16; iteration += 1) {
    grid.clear();
    pins.forEach((pin, index) => {
      const key = keyOf(Math.floor(pin.x / cell), Math.floor(pin.y / cell));
      const bucket = grid.get(key);
      if (bucket) bucket.push(index);
      else grid.set(key, [index]);
    });
    let moved = false;
    for (let i = 0; i < pins.length; i += 1) {
      const a = pins[i];
      const cx = Math.floor(a.x / cell);
      const cy = Math.floor(a.y / cell);
      for (let ox = -1; ox <= 1; ox += 1) {
        for (let oy = -1; oy <= 1; oy += 1) {
          for (const j of grid.get(keyOf(cx + ox, cy + oy)) ?? []) {
            if (j <= i) continue;
            const b = pins[j];
            const minimum = ((a.size + b.size) / 2) * 0.9;
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let distance = Math.hypot(dx, dy);
            if (distance >= minimum) continue;
            if (distance < 0.01) {
              const angle = ((i * 7 + j * 13) % 24) * (Math.PI / 12);
              dx = Math.cos(angle);
              dy = Math.sin(angle);
              distance = 1;
            }
            const push = (minimum - distance) / 2;
            const aShare = a.selected ? 0 : b.selected ? 2 : 1;
            const bShare = 2 - aShare;
            a.x -= (dx / distance) * push * aShare;
            a.y -= (dy / distance) * push * aShare;
            b.x += (dx / distance) * push * bShare;
            b.y += (dy / distance) * push * bShare;
            moved = true;
          }
        }
      }
    }
    for (const pin of pins) {
      pin.x = Math.min(width - 8, Math.max(8, pin.x));
      pin.y = Math.min(height - 4, Math.max(pin.size, pin.y));
    }
    if (!moved) break;
  }
}

/** One avatar pin. Memoised so the per-frame position updates never re-render React. */
const Pin = memo(function Pin({
  kol,
  register,
  onSelect,
}: {
  kol: WorldKol;
  register: (id: string, node: HTMLButtonElement | null) => void;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      ref={(node) => register(kol.id, node)}
      type="button"
      className={styles.worldPin}
      data-shown="false"
      data-mode="wander"
      aria-label={`Select ${kol.name}`}
      onClick={() => onSelect(kol.id)}
    >
      <span className={styles.worldPinAvatar}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={kol.avatar} alt="" width={64} height={64} loading="lazy" decoding="async" draggable={false} />
      </span>
      <span className={styles.worldPinName}>{kol.name}</span>
    </button>
  );
});

/**
 * LUMINA BEAUTY WORLD canvas. The heavy scene module is only imported and
 * built once the section is near the viewport, so mounting this component
 * costs nothing on the homepage's first load.
 */
export default function LuminaWorld({ kols, activeRegion, selectedId, onSelect }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<WorldHandle | null>(null);
  const positionsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const pinRefs = useRef(new Map<string, HTMLButtonElement>());
  const walkersRef = useRef(new Map<string, Walker>());
  const kolsRef = useRef(kols);
  const regionRef = useRef(activeRegion);
  const selectedIdRef = useRef(selectedId);
  const [ready, setReady] = useState(false);
  const [placedVersion, setPlacedVersion] = useState(0);

  const register = useCallback((id: string, node: HTMLButtonElement | null) => {
    if (node) pinRefs.current.set(id, node);
    else pinRefs.current.delete(id);
  }, []);

  useEffect(() => {
    kolsRef.current = kols;
    regionRef.current = activeRegion;
    selectedIdRef.current = selectedId;
  }, [kols, activeRegion, selectedId]);

  // Fixed positions for the current KOL list (no scene rebuild; existing spots never move).
  const kolIdsKey = kols.map((kol) => kol.id).join("|");
  useEffect(() => {
    const world = worldRef.current;
    if (!world || !ready) return;
    const ids = kolIdsKey ? kolIdsKey.split("|") : [];
    positionsRef.current = world.setKols(ids);
    for (const id of ids) {
      if (!walkersRef.current.has(id)) walkersRef.current.set(id, makeWalker(id));
    }
    setPlacedVersion((value) => value + 1);
  }, [kolIdsKey, ready]);

  // Selecting a KOL glides the camera to them.
  useEffect(() => {
    const world = worldRef.current;
    if (!world || !selectedId) return;
    const point = positionsRef.current.get(selectedId);
    if (point) world.focus(point.x, point.z, Math.max(world.getZoom(), 1.8));
  }, [selectedId, placedVersion]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let world: WorldHandle | null = null;
    let frame = 0;
    let visible = false;
    let last = performance.now();
    let time = 0;
    let resizeObserver: ResizeObserver | null = null;
    let idle = 0;
    const size = { width: 1, height: 1 };
    const mobileQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const point = { x: 0, y: 0, z: 0 } as THREE.Vector3;

    const placePins = (dt: number) => {
      if (!world) return;
      const sizeIndex = mobileQuery.matches ? 1 : 0;
      const region = regionRef.current;
      const selected = selectedIdRef.current;
      const stillBlend = 1 - Math.exp(-dt / 0.25);
      const highlighted: ScreenPin[] = [];
      const wandering: ScreenPin[] = [];

      for (const kol of kolsRef.current) {
        const el = pinRefs.current.get(kol.id);
        const home = positionsRef.current.get(kol.id);
        const walker = walkersRef.current.get(kol.id);
        if (!el || !home || !walker) continue;
        const isSelected = kol.id === selected;
        const isRegion = region !== ALL_REGIONS && kol.region === region;
        const mode = isSelected ? "selected" : isRegion ? "region" : "wander";
        if (el.dataset.mode !== mode) el.dataset.mode = mode;

        // Highlighted KOLs walk back to their spot and stand still; others stroll around it.
        const wantStill = mode === "wander" && !reducedMotion.matches ? 0 : 1;
        walker.still += (wantStill - walker.still) * stillBlend;
        const roam = WANDER_RADIUS * (1 - walker.still);
        const ox = roam * (0.72 * Math.sin(time * walker.speedX + walker.phaseX) + 0.28 * Math.sin(time * walker.speedX * 2.3 + walker.phaseZ));
        const oz = roam * (0.72 * Math.sin(time * walker.speedZ + walker.phaseZ) + 0.28 * Math.cos(time * walker.speedZ * 1.9 + walker.phaseX));
        point.x = home.x + ox;
        point.z = home.z + oz;
        // The town is gently rolling, so the home spot's height is close enough while strolling
        // (sampling the terrain for 1000 walkers every frame was the main per-frame cost).
        point.y = home.y;
        const screen = world.project(point);
        if (!screen) {
          if (el.dataset.shown !== "false") el.dataset.shown = "false";
          continue;
        }
        const pinSize = (isSelected ? SIZE_SELECTED : isRegion ? SIZE_REGION : SIZE_WANDER)[sizeIndex];
        const pin = { el, x: screen.x, y: screen.y, size: pinSize + 10, selected: isSelected };
        if (mode === "wander") wandering.push(pin);
        else highlighted.push(pin);
      }

      separatePins(highlighted, size.width, size.height);
      for (const pin of wandering) {
        pin.el.style.transform = `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        pin.el.style.zIndex = String(10 + Math.round(pin.y / 8));
        if (pin.el.dataset.shown !== "true") pin.el.dataset.shown = "true";
      }
      for (const pin of highlighted) {
        pin.el.style.transform = `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
        pin.el.style.zIndex = pin.selected ? "400" : String(200 + Math.round(pin.y / 8));
        if (pin.el.dataset.shown !== "true") pin.el.dataset.shown = "true";
      }
    };

    const loop = () => {
      frame = 0;
      if (!world || !visible || disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      time += dt;
      world.frame(dt);
      placePins(dt);
      frame = requestAnimationFrame(loop);
    };
    const startLoop = () => {
      if (frame || !world || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const build = async () => {
      const { buildWorld } = await import("./buildWorld");
      if (disposed) return;
      world = buildWorld(host, { mobile: window.innerWidth <= MOBILE_BREAKPOINT });
      worldRef.current = world;
      if (process.env.NODE_ENV !== "production") {
        (window as unknown as { __luminaWorld?: WorldHandle }).__luminaWorld = world;
      }
      const resize = () => {
        size.width = Math.max(1, host.clientWidth);
        size.height = Math.max(1, host.clientHeight);
        world?.setSize(size.width, size.height);
      };
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      setReady(true);
      startLoop();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !world && !idle) {
          // Build when the browser is idle, never inside the homepage intro.
          const run = () => { void build(); };
          idle = typeof window.requestIdleCallback === "function"
            ? window.requestIdleCallback(run, { timeout: 600 })
            : (setTimeout(run, 120) as unknown as number);
        }
        if (visible) startLoop();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(host);

    return () => {
      disposed = true;
      observer.disconnect();
      resizeObserver?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      if (idle && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      world?.dispose();
      worldRef.current = null;
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={styles.worldHost}
      data-ready={ready ? "true" : "false"}
      aria-label="LUMINA BEAUTY WORLD, an interactive 3D miniature town with Demo creators"
    >
      <div className={styles.globeHint}>DRAG TO ROTATE · SELECT A LOCATION</div>
      <div className={styles.worldControls}>
        <button type="button" aria-label="Zoom in" onClick={() => worldRef.current?.zoomBy(1.4)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => worldRef.current?.zoomBy(1 / 1.4)}>−</button>
        <button type="button" aria-label="Back to the starting view" onClick={() => worldRef.current?.resetView()}>
          <span aria-hidden="true" className={styles.recenterIcon} />
        </button>
      </div>
      {/* Pins mount only once the world exists, so no avatar loads before the section is near. */}
      {ready && placedVersion > 0 ? (
        <div className={styles.worldPins} data-focus={activeRegion !== ALL_REGIONS || Boolean(selectedId) ? "true" : "false"}>
          {kols.map((kol) => (
            <Pin key={kol.id} kol={kol} register={register} onSelect={onSelect} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
