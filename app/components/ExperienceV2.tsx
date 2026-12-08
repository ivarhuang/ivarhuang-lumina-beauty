"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geoContains } from "d3-geo";
import Image from "next/image";
import * as THREE from "three";
import { feature } from "topojson-client";
import landTopology from "world-atlas/land-110m.json";
import kolData from "@/public/experience/data/kol.json";
import presetData from "@/public/experience/data/presets.json";
import regionData from "@/public/experience/data/regions.json";
import styles from "./ExperienceV2.module.css";

type RegionCode = "TW" | "CN" | "JP";

type Kol = {
  id: string;
  region: RegionCode;
  regionLabel: string;
  city: string;
  latitude: number;
  longitude: number;
  name: string;
  profession: string;
  bio: string;
  skinCarePreference: string;
  avatar: string;
  presetIds: string[];
  isDemo: boolean;
  isPlaceholder: boolean;
};

type PresetStep = {
  mode: number;
  function: string;
  level: number;
  heat: boolean;
  nir: boolean;
  red: number;
  yellow: number;
  blue: number;
  brightness: number;
  display: number;
  displayLabel: string;
  duration: number;
};

type Preset = {
  id: string;
  kolId: string;
  name: string;
  sourceSchema: string;
  validationStatus: string;
  deviceTransferEnabled: false;
  totalDuration: number;
  steps: PresetStep[];
};

type Region = {
  code: RegionCode;
  label: string;
  count: number;
  camera: { latitude: number; longitude: number };
};

const KOLS = kolData as Kol[];
const PRESETS = presetData as Preset[];
const REGIONS = regionData as Region[];

