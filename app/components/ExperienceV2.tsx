"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import kolData from "@/public/experience/data/kol.json";
import presetData from "@/public/experience/data/presets.json";
import { countryLabel } from "./kolPlacement";
import { buildPresetLibrary, type Preset, type PresetStep } from "./presetGenerator";
import { ASIA_BOUNDS, ASIA_DOT_STEP, ASIA_DOTS } from "./asiaDots";
import styles from "./ExperienceV2.module.css";

type CountryCode = "TW" | "CN" | "JP";
type RegionCode = "ALL" | CountryCode;
type ProductCode = "U27" | "V34" | "A13" | "A25" | "T02" | "L06" | "C01";

type Kol = {
  id: string;
  region: CountryCode;
  regionLabel?: string;
  city?: string;
  latitude: number;
  longitude: number;
  name: string;
  profession: string;
  bio: string;
  skinCarePreference: string;
  avatar: string;
  isDemo: boolean;
  isPlaceholder: boolean;
  presetMode?: "auto" | "official";
};

type SkincareProduct = { code: ProductCode; name: string; image: string };

const KOLS = kolData as unknown as Kol[];
const OFFICIAL_PRESETS = (presetData as unknown as Preset[]).filter(
  (preset) => preset.source === "official",
);

// Existing SKINCARE collection resources; no generated product art is used.
const SKINCARE_PRODUCTS: readonly SkincareProduct[] = [
  { code: "U27", name: "Tinted Sunscreen", image: "/skincare/u27.webp" },
  { code: "V34", name: "Serum Recovery", image: "/skincare/v34.webp" },
  { code: "A13", name: "Hydrating Cleanser", image: "/skincare/a13.webp" },
  { code: "A25", name: "Brightening Serum", image: "/skincare/a25.webp" },
  { code: "T02", name: "Soothing Cream", image: "/skincare/t02.webp" },
  { code: "L06", name: "Firming Serum", image: "/skincare/l06.webp" },
  { code: "C01", name: "Barrier Cream", image: "/skincare/c01.webp" },
] as const;

/** Replace entries when a KOL/routine pairing is confirmed. Each preset is independent. */
const DEMO_PRODUCT_PAIR_OVERRIDES: Partial<Record<string, readonly [ProductCode, ProductCode]>> = {
  "TW_01-P1": ["A25", "U27"],
  "TW_01-P2": ["V34", "C01"],
  "TW_01-P3": ["A13", "T02"],
};

const REGION_ORDER: RegionCode[] = ["ALL", "TW", "CN", "JP"];
const padTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const kolPlace = (kol: Kol) => kol.city ?? countryLabel(kol.region);

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const productPairFor = (kol: Kol, preset?: Preset) => {
  const override = preset ? DEMO_PRODUCT_PAIR_OVERRIDES[preset.id] : undefined;
  const codes = SKINCARE_PRODUCTS.map((product) => product.code);
  const seed = hashString(`${kol.id}:${preset?.id ?? "default"}`);
  const firstCode = override?.[0] ?? codes[seed % codes.length];
  const candidate = codes[(seed + 3) % codes.length];
  const secondCode = override?.[1] ?? (candidate === firstCode ? codes[(seed + 4) % codes.length] : candidate);
  return [firstCode, secondCode].map((code) => SKINCARE_PRODUCTS.find((product) => product.code === code)!);
};

