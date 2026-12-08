"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import * as THREE from "three";
import kolData from "@/public/experience/data/kol.json";
import presetData from "@/public/experience/data/presets.json";
import { countryLabel, loadCountryRings, placeKols, type LatLon } from "./kolPlacement";
import { LAND_MASK_BASE64, LAND_MASK_POINTS } from "./landMask";
import { buildPresetLibrary, type Preset } from "./presetGenerator";
import styles from "./ExperienceV2.module.css";

/** ISO 3166-1 alpha-2 country code, e.g. "TW". */
type CountryCode = string;

type Kol = {
  id: string;
  region: CountryCode;
  regionLabel?: string;
  city?: string;
  name: string;
  profession: string;
  bio: string;
  skinCarePreference: string;
  avatar: string;
  presetIds: string[];
  isDemo: boolean;
  isPlaceholder: boolean;
  /** "official" = only show uploaded official presets, never generate Demo ones. */
  presetMode?: "auto" | "official";
};

type Region = { code: CountryCode; label: string; count: number };

const BASE_KOLS = kolData as unknown as Kol[];
// presets.json holds official presets only; they always win over generated ones.
const OFFICIAL_PRESETS = (presetData as unknown as Preset[]).filter(
  (preset) => preset.source === "official",
);

const padTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const kolPlace = (kol: Kol) => kol.city ?? countryLabel(kol.region);

/**
 * Test data for checking dot spread and zoom, e.g. `?kolTest=TW:200,SG:50`.
 * Generates that many Demo creators per country, reusing existing avatars. Only active when the query parameter is present.
 */
function buildTestKols(spec: string): Kol[] {
  const result: Kol[] = [];
  for (const part of spec.split(",")) {
    const [rawCode, rawCount] = part.split(":");
    const code = rawCode?.trim().toUpperCase();
    const count = Math.min(500, Math.max(0, Number(rawCount) || 0));
    if (!code || !count) continue;
    for (let index = 0; index < count; index += 1) {
      const source = BASE_KOLS[index % BASE_KOLS.length];
      result.push({
        ...source,
        id: `TEST_${code}_${String(index + 1).padStart(3, "0")}`,
        region: code,
        regionLabel: countryLabel(code),
        city: undefined,
        name: `Test Creator ${index + 1}`,
      });
    }
  }
  return result;
}

function latLonVector(latitude: number, longitude: number, radius = 1) {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude);
  return new THREE.Vector3(
    radius * Math.cos(lat) * Math.sin(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.cos(lon),
  );
}

// Land/sea for each grid point is precomputed (scripts/generate-land-mask.mjs)
// from Natural Earth 1:110m; testing it at runtime blocked the main thread for
// seconds on page load. The loop below must match the generator's loop.
function createLandPoints() {
  const mask = Uint8Array.from(atob(LAND_MASK_BASE64), (char) => char.charCodeAt(0));
  const points: number[] = [];
  let index = 0;

  for (let latitude = -82; latitude <= 82; latitude += 2.15) {
    const longitudeStep = Math.min(
      8,
      2.15 / Math.max(0.28, Math.cos(THREE.MathUtils.degToRad(latitude))),
    );
    for (let longitude = -180; longitude < 180; longitude += longitudeStep) {
      const onLand = (mask[index >> 3] >> (index & 7)) & 1;
      index += 1;
      if (!onLand) continue;
      const point = latLonVector(latitude, longitude, 1.012);
      points.push(point.x, point.y, point.z);
    }
  }

  if (index !== LAND_MASK_POINTS) {
    console.warn("[experience] Land mask is out of date; run scripts/generate-land-mask.mjs.");
  }
  return new Float32Array(points);
}

const MOBILE_GLOBE_BREAKPOINT = 700;
// Desktop keeps its original camera distance; small containers back the camera
// off until the whole sphere (incl. atmosphere and pins) fits inside the canvas.
const DESKTOP_CAMERA_DISTANCE = 3.1;
const GLOBE_FIT_RADIUS = 1.1;
const GLOBE_FIT_MARGIN = 1.04;
const BASE_FOV = 38;
const LAND_POINT_SIZE = 0.018;