const padTime = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function latLonVector(latitude: number, longitude: number, radius = 1) {
  const lat = THREE.MathUtils.degToRad(latitude);
  const lon = THREE.MathUtils.degToRad(longitude);
  return new THREE.Vector3(
    radius * Math.cos(lat) * Math.sin(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.cos(lon),
  );
}

function createLandPoints() {
  const topology = landTopology as unknown as {
    objects: { land: object };
  };
  const land = feature(
    landTopology as never,
    topology.objects.land as never,
  ) as never;
  const points: number[] = [];

  for (let latitude = -82; latitude <= 82; latitude += 2.15) {
    const longitudeStep = Math.min(
      8,
      2.15 / Math.max(0.28, Math.cos(THREE.MathUtils.degToRad(latitude))),
    );
    for (let longitude = -180; longitude < 180; longitude += longitudeStep) {
      if (!geoContains(land, [longitude, latitude])) continue;
      const point = latLonVector(latitude, longitude, 1.012);
      points.push(point.x, point.y, point.z);
    }
  }

  return new Float32Array(points);
}

const MOBILE_GLOBE_BREAKPOINT = 700;
// Desktop keeps its original camera distance; small containers back the camera
// off until the whole sphere (incl. atmosphere and pins) fits inside the canvas.
const DESKTOP_CAMERA_DISTANCE = 3.1;
const GLOBE_FIT_RADIUS = 1.1;
const GLOBE_FIT_MARGIN = 1.04;

function Globe3D({
  selectedId,
  activeRegion,
  focus,
  focusRevision,
  onSelect,
  onClearSelection,
}: {
  selectedId: string | null;
  activeRegion: RegionCode;
  focus: Region["camera"];
  focusRevision: number;
  onSelect: (kol: Kol) => void;
  onClearSelection: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const markerRefs = useRef(new Map<string, HTMLButtonElement>());
  const avatarPinRef = useRef<HTMLButtonElement>(null);
  const rotationTarget = useRef({
    x: THREE.MathUtils.degToRad(focus.latitude),
    y: THREE.MathUtils.degToRad(-focus.longitude),
  });
  const activeRegionRef = useRef(activeRegion);
  const selectedIdRef = useRef(selectedId);
  const hoveredIdRef = useRef<string | null>(null);
  const pointer = useRef({ dragging: false, x: 0, y: 0 });
  const paused = useRef(false);

  useEffect(() => {
    activeRegionRef.current = activeRegion;
    selectedIdRef.current = selectedId;
    rotationTarget.current = {
      x: THREE.MathUtils.degToRad(focus.latitude),
      y: THREE.MathUtils.degToRad(-focus.longitude),
    };
  }, [activeRegion, focus.latitude, focus.longitude, focusRevision, selectedId]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.05, DESKTOP_CAMERA_DISTANCE);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.prepend(renderer.domElement);

    const globe = new THREE.Group();
    globe.rotation.set(rotationTarget.current.x, rotationTarget.current.y, 0);
    scene.add(globe);

    const ocean = new THREE.Mesh(
      new THREE.SphereGeometry(0.996, 64, 64),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.025,
        depthWrite: false,
      }),
    );
    globe.add(ocean);

    const landGeometry = new THREE.BufferGeometry();
    landGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(createLandPoints(), 3),
    );
    const landMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.018,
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

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.065, 48, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
      }),
    );
    globe.add(atmosphere);

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const size = { width: 1, height: 1 };
    const resize = () => {
      size.width = Math.max(1, host.clientWidth);
      size.height = Math.max(1, host.clientHeight);
      renderer.setSize(size.width, size.height, false);
      camera.aspect = size.width / size.height;

      let distance = DESKTOP_CAMERA_DISTANCE;
      if (window.innerWidth <= MOBILE_GLOBE_BREAKPOINT) {
        // Fit the sphere to the narrower field of view of the real container.
        const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
        const halfH = Math.atan(Math.tan(halfV) * camera.aspect);
        const half = Math.min(halfV, halfH);
        distance = (GLOBE_FIT_RADIUS * GLOBE_FIT_MARGIN) / Math.sin(half);
      }
      camera.position.set(0, 0.05 * (distance / DESKTOP_CAMERA_DISTANCE), distance);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    let frame = 0;
    const projected = new THREE.Vector3();
    const world = new THREE.Vector3();

    const projectLocation = (latitude: number, longitude: number) => {
      world.copy(latLonVector(latitude, longitude, 1.075));
      world.applyMatrix4(globe.matrixWorld);
      if (world.z <= 0.08) return null;
      projected.copy(world).project(camera);
      return {
        x: (projected.x * 0.5 + 0.5) * size.width,
        y: (-projected.y * 0.5 + 0.5) * size.height,
        z: world.z,
      };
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

    const animate = () => {
      frame = requestAnimationFrame(animate);
      // Safety net in case a ResizeObserver callback is missed (e.g. viewport
      // emulation / orientation change while the tab is busy).
      if (
        Math.max(1, host.clientWidth) !== size.width
        || Math.max(1, host.clientHeight) !== size.height
      ) resize();
      const hasSelection = selectedIdRef.current !== null;
      if (
        !pointer.current.dragging
        && !paused.current
        && !hasSelection
        && !prefersReducedMotion.matches
      ) {
        rotationTarget.current.y += 0.00045;
      }
      globe.rotation.x += (rotationTarget.current.x - globe.rotation.x) * 0.055;
      globe.rotation.y += (rotationTarget.current.y - globe.rotation.y) * 0.055;
      globe.updateMatrixWorld(true);

      // Browse state: one dot per KOL of the active region. Selection state: no dots.
      for (const kol of KOLS) {
        const marker = markerRefs.current.get(kol.id);
        if (!marker) continue;
        const inRegion = kol.region === activeRegionRef.current;
        const point = inRegion && !hasSelection
          ? projectLocation(kol.latitude, kol.longitude)
          : null;
        if (point) {
          marker.style.transform = `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%)`;
          marker.style.zIndex = String(Math.round((point.z + 2) * 100));
        }
        setShown(marker, Boolean(point));
        const previewed = Boolean(point) && hoveredIdRef.current === kol.id;
        marker.dataset.preview = previewed ? "true" : "false";
        if (previewed && point) placeTooltip(marker, point.x, point.y);
      }

      // Selection state: a single avatar at the selected KOL's location.
      const pin = avatarPinRef.current;
      if (pin) {
        const kol = hasSelection
          ? KOLS.find((item) => item.id === selectedIdRef.current)
          : undefined;
        const point = kol ? projectLocation(kol.latitude, kol.longitude) : null;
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
      rotationTarget.current.y += dx * 0.006;
      rotationTarget.current.x = THREE.MathUtils.clamp(
        rotationTarget.current.x + dy * 0.0045,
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
      host.removeChild(renderer.domElement);
    };
  }, []);

  const selectedKol = selectedId ? KOLS.find((kol) => kol.id === selectedId) : undefined;

  return (
    <div
      ref={hostRef}
      className={styles.globeHost}
      aria-label="Interactive 3D globe showing Demo creator locations in East Asia"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") paused.current = true;
      }}
      onPointerLeave={() => {
        paused.current = false;
        hoveredIdRef.current = null;
      }}
    >
      <div className={styles.globeHint}>DRAG TO ROTATE · SELECT A LOCATION</div>
      {KOLS.map((kol) => (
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
          aria-label={`Select ${kol.name}, Demo creator in ${kol.city}`}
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
            <small>{kol.city}</small>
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
        aria-label={selectedKol ? `${selectedKol.name}, ${selectedKol.city}. Show all locations` : undefined}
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
  const [activeRegion, setActiveRegion] = useState<RegionCode>("TW");
  // null = region browse state (dots); an id = person selection state (avatar).
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // KOL shown in the right panels. Follows the selection; on region switch it
  // shows the new region's first creator without selecting anyone.
  const [panelId, setPanelId] = useState(
    () => KOLS.find((kol) => kol.region === "TW")?.id ?? KOLS[0].id,
  );
  const [focusPoint, setFocusPoint] = useState<Region["camera"]>(REGIONS[0].camera);
  const [focusRevision, setFocusRevision] = useState(0);
  const [presetIndex, setPresetIndex] = useState(0);

  const region = REGIONS.find((item) => item.code === activeRegion) ?? REGIONS[0];
  const selectedKol = KOLS.find((kol) => kol.id === panelId) ?? KOLS[0];
  const regionKols = useMemo(
    () => KOLS.filter((kol) => kol.region === activeRegion),
    [activeRegion],
  );
  const regionCounts = useMemo(() => {
    const counts = new Map<RegionCode, number>();
    for (const kol of KOLS) counts.set(kol.region, (counts.get(kol.region) ?? 0) + 1);
    return counts;
  }, []);
  const selectedPresets = useMemo(
    () => PRESETS.filter((preset) => preset.kolId === selectedKol.id),
    [selectedKol.id],
  );
  const selectedPreset = selectedPresets[presetIndex] ?? selectedPresets[0];
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    railRef.current?.scrollTo({ left: 0 });
  }, [activeRegion]);

  const selectKol = useCallback((kol: Kol) => {
    setActiveRegion(kol.region);
    setSelectedId(kol.id);
    setPanelId(kol.id);
    setFocusPoint({ latitude: kol.latitude, longitude: kol.longitude });
    setFocusRevision((value) => value + 1);
    setPresetIndex(0);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedId(null);
  }, []);

  const selectRegion = (code: RegionCode) => {
    const first = KOLS.find((kol) => kol.region === code && !kol.isPlaceholder)
      ?? KOLS.find((kol) => kol.region === code);
    setActiveRegion(code);
    setSelectedId(null);
    if (first) setPanelId(first.id);
    const nextRegion = REGIONS.find((item) => item.code === code);
    if (nextRegion) setFocusPoint({ ...nextRegion.camera });
    setFocusRevision((value) => value + 1);
    setPresetIndex(0);
  };

  return (
    <div className={styles.root}>
      <div className={styles.globeStage}>
        <Globe3D
          selectedId={selectedId}
          activeRegion={activeRegion}
          focus={focusPoint}
          focusRevision={focusRevision}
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
                <p>{selectedKol.city}, {selectedKol.region}</p>
              </div>
              <span className={styles.demoBadge}>DEMO</span>
            </div>
            <div className={styles.tags}>
              <span>{selectedKol.profession}</span>
              <span>Skin Care</span>
              <span>{selectedKol.regionLabel}</span>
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
            <div className={styles.routineHeading}>
              <div>
                <h3>{selectedPreset.name}</h3>
                <p>DEMO DISPLAY ROUTINE</p>
              </div>
              <strong>{padTime(selectedPreset.totalDuration)}</strong>
            </div>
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
              <span><i className={styles.redDot} />RED {selectedPreset.steps[0].red}%</span>
              <span><i className={styles.yellowDot} />YELLOW {selectedPreset.steps[0].yellow}%</span>
              <span><i className={styles.blueDot} />BLUE {selectedPreset.steps[0].blue}%</span>
              <span>{selectedPreset.steps[0].displayLabel}</span>
            </div>
            <button className={styles.previewOnly} type="button" disabled>
              PREVIEW ONLY · DEVICE TRANSFER DISABLED
            </button>
            <p className={styles.schemaNote}>Uses the existing LUMINA step fields and mode enum. Demo preset has not been approved for device transfer.</p>
          </div>
        </article>
      </div>

      <div className={styles.regionTabs} role="tablist" aria-label="Creator regions">
        {REGIONS.map((item) => (
          <button
            key={item.code}
            type="button"
            role="tab"
            aria-selected={activeRegion === item.code}
            className={activeRegion === item.code ? styles.regionActive : ""}
            onClick={() => selectRegion(item.code)}
          >
            {item.label} ({regionCounts.get(item.code) ?? 0})
          </button>
        ))}
      </div>

      <div className={styles.avatarRailWrap}>
        <span className={styles.railLabel}>{region.label} · {regionKols.length} DEMO CREATORS</span>
        <div ref={railRef} className={styles.avatarRail} aria-label={`${region.label} Demo creator list`}>
          {regionKols.map((kol) => (
            <button
              key={kol.id}
              type="button"
              className={selectedId === kol.id ? styles.avatarSelected : ""}
              aria-label={`Select ${kol.name}, ${kol.city}`}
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