/* ---------- dotted map (equirectangular, see scripts/generate-asia-dots.mjs) ---------- */
const MAP_W = 520;
const MAP_SCALE = MAP_W / (ASIA_BOUNDS.east - ASIA_BOUNDS.west);
const MAP_H = Math.round((ASIA_BOUNDS.north - ASIA_BOUNDS.south) * MAP_SCALE);
const project = (longitude: number, latitude: number) => ({
  x: (longitude - ASIA_BOUNDS.west) * MAP_SCALE,
  y: (ASIA_BOUNDS.north - latitude) * MAP_SCALE,
});
/** every land dot as one path ("M x y h0" + round caps = a dot) */
const LAND_PATH = ASIA_DOTS.map(([lon, lat]) => {
  const { x, y } = project(lon, lat);
  return `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
}).join("");
const DOT_SIZE = ASIA_DOT_STEP * MAP_SCALE * 0.42;
/** country names, placed like the mock-up */
const COUNTRY_LABELS: readonly { label: string; lon: number; lat: number; anchor: "start" | "end" | "middle" }[] = [
  { label: "CHINA", lon: 108, lat: 37.5, anchor: "middle" },
  { label: "JAPAN", lon: 143.5, lat: 44.8, anchor: "end" },
  { label: "TAIWAN", lon: 123.2, lat: 21.4, anchor: "start" },
];
/** cities always labelled on the map (the selected creator's city is labelled too) */
const LABELLED_CITIES = new Set(["Chengdu", "Shanghai", "Beijing", "Tokyo", "Osaka", "Taipei"]);

const handleMapKey = (event: React.KeyboardEvent<SVGGElement>, select: () => void) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    select();
  }
};

/* ---------- routine step icons (one per device mode) ---------- */
type IconTone = "warm" | "light" | "soft";
const stepTone = (step: PresetStep): IconTone =>
  step.mode === 7 || step.heat || step.mode === 8 || step.nir ? "warm" : step.mode === 6 ? "light" : "soft";

function StepIcon({ mode }: { mode: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const bolt = <path {...common} d="M13.5 3 9 12h4l-2.5 9" />;
  const drop = <path {...common} d="M12 3.5c3 4 5 6.7 5 9.4a5 5 0 0 1-10 0c0-2.7 2-5.4 5-9.4Z" />;
  const waves = <path {...common} d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" />;
  switch (mode) {
    case 1: return <svg viewBox="0 0 24 24" aria-hidden="true">{drop}</svg>;
    case 2: return <svg viewBox="0 0 24 24" aria-hidden="true">{bolt}</svg>;
    case 3: return <svg viewBox="0 0 24 24" aria-hidden="true">{waves}<circle cx="12" cy="12" r="1.3" fill="currentColor" /></svg>;
    case 4: return <svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(-3.2 0) scale(.9)">{drop}</g><path {...common} d="M19 6.5 16.6 11.5h2.4l-1.6 5" /></svg>;
    case 5: return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M7.5 8.5a5 5 0 0 0 0 7M4.6 5.6a9 9 0 0 0 0 12.8" /><circle cx="10.6" cy="12" r="1.2" fill="currentColor" /><path {...common} d="M17.5 5 14.8 11h3l-2 7" /></svg>;
    case 6: return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="3.6" /><path {...common} d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6" /></svg>;
    case 7: return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M10 4.5a2 2 0 0 1 4 0v8.7a4 4 0 1 1-4 0Z" /><circle cx="12" cy="16.4" r="1.6" fill="currentColor" /><path {...common} d="M12 15V9" /></svg>;
    case 8: return <svg viewBox="0 0 24 24" aria-hidden="true"><path {...common} d="M4 8c2-1.6 3.4-1.6 5.3 0S12.7 9.6 14.6 8s3.4-1.6 5.4 0M4 12c2-1.6 3.4-1.6 5.3 0s3.4 1.6 5.3 0 3.4-1.6 5.4 0M4 16c2-1.6 3.4-1.6 5.3 0s3.4 1.6 5.3 0 3.4-1.6 5.4 0" /></svg>;
    default: return <svg viewBox="0 0 24 24" aria-hidden="true"><circle {...common} cx="12" cy="12" r="5" /></svg>;
  }
}

/** demo playback runs faster than real time so the whole routine can be watched */
const PREVIEW_SPEED = 8;

export default function ExperienceV2() {
  const [activeRegion, setActiveRegion] = useState<RegionCode>("ALL");
  const [selectedId, setSelectedId] = useState(KOLS[0]?.id ?? "");
  const [presetIndex, setPresetIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);
  const presetLibrary = useMemo(() => buildPresetLibrary(KOLS, OFFICIAL_PRESETS), []);
  const selectedKol = KOLS.find((kol) => kol.id === selectedId) ?? KOLS[0];
  const selectedPresets = presetLibrary.get(selectedKol.id) ?? [];
  const selectedPreset = selectedPresets[presetIndex] ?? selectedPresets[0];
  const pairedProducts = productPairFor(selectedKol, selectedPreset);
  const visibleKols = activeRegion === "ALL" ? KOLS : KOLS.filter((kol) => kol.region === activeRegion);
  const total = selectedPreset?.totalDuration ?? 0;
  const firstName = selectedKol.name.split(" ")[0];

  /* the step being shown by the demo preview */
  const stepEnds = (selectedPreset?.steps ?? []).reduce<number[]>(
    (ends, step) => [...ends, (ends.at(-1) ?? 0) + step.duration],
    [],
  );
  const activeStep = playing || elapsed > 0 ? stepEnds.findIndex((end) => elapsed < end) : -1;

  useEffect(() => {
    if (!playing) return;
    const started = performance.now() - (elapsed * 1000) / PREVIEW_SPEED;
    let frame = 0;
    const tick = (now: number) => {
      const next = Math.min(total, ((now - started) / 1000) * PREVIEW_SPEED);
      setElapsed(next);
      if (next >= total) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // elapsed is read once when playback (re)starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total]);

  const resetPreview = () => {
    setPlaying(false);
    setElapsed(0);
  };

  const selectKol = (kol: Kol) => {
    setSelectedId(kol.id);
    setPresetIndex(0);
    resetPreview();
  };

  const selectPreset = (index: number) => {
    setPresetIndex(index);
    resetPreview();
  };

  const selectRegion = (region: RegionCode) => {
    const first = region === "ALL" ? KOLS[0] : KOLS.find((kol) => kol.region === region);
    setActiveRegion(region);
    if (first) setSelectedId(first.id);
    setPresetIndex(0);
    resetPreview();
    railRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  const scrollRail = (direction: 1 | -1) => {
    const rail = railRef.current;
    if (rail) rail.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: "smooth" });
  };

  const togglePreview = () => {
    if (!selectedPreset) return;
    if (playing) setPlaying(false);
    else {
      if (elapsed >= total) setElapsed(0);
      setPlaying(true);
    }
  };

  /* keep the selected creator's card in view (map clicks, region changes) */
  useEffect(() => {
    const rail = railRef.current;
    const card = rail?.querySelector<HTMLElement>(`[data-kol="${selectedKol.id}"]`);
    if (!rail || !card) return;
    const left = card.offsetLeft - rail.offsetLeft;
    if (left < rail.scrollLeft || left + card.offsetWidth > rail.scrollLeft + rail.clientWidth) {
      rail.scrollTo({ left: left - rail.clientWidth / 2 + card.offsetWidth / 2, behavior: "smooth" });
    }
  }, [selectedKol.id, activeRegion]);

  return (
    <div className={styles.root} aria-label="TERRAIN Experience">
      {/* ---------- left: title + large portrait ---------- */}
      <section className={styles.intro} aria-labelledby="experience-title">
        <div className={styles.eyebrow}>EXPERIENCE <span aria-hidden="true" /></div>
        <h1 id="experience-title">Shared Rituals.</h1>
        <p className={styles.lede}>Discover how creators across Asia shape their daily skincare rituals with TERRAIN.</p>
        <div className={styles.portrait}>
          <Image key={selectedKol.id} src={selectedKol.avatar} alt={`${selectedKol.name}, fictional demo creator`} fill sizes="(max-width: 760px) 92vw, 34vw" loading="eager" unoptimized />
          <small>DEMO PROFILE</small>
        </div>
      </section>

      {/* ---------- right: creators, profile, routine, pairing ---------- */}
      <section className={styles.main} aria-label="Selected creator experience">
        <div className={styles.browse}>
          <div className={styles.browseLeft}>
            <div className={styles.filters} role="tablist" aria-label="Creator regions">
              {REGION_ORDER.map((code) => {
                const count = code === "ALL" ? KOLS.length : KOLS.filter((kol) => kol.region === code).length;
                const label = code === "ALL" ? "ALL" : countryLabel(code);
                return (
                  <button key={code} type="button" role="tab" aria-selected={activeRegion === code} className={activeRegion === code ? styles.activeFilter : ""} onClick={() => selectRegion(code)}>
                    {label} ({count})
                  </button>
                );
              })}
            </div>
            <div className={styles.railWrap}>
              <button type="button" className={styles.railArrow} aria-label="Previous creators" onClick={() => scrollRail(-1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" /></svg>
              </button>
              <div ref={railRef} className={styles.rail} aria-label="Demo creator list">
                {visibleKols.map((kol) => (
                  <button key={kol.id} data-kol={kol.id} type="button" className={`${styles.card} ${kol.id === selectedKol.id ? styles.activeCard : ""}`} aria-pressed={kol.id === selectedKol.id} aria-label={`Select ${kol.name}, ${kolPlace(kol)}`} onClick={() => selectKol(kol)}>
                    <span className={styles.cardImage}><Image src={kol.avatar} alt="" fill sizes="120px" unoptimized /></span>
                    <span className={styles.cardName}>{kol.name}</span>
                    <span className={styles.cardPlace}>{kolPlace(kol)}, {kol.region}</span>
                  </button>
                ))}
              </div>
              <button type="button" className={styles.railArrow} aria-label="More creators" onClick={() => scrollRail(1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
              </button>
            </div>
          </div>

          <div className={styles.map}>
            <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img" aria-label="Map of TERRAIN creators in Asia">
              <path className={styles.land} d={LAND_PATH} strokeWidth={DOT_SIZE} />
              {COUNTRY_LABELS.map((country) => {
                const { x, y } = project(country.lon, country.lat);
                return <text key={country.label} className={styles.countryLabel} x={x} y={y} textAnchor={country.anchor}>{country.label}</text>;
              })}
              {KOLS.map((kol) => {
                const { x, y } = project(kol.longitude, kol.latitude);
                const selected = kol.id === selectedKol.id;
                const visible = activeRegion === "ALL" || kol.region === activeRegion;
                const labelled = selected || (visible && LABELLED_CITIES.has(kol.city ?? ""));
                return (
                  <g key={kol.id} className={`${styles.pin} ${selected ? styles.selectedPin : ""} ${visible ? "" : styles.dimPin}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} role="button" tabIndex={visible ? 0 : -1} aria-label={`Select ${kol.name}, ${kolPlace(kol)}`} onClick={() => visible && selectKol(kol)} onKeyDown={(event) => visible && handleMapKey(event, () => selectKol(kol))}>
                    <circle className={styles.pinHit} r="12" />
                    {selected && <circle className={styles.pinRing} r="11" />}
                    <circle className={styles.pinDot} r={selected ? 5.5 : 3.8} />
                    {labelled && <text x="10" y="5">{kolPlace(kol).toUpperCase()}</text>}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className={styles.profile}>
          <div className={styles.profileCopy}>
            <h2 id="kol-profile-heading">{selectedKol.name}</h2>
            <div className={styles.meta}>
              <span>{kolPlace(selectedKol)}, {selectedKol.region}</span>
              <span aria-hidden="true" className={styles.metaRule} />
              <span>{selectedKol.profession}</span>
            </div>
            <p className={styles.preference}>Skin care preference: {selectedKol.skinCarePreference}.</p>
          </div>

          {selectedPresets.length > 0 && (
            <div className={styles.picker}>
              <div className={styles.pickerTabs} role="tablist" aria-label="Demo routines">
                {selectedPresets.map((preset, index) => (
                  <button key={preset.id} type="button" role="tab" aria-selected={presetIndex === index} className={presetIndex === index ? styles.activeTab : ""} onClick={() => selectPreset(index)}>{index + 1}</button>
                ))}
              </div>
              <label className={styles.pickerSelect}>
                <span className={styles.srOnly}>Routine</span>
                <select value={presetIndex} onChange={(event) => selectPreset(Number(event.target.value))}>
                  {selectedPresets.map((preset, index) => <option key={preset.id} value={index}>{preset.name}</option>)}
                </select>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6" /></svg>
              </label>
            </div>
          )}
        </div>

        <div className={styles.lower}>
          <article className={styles.routine} aria-labelledby="routine-heading">
            <div className={styles.blockHead}>
              <h3 id="routine-heading">{firstName}&rsquo;s Routine</h3>
              {selectedPreset && <span>Total {padTime(total)}</span>}
            </div>
            {selectedPreset ? (
              <ol className={styles.steps}>
                {selectedPreset.steps.map((step, index) => (
                  <li key={`${selectedPreset.id}-${index}`} className={`${styles.step} ${index === activeStep ? styles.activeStep : ""}`} data-tone={stepTone(step)}>
                    <span className={styles.stepIcon}><StepIcon mode={step.mode} /></span>
                    <span className={styles.stepName}>{step.function}</span>
                    <span className={styles.stepTime}>{padTime(step.duration)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.note}>No routine has been published for this creator yet.</p>
            )}
          </article>

          <article className={styles.pairing} aria-labelledby="pairs-heading">
            <div className={styles.blockHead}><h3 id="pairs-heading">Pairing</h3></div>
            <div className={styles.products}>
              {pairedProducts.map((product) => (
                <Link className={styles.product} href="/skincare#collection" key={product.code} aria-label={`View ${product.code} ${product.name} in the skincare collection`}>
                  <span className={styles.productImage}><Image src={product.image} alt="" fill sizes="90px" /></span>
                  <span className={styles.productText}><strong>{product.code}</strong>{product.name}</span>
                </Link>
              ))}
            </div>
            <Link className={styles.explore} href="/skincare#collection">Explore collection <span aria-hidden="true">→</span></Link>
          </article>
        </div>

        <div className={styles.preview}>
          <button type="button" className={styles.play} onClick={togglePreview} disabled={!selectedPreset} aria-label={playing ? "Pause routine preview" : "Play routine preview"}>
            {playing
              ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7v10M15 7v10" /></svg>
              : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 7.2v9.6L17 12Z" /></svg>}
          </button>
          <span className={styles.previewLabel}>
            Routine preview (demo mode)
            {(playing || elapsed > 0) && <b> · {padTime(Math.floor(elapsed))} / {padTime(total)}</b>}
          </span>
          <span className={styles.previewBar} aria-hidden="true"><i style={{ transform: `scaleX(${total ? elapsed / total : 0})` }} /></span>
          <span className={styles.previewNote}>Device transfer disabled</span>
        </div>
      </section>
    </div>
  );
}