/* ---------- Adaptive zoom ----------
 * Zoom narrows the camera's field of view. For the active country it is the
 * smallest zoom at which the closest two dots are TARGET_DOT_SPACING px apart,
 * but never so much that the country's dots leave the view, and never beyond
 * MAX_ZOOM. The same rule applies to every country and every KOL count: more
 * KOLs means a smaller nearest-neighbour distance, so more zoom.
 */
const TARGET_DOT_SPACING = 22; // px between the two closest dot centres
const MIN_DOT_SEPARATION = 13; // px; closer dots are spread apart on screen
const COUNTRY_FIT = 0.44; // country dots stay within 44% of the short side from centre
const MAX_ZOOM = 120;

type CountryView = {
  center: LatLon;
  /** Unit vector of the view centre. */
  centerVector: THREE.Vector3;
  /** Smallest great-circle distance between two dots (radians). */
  minSpacing: number;
  /** Angular distance of every dot from the centre (radians). */
  angles: number[];
};

function computeCountryView(points: LatLon[]): CountryView | null {
  if (!points.length) return null;
  const vectors = points.map((point) => latLonVector(point.latitude, point.longitude));
  const centerVector = vectors
    .reduce((sum, vector) => sum.add(vector), new THREE.Vector3())
    .normalize();
  const center = {
    latitude: THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(centerVector.y, -1, 1))),
    longitude: THREE.MathUtils.radToDeg(Math.atan2(centerVector.x, centerVector.z)),
  };
  let minSpacing = Number.POSITIVE_INFINITY;
  for (let i = 0; i < vectors.length; i += 1) {
    for (let j = 0; j < i; j += 1) {
      const angle = vectors[i].angleTo(vectors[j]);
      if (angle < minSpacing) minSpacing = angle;
    }
  }
  const angles = vectors.map((vector) => vector.angleTo(centerVector));
  return { center, centerVector, minSpacing, angles };
}

function Globe3D({
  kols,
  positions,
  selectedId,
  activeRegion,
  onSelect,
  onClearSelection,
}: {
  kols: Kol[];
  positions: Map<string, LatLon> | null;
  selectedId: string | null;
  activeRegion: CountryCode;
  onSelect: (kol: Kol) => void;
  onClearSelection: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef(new Map<string, HTMLButtonElement>());
  const avatarPinRef = useRef<HTMLButtonElement>(null);
  const kolsRef = useRef(kols);
  const positionsRef = useRef(positions);
  const activeRegionRef = useRef(activeRegion);
  const selectedIdRef = useRef(selectedId);
  const hoveredIdRef = useRef<string | null>(null);
  const pointer = useRef({ dragging: false, x: 0, y: 0 });
  const paused = useRef(false);

  useEffect(() => {
    kolsRef.current = kols;
    positionsRef.current = positions;
    activeRegionRef.current = activeRegion;
    selectedIdRef.current = selectedId;
  }, [kols, positions, activeRegion, selectedId]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 100);
    camera.position.set(0, 0.05, DESKTOP_CAMERA_DISTANCE);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.prepend(renderer.domElement);

    const rotationTarget = { x: 0.42, y: -2.1 };
    const globe = new THREE.Group();
    globe.rotation.set(rotationTarget.x, rotationTarget.y, 0);
    scene.add(globe);

    const oceanMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.025,
      depthWrite: false,
    });
    const ocean = new THREE.Mesh(new THREE.SphereGeometry(0.996, 64, 64), oceanMaterial);
    globe.add(ocean);

    const landGeometry = new THREE.BufferGeometry();
    landGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(createLandPoints(), 3),
    );
    const landMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: LAND_POINT_SIZE,
      transparent: true,
      opacity: 0.54,
      sizeAttenuation: true,
      depthWrite: false,
    });
    globe.add(new THREE.Points(landGeometry, landMaterial));

    const wireframe = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.045, 3),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
      }),
    );
    globe.add(wireframe);

    const atmosphereMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    });
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(1.065, 48, 48), atmosphereMaterial);
    globe.add(atmosphere);

    // Faint outline of the active country; fades in only when zoomed in, where
    // the coarse land dot grid no longer shows the country's shape.
    const outlineMaterial = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const outline = new THREE.LineSegments(new THREE.BufferGeometry(), outlineMaterial);
    outline.visible = false;
    globe.add(outline);
    let outlineRequest = 0;
    const loadOutline = (code: string) => {
      const request = ++outlineRequest;
      loadCountryRings(code).then((rings) => {
        if (request !== outlineRequest) return;
        const positions: number[] = [];
        for (const ring of rings) {
          for (let i = 1; i < ring.length; i += 1) {
            const a = latLonVector(ring[i - 1][1], ring[i - 1][0], 1.002);
            const b = latLonVector(ring[i][1], ring[i][0], 1.002);
            positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
          }
        }
        outline.geometry.dispose();
        outline.geometry = new THREE.BufferGeometry();
        outline.geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      });
    };

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const baseTan = Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2));
    const size = { width: 1, height: 1 };
    let cameraDistance = DESKTOP_CAMERA_DISTANCE;
    // tan(fov / 2): baseTan = whole globe, smaller = zoomed in.
    let currentTan = baseTan;
    let targetTan = baseTan;
    let countryView: CountryView | null = null;
    let viewKey = "";

    const computeTargetTan = () => {
      if (!countryView) return baseTan;
      const halfHeight = size.height / 2;
      const surfaceDistance = cameraDistance - 1;
      // px per radian on the globe surface at the view centre = halfHeight / (tan * surfaceDistance)
      const spacingTan = Number.isFinite(countryView.minSpacing)
        ? (halfHeight * countryView.minSpacing) / (surfaceDistance * TARGET_DOT_SPACING)
        : baseTan;
      const fitRadius = COUNTRY_FIT * Math.min(size.width, size.height);
      let fitTan = 0;
      for (const angle of countryView.angles) {
        const offset = Math.sin(angle) / (cameraDistance - Math.cos(angle));
        fitTan = Math.max(fitTan, (halfHeight * offset) / fitRadius);
      }
      let tan = Math.min(baseTan, spacingTan);
      tan = Math.max(tan, fitTan, baseTan / MAX_ZOOM);
      return Math.min(tan, baseTan);
    };

    const applyFov = () => {
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(currentTan));
      // The original slight downward camera tilt is kept at full-globe view
      // and faded out with zoom, so the focused country stays centred.
      const tilt = 0.05 * (cameraDistance / DESKTOP_CAMERA_DISTANCE) * (currentTan / baseTan);
      camera.position.set(0, tilt, cameraDistance);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      // Keep land dots at the same on-screen size at every zoom level.
      landMaterial.size = LAND_POINT_SIZE * (currentTan / baseTan);
    };

    const resize = () => {
      size.width = Math.max(1, host.clientWidth);
      size.height = Math.max(1, host.clientHeight);
      renderer.setSize(size.width, size.height, false);
      camera.aspect = size.width / size.height;

      let distance = DESKTOP_CAMERA_DISTANCE;
      if (window.innerWidth <= MOBILE_GLOBE_BREAKPOINT) {
        // Fit the sphere to the narrower field of view of the real container.
        const halfV = THREE.MathUtils.degToRad(BASE_FOV / 2);
        const halfH = Math.atan(Math.tan(halfV) * camera.aspect);
        const half = Math.min(halfV, halfH);
        distance = (GLOBE_FIT_RADIUS * GLOBE_FIT_MARGIN) / Math.sin(half);
      }
      cameraDistance = distance;
      targetTan = computeTargetTan();
      applyFov();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const lookAt = (point: LatLon) => {
      rotationTarget.x = THREE.MathUtils.degToRad(point.latitude);
      // Take the short way round from the current rotation.
      const wanted = THREE.MathUtils.degToRad(-point.longitude);
      const turns = Math.round((globe.rotation.y - wanted) / (Math.PI * 2));
      rotationTarget.y = wanted + turns * Math.PI * 2;
    };

    // Re-centres and re-zooms when the country, selection or dot data change.
    const syncView = () => {
      const positionsMap = positionsRef.current;
      const key = `${activeRegionRef.current}|${selectedIdRef.current}|${positionsMap ? positionsMap.size : 0}|${kolsRef.current.length}`;
      if (key === viewKey) return;
      const regionChanged = !viewKey.startsWith(`${activeRegionRef.current}|`)
        || viewKey.split("|").slice(2).join("|") !== key.split("|").slice(2).join("|");
      viewKey = key;
      if (!positionsMap) return;
      if (regionChanged) {
        const points = kolsRef.current
          .filter((kol) => kol.region === activeRegionRef.current)
          .map((kol) => positionsMap.get(kol.id))
          .filter((point): point is LatLon => Boolean(point));
        countryView = computeCountryView(points);
        targetTan = computeTargetTan();
        loadOutline(activeRegionRef.current);
      }
      const selected = selectedIdRef.current ? positionsMap.get(selectedIdRef.current) : undefined;
      if (selected) lookAt(selected);
      else if (countryView) lookAt(countryView.center);
    };

    let frame = 0;
    let lastFrameTime = performance.now();
    const projected = new THREE.Vector3();
    const world = new THREE.Vector3();

    const projectLocation = (point: LatLon) => {
      world.copy(latLonVector(point.latitude, point.longitude, 1.0));
      world.applyMatrix4(globe.matrixWorld);
      if (world.z <= 0.08) return null;
      projected.copy(world).project(camera);
      const x = (projected.x * 0.5 + 0.5) * size.width;
      const y = (-projected.y * 0.5 + 0.5) * size.height;
      if (x < 2 || x > size.width - 2 || y < 2 || y > size.height - 2) return null;
      return { x, y, z: world.z };
    };

    const setShown = (element: HTMLElement, shown: boolean) => {
      const value = shown ? "true" : "false";
      if (element.dataset.shown !== value) element.dataset.shown = value;
    };

    const placeTooltip = (marker: HTMLButtonElement, x: number, y: number) => {
      const card = marker.querySelector<HTMLElement>(`.${styles.markerPreview}`);
      if (!card) return;
      const cardWidth = card.offsetWidth || 140;
      const cardHeight = card.offsetHeight || 40;
      const side = x > size.width - cardWidth - 32 ? "left" : "right";
      const top = THREE.MathUtils.clamp(-cardHeight / 2, -y + 4, size.height - y - cardHeight - 4);
      card.dataset.side = side;
      card.style.left = side === "right" ? "18px" : `${-cardWidth - 18}px`;
      card.style.top = `${top}px`;
    };

    type ScreenDot = { kol: Kol; marker: HTMLButtonElement; x: number; y: number; z: number };

    /**
     * If the zoom limit still leaves dots too close, spread them apart on
     * screen (local expansion). Dots are never merged. Uses a spatial grid so
     * hundreds of dots stay cheap every frame.
     */
    const separateDots = (dots: ScreenDot[]) => {
      if (dots.length < 2) return;
      const cell = MIN_DOT_SEPARATION;
      const grid = new Map<number, number[]>();
      const keyOf = (cx: number, cy: number) => cx * 73856093 ^ cy * 19349663;
      for (let iteration = 0; iteration < 80; iteration += 1) {
        grid.clear();
        dots.forEach((dot, index) => {
          const key = keyOf(Math.floor(dot.x / cell), Math.floor(dot.y / cell));
          const bucket = grid.get(key);
          if (bucket) bucket.push(index);
          else grid.set(key, [index]);
        });
        let moved = false;
        for (let i = 0; i < dots.length; i += 1) {
          const a = dots[i];
          const cx = Math.floor(a.x / cell);
          const cy = Math.floor(a.y / cell);
          for (let ox = -1; ox <= 1; ox += 1) {
            for (let oy = -1; oy <= 1; oy += 1) {
              const bucket = grid.get(keyOf(cx + ox, cy + oy));
              if (!bucket) continue;
              for (const j of bucket) {
                if (j <= i) continue;
                const b = dots[j];
                let dx = b.x - a.x;
                let dy = b.y - a.y;
                let distance = Math.hypot(dx, dy);
                if (distance >= MIN_DOT_SEPARATION) continue;
                if (distance < 0.01) {
                  const angle = ((i * 7 + j * 13) % 24) * (Math.PI / 12);
                  dx = Math.cos(angle);
                  dy = Math.sin(angle);
                  distance = 1;
                }
                const push = (MIN_DOT_SEPARATION - distance) / 2 + 0.05;
                const ux = dx / distance;
                const uy = dy / distance;
                a.x -= ux * push; a.y -= uy * push;
                b.x += ux * push; b.y += uy * push;
                moved = true;
              }
            }
          }
        }
        for (const dot of dots) {
          dot.x = THREE.MathUtils.clamp(dot.x, 6, size.width - 6);
          dot.y = THREE.MathUtils.clamp(dot.y, 6, size.height - 6);
        }
        if (!moved) break;
      }
    };

    const animate = () => {
      frame = requestAnimationFrame(animate);
      // Safety net in case a ResizeObserver callback is missed (e.g. viewport
      // emulation / orientation change while the tab is busy).
      if (
        Math.max(1, host.clientWidth) !== size.width
        || Math.max(1, host.clientHeight) !== size.height
      ) resize();
      syncView();

      const positionsMap = positionsRef.current;
      const hasSelection = selectedIdRef.current !== null;
      const zoom = baseTan / currentTan;
      if (
        !pointer.current.dragging
        && !paused.current
        && !hasSelection
        && zoom < 1.15
        && !prefersReducedMotion.matches
      ) {
        rotationTarget.y += 0.00045;
      }
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
      lastFrameTime = now;
      // Time-based easing (same feel as the original 0.055/frame at 60 fps),
      // so the globe always settles on the country even at low frame rates.
      const turn = 1 - Math.exp(-dt / 0.3);
      globe.rotation.x += (rotationTarget.x - globe.rotation.x) * turn;
      globe.rotation.y += (rotationTarget.y - globe.rotation.y) * turn;
      globe.updateMatrixWorld(true);
      if (Math.abs(targetTan - currentTan) > currentTan * 0.0005) {
        // Time-based ease in log space: same speed at any frame rate, and
        // zooming in and out feel equally smooth (~0.5 s).
        const blend = 1 - Math.exp(-dt / 0.16);
        currentTan = Math.exp(Math.log(currentTan) + (Math.log(targetTan) - Math.log(currentTan)) * blend);
        applyFov();
      }

      // Outline: invisible at full-globe view, up to 0.32 opacity from ~5x zoom.
      const outlineOpacity = 0.32 * THREE.MathUtils.clamp((baseTan / currentTan - 1.6) / 3.4, 0, 1);
      outlineMaterial.opacity = outlineOpacity;
      outline.visible = outlineOpacity > 0.001;
      // Once zoomed in, the ocean and atmosphere shells cover the whole canvas
      // and would show its rectangular edge, so they fade out with zoom.
      const shellFade = 1 - THREE.MathUtils.clamp((baseTan / currentTan - 1.25) / 1.0, 0, 1);
      oceanMaterial.opacity = 0.025 * shellFade;
      atmosphereMaterial.opacity = 0.07 * shellFade;

      // Browse state: one dot per KOL of the active country. Selection state: no dots.
      const visible: ScreenDot[] = [];
      for (const kol of kolsRef.current) {
        const marker = markerRefs.current.get(kol.id);
        if (!marker) continue;
        const position = positionsMap?.get(kol.id);
        const point = position && kol.region === activeRegionRef.current && !hasSelection
          ? projectLocation(position)
          : null;
        if (point) visible.push({ kol, marker, ...point });
        else {
          setShown(marker, false);
          marker.dataset.preview = "false";
        }
      }
      separateDots(visible);
      for (const dot of visible) {
        const { marker } = dot;
        dot.x = THREE.MathUtils.clamp(dot.x, 4, size.width - 4);
        dot.y = THREE.MathUtils.clamp(dot.y, 4, size.height - 4);
        marker.style.transform = `translate3d(${dot.x}px, ${dot.y}px, 0) translate(-50%, -50%)`;
        marker.style.zIndex = String(Math.round((dot.z + 2) * 100));
        setShown(marker, true);
        const previewed = hoveredIdRef.current === dot.kol.id;
        marker.dataset.preview = previewed ? "true" : "false";
        if (previewed) {
          marker.style.zIndex = "999";
          placeTooltip(marker, dot.x, dot.y);
        }
      }

      // Selection state: a single avatar at the selected KOL's display point.
      const pin = avatarPinRef.current;
      if (pin) {
        const position = hasSelection ? positionsMap?.get(selectedIdRef.current ?? "") : undefined;
        const point = position ? projectLocation(position) : null;
        if (point) {
          pin.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%)`;
        }
        setShown(pin, Boolean(point));
      }

      renderer.render(scene, camera);
    };
    animate();

    const pointerDown = (event: PointerEvent) => {
      pointer.current = { dragging: true, x: event.clientX, y: event.clientY };
      // Touch keeps native vertical scrolling (touch-action: pan-y on mobile), so
      // only capture mouse/pen pointers.
      if (event.pointerType !== "touch") {
        renderer.domElement.setPointerCapture(event.pointerId);
      }
      host.classList.add(styles.dragging);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!pointer.current.dragging) return;
      const dx = event.clientX - pointer.current.x;
      const dy = event.clientY - pointer.current.y;
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;
      // Slower rotation when zoomed in, so a drag moves the map by about the same distance.
      const scale = currentTan / baseTan;
      rotationTarget.y += dx * 0.006 * scale;
      rotationTarget.x = THREE.MathUtils.clamp(
        rotationTarget.x + dy * 0.0045 * scale,
        -1.1,
        1.1,
      );
    };
    const pointerUp = (event: PointerEvent) => {
      pointer.current.dragging = false;
      host.classList.remove(styles.dragging);
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      renderer.dispose();
      landGeometry.dispose();
      landMaterial.dispose();
      outline.geometry.dispose();
      outlineMaterial.dispose();
      outlineRequest += 1;
      host.removeChild(renderer.domElement);
    };
  }, []);

  const selectedKol = selectedId ? kols.find((kol) => kol.id === selectedId) : undefined;

  return (
    <div
      ref={hostRef}
      className={styles.globeHost}
      aria-label="Interactive 3D globe showing Demo creator locations"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") paused.current = true;
      }}
      onPointerLeave={() => {
        paused.current = false;
        hoveredIdRef.current = null;
      }}
    >
      <div className={styles.globeHint}>DRAG TO ROTATE · SELECT A LOCATION</div>
      {kols.map((kol) => (
        <button
          key={kol.id}
          ref={(node) => {
            if (node) markerRefs.current.set(kol.id, node);
            else markerRefs.current.delete(kol.id);
          }}
          type="button"
          className={styles.marker}
          data-shown="false"
          tabIndex={kol.region === activeRegion && !selectedId ? 0 : -1}
          aria-hidden={kol.region !== activeRegion || Boolean(selectedId)}
          aria-label={`Select ${kol.name}, Demo creator in ${kolPlace(kol)}`}
          onPointerEnter={() => { hoveredIdRef.current = kol.id; }}
          onPointerLeave={() => {
            if (hoveredIdRef.current === kol.id) hoveredIdRef.current = null;
          }}
          onFocus={() => { hoveredIdRef.current = kol.id; }}
          onBlur={() => {
            if (hoveredIdRef.current === kol.id) hoveredIdRef.current = null;
          }}
          onClick={() => {
            hoveredIdRef.current = null;
            onSelect(kol);
          }}
        >
          <span className={styles.markerDot} />
          <span className={styles.markerPreview}>
            <strong>{kol.name}</strong>
            <small>{countryLabel(kol.region)}</small>
          </span>
        </button>
      ))}
      <button
        ref={avatarPinRef}
        type="button"
        className={styles.avatarPin}
        data-shown="false"
        tabIndex={selectedKol ? 0 : -1}
        aria-hidden={!selectedKol}
        aria-label={selectedKol ? `${selectedKol.name}, ${kolPlace(selectedKol)}. Show all locations` : undefined}
        onClick={onClearSelection}
      >
        {selectedKol ? (
          <Image key={selectedKol.id} src={selectedKol.avatar} alt="" width={40} height={40} unoptimized />
        ) : null}
      </button>
    </div>
  );
}

export default function ExperienceV2() {
  const [kols, setKols] = useState<Kol[]>(BASE_KOLS);
  const [placement, setPlacement] = useState<{ kols: Kol[]; positions: Map<string, LatLon> } | null>(null);
  const regions = useMemo<Region[]>(() => {
    const byCode = new Map<CountryCode, Region>();
    for (const kol of kols) {
      const region = byCode.get(kol.region)
        ?? { code: kol.region, label: countryLabel(kol.region), count: 0 };
      region.count += 1;
      byCode.set(kol.region, region);
    }
    return [...byCode.values()];
  }, [kols]);
  const [activeRegion, setActiveRegion] = useState<CountryCode>(() => BASE_KOLS[0]?.region ?? "TW");
  // null = country browse state (dots); an id = person selection state (avatar).
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // KOL shown in the right panels. Follows the selection; on country switch it
  // shows the new country's first creator without selecting anyone.
  const [panelId, setPanelId] = useState(() => BASE_KOLS[0]?.id ?? "");
  const [presetIndex, setPresetIndex] = useState(0);

  // Optional test data (?kolTest=TW:200,SG:50) replaces the real list.
  useEffect(() => {
    const spec = new URLSearchParams(window.location.search).get("kolTest");
    if (!spec) return;
    const testKols = buildTestKols(spec);
    if (!testKols.length) return;
    // Deferred so the first render always matches the server-rendered page.
    queueMicrotask(() => {
      setKols(testKols);
      setActiveRegion(testKols[0].region);
      setPanelId(testKols[0].id);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    placeKols(kols).then((result) => {
      if (!cancelled) setPlacement({ kols, positions: result });
    });
    return () => { cancelled = true; };
  }, [kols]);

  // Only use positions computed for the current KOL list.
  const positions = placement?.kols === kols ? placement.positions : null;
  const region = regions.find((item) => item.code === activeRegion) ?? regions[0];
  const selectedKol = kols.find((kol) => kol.id === panelId) ?? kols[0];
  const regionKols = useMemo(
    () => kols.filter((kol) => kol.region === activeRegion),
    [kols, activeRegion],
  );
  // Seeded by KOL id: the same KOL always gets the same three routines.
  const presetLibrary = useMemo(() => buildPresetLibrary(kols, OFFICIAL_PRESETS), [kols]);
  const selectedPresets = presetLibrary.get(selectedKol.id) ?? [];
  const selectedPreset: Preset | undefined = selectedPresets[presetIndex] ?? selectedPresets[0];
  const toPercent = (value: number) => Math.round((value / 255) * 100);
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    railRef.current?.scrollTo({ left: 0 });
  }, [activeRegion]);

  const selectKol = useCallback((kol: Kol) => {
    setActiveRegion(kol.region);
    setSelectedId(kol.id);
    setPanelId(kol.id);
    setPresetIndex(0);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedId(null);
  }, []);

  const selectRegion = (code: CountryCode) => {
    const first = kols.find((kol) => kol.region === code && !kol.isPlaceholder)
      ?? kols.find((kol) => kol.region === code);
    setActiveRegion(code);
    setSelectedId(null);
    if (first) setPanelId(first.id);
    setPresetIndex(0);
  };

  return (
    <div className={styles.root}>
      <div className={styles.globeStage}>
        <Globe3D
          kols={kols}
          positions={positions}
          selectedId={selectedId}
          activeRegion={activeRegion}
          onSelect={selectKol}
          onClearSelection={clearSelection}
        />
        <h2 className={`${styles.heroTitle} contentSectionHeroTitle experienceHeroTitle`}>
          <span className="experienceHeroBeauty">BEAUTY</span>
          <br />
          <span className="experienceHeroExperience">EXPERIENCE</span>
        </h2>
      </div>

      <div className={styles.panelGrid}>
        <article className={styles.column} aria-labelledby="kol-experience-title">
          <div className={styles.columnMeta}>
            <span>01</span>
            <span id="kol-experience-title">KOL EXPERIENCE</span>
          </div>
          <div className={styles.glassPanel}>
            <div className={styles.profileImageWrap}>
              <Image
                src={selectedKol.avatar}
                alt={`${selectedKol.name}, fictional Demo creator`}
                fill
                loading="eager"
                sizes="(max-width: 700px) 90vw, 25vw"
                unoptimized
              />
              <span>DEMO PROFILE</span>
            </div>
            <div className={styles.profileHeading}>
              <div>
                <h3>{selectedKol.name}</h3>
                <p>{kolPlace(selectedKol)}, {selectedKol.region}</p>
              </div>
              <span className={styles.demoBadge}>DEMO</span>
            </div>
            <div className={styles.tags}>
              <span>{selectedKol.profession}</span>
              <span>Skin Care</span>
              <span>{selectedKol.regionLabel ?? countryLabel(selectedKol.region)}</span>
            </div>
            <p className={styles.bio}>{selectedKol.bio}</p>
            <div className={styles.preference}>
              <small>SKIN CARE PREFERENCE</small>
              <p>{selectedKol.skinCarePreference}.</p>
            </div>
            <p className={styles.disclaimer}>Fictional Demo data. No real partnership, audience metric, or efficacy claim.</p>
          </div>
        </article>

        <article className={styles.column} aria-labelledby="routine-title">
          <div className={styles.columnMeta}>
            <span>02</span>
            <span id="routine-title">MY ROUTINE</span>
          </div>
          <div className={`${styles.glassPanel} ${styles.routinePanel}`}>
            <div className={styles.presetTabs} role="tablist" aria-label="Demo routines">
              {selectedPresets.map((preset, index) => (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={presetIndex === index}
                  className={presetIndex === index ? styles.presetTabActive : ""}
                  onClick={() => setPresetIndex(index)}
                >
                  {index + 1}
                </button>
              ))}
            </div>
            {selectedPreset ? (
              <>
                <div className={styles.routineHeading}>
                  <div>
                    <h3>{selectedPreset.name}</h3>
                    <p>{selectedPreset.source === "official" ? "OFFICIAL ROUTINE" : "DEMO DISPLAY ROUTINE"}</p>
                  </div>
                  <strong>{padTime(selectedPreset.totalDuration)}</strong>
                </div>
                <p className={styles.presetDescription}>{selectedPreset.description}</p>
                <div className={styles.steps}>
                  {selectedPreset.steps.map((step, index) => (
                    <div className={styles.step} key={`${selectedPreset.id}-${index}`}>
                      <div className={styles.stepIcon}>{step.function.includes("NIR") ? "✳" : step.function.includes("Heat") ? "♨" : "◌"}</div>
                      <div className={styles.stepBody}>
                        <div><strong>{step.function}</strong><span>{step.level ? `LV ${step.level}` : "ASSIST"}</span></div>
                        <div className={styles.progress}><span style={{ width: `${Math.min(100, step.duration / 1.8)}%` }} /></div>
                      </div>
                      <strong>{padTime(step.duration)}</strong>
                    </div>
                  ))}
                </div>
                <div className={styles.lightSettings}>
                  <span><i className={styles.redDot} />RED {toPercent(selectedPreset.steps[0].red)}%</span>
                  <span><i className={styles.yellowDot} />YELLOW {toPercent(selectedPreset.steps[0].yellow)}%</span>
                  <span><i className={styles.blueDot} />BLUE {toPercent(selectedPreset.steps[0].blue)}%</span>
                  <span>{selectedPreset.steps[0].displayLabel} · {selectedPreset.steps[0].brightness}%</span>
                </div>
              </>
            ) : (
              <p className={styles.presetDescription}>No routine has been published for this creator yet.</p>
            )}
            <button className={styles.previewOnly} type="button" disabled>
              PREVIEW ONLY · DEVICE TRANSFER DISABLED
            </button>
            <p className={styles.schemaNote}>
              {selectedPreset?.source === "official"
                ? "Official preset within LUMINA A1 limits."
                : "Auto-generated Demo routine within LUMINA A1 limits (max 180 s per step, 270 s in total). Not safety-verified, not sent to any device, and not a recommendation by this creator."}
            </p>
          </div>
        </article>
      </div>

      <div
        className={styles.regionTabs}
        role="tablist"
        aria-label="Creator regions"
        data-many={regions.length > 4 ? "true" : "false"}
        style={{ "--region-count": regions.length } as CSSProperties}
      >
        {regions.map((item) => (
          <button
            key={item.code}
            type="button"
            role="tab"
            aria-selected={activeRegion === item.code}
            className={activeRegion === item.code ? styles.regionActive : ""}
            onClick={() => selectRegion(item.code)}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      <div className={styles.avatarRailWrap}>
        <span className={styles.railLabel}>{region?.label} · {regionKols.length} DEMO CREATORS</span>
        <div ref={railRef} className={styles.avatarRail} aria-label={`${region?.label ?? ""} Demo creator list`}>
          {regionKols.map((kol) => (
            <button
              key={kol.id}
              type="button"
              className={selectedId === kol.id ? styles.avatarSelected : ""}
              aria-label={`Select ${kol.name}, ${kolPlace(kol)}`}
              aria-pressed={selectedId === kol.id}
              onClick={() => selectKol(kol)}
            >
              <Image src={kol.avatar} alt="" width={50} height={50} unoptimized />
              {kol.isPlaceholder ? <span>DEMO</span> : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
