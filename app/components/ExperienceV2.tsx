"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import kolData from "@/public/experience/data/kol.json";
import presetData from "@/public/experience/data/presets.json";
import { countryLabel } from "./kolPlacement";
import { buildPresetLibrary, type Preset } from "./presetGenerator";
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

// Keep the six irregular city anchors from TERRAIN_Experience_V2.html.
// The complete 60-person dataset remains available in the creator rail below.
const MAP_MARKERS: readonly { region: CountryCode; city: string; x: number; y: number }[] = [
  { region: "TW", city: "Taipei", x: 310, y: 174 },
  { region: "TW", city: "Kaohsiung", x: 298, y: 205 },
  { region: "CN", city: "Chengdu", x: 126, y: 105 },
  { region: "CN", city: "Shanghai", x: 260, y: 88 },
  { region: "JP", city: "Osaka", x: 385, y: 76 },
  { region: "JP", city: "Tokyo", x: 430, y: 56 },
] as const;

const handleMapKey = (event: React.KeyboardEvent<SVGGElement>, select: () => void) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    select();
  }
};

export default function ExperienceV2() {
  const [activeRegion, setActiveRegion] = useState<RegionCode>("ALL");
  const [selectedId, setSelectedId] = useState(KOLS[0]?.id ?? "");
  const [presetIndex, setPresetIndex] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  const presetLibrary = useMemo(() => buildPresetLibrary(KOLS, OFFICIAL_PRESETS), []);
  const selectedKol = KOLS.find((kol) => kol.id === selectedId) ?? KOLS[0];
  const selectedPresets = presetLibrary.get(selectedKol.id) ?? [];
  const selectedPreset = selectedPresets[presetIndex] ?? selectedPresets[0];
  const pairedProducts = productPairFor(selectedKol, selectedPreset);
  const visibleKols = activeRegion === "ALL" ? KOLS : KOLS.filter((kol) => kol.region === activeRegion);

  const selectKol = (kol: Kol) => {
    setSelectedId(kol.id);
    setPresetIndex(0);
  };

  const selectRegion = (region: RegionCode) => {
    const first = region === "ALL" ? KOLS[0] : KOLS.find((kol) => kol.region === region);
    setActiveRegion(region);
    if (first) setSelectedId(first.id);
    setPresetIndex(0);
    railRef.current?.scrollTo({ left: 0, behavior: "smooth" });
  };

  const nextKol = () => {
    const currentIndex = visibleKols.findIndex((kol) => kol.id === selectedKol.id);
    selectKol(visibleKols[(currentIndex + 1 + visibleKols.length) % visibleKols.length]);
  };

  return (
    <div className={styles.root} aria-label="TERRAIN Experience">
      <section className={styles.hero} aria-labelledby="experience-title">
        <div className={styles.heroCopy}>
          <div className={styles.eyebrow}>EXPERIENCE <span aria-hidden="true">─────</span></div>
          <h1 id="experience-title">Shared<br />Rituals.</h1>
          <p>Discover how creators across Asia shape their daily balance with TERRAIN.</p>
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
        </div>
        <div className={styles.map}>
          <svg viewBox="0 0 520 280" role="img" aria-label="Interactive map of TERRAIN creators in Asia">
            <defs><pattern id="terrain-experience-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="0.85" fill="#f8e8d7" opacity="0.55" /></pattern></defs>
            <path className={styles.asiaShape} d="M20 38 L150 15 280 36 390 18 480 55 490 115 420 142 360 170 335 225 280 250 245 210 200 168 120 180 60 130Z" />
            <g className={styles.mapLabels}><text x="105" y="62">CHINA</text><text x="382" y="45">JAPAN</text><text x="310" y="239">TAIWAN</text></g>
            {MAP_MARKERS.map((marker) => {
              const kol = KOLS.find((item) => item.region === marker.region && item.city === marker.city);
              if (!kol) return null;
              const selected = kol.id === selectedKol.id;
              const visible = activeRegion === "ALL" || kol.region === activeRegion;
              return (
                <g key={kol.id} className={`${styles.pin} ${selected ? styles.selectedPin : ""} ${visible ? "" : styles.dimPin}`} transform={`translate(${marker.x} ${marker.y})`} role="button" tabIndex={visible ? 0 : -1} aria-label={`Select ${kol.name}, ${marker.city}`} onClick={() => visible && selectKol(kol)} onKeyDown={(event) => visible && handleMapKey(event, () => selectKol(kol))}>
                  <circle className={styles.pinRing} r="11" /><circle className={styles.pinDot} r="4" /><text x="16" y="4">{marker.city.toUpperCase()}</text>
                </g>
              );
            })}
            <text className={styles.mapInstruction} x="510" y="273" textAnchor="end">SELECT A CREATOR</text>
          </svg>
        </div>
      </section>

      <section className={styles.details} aria-label="Selected creator experience">
        <article className={styles.panel} aria-labelledby="kol-profile-heading">
          <div className={styles.sectionLabel}>01　KOL EXPERIENCE</div>
          <div className={styles.portrait}><Image src={selectedKol.avatar} alt={`${selectedKol.name}, fictional Demo creator`} fill sizes="(max-width: 900px) 88vw, 26vw" loading="eager" unoptimized /><small>DEMO PROFILE</small></div>
          <h2 id="kol-profile-heading">{selectedKol.name}</h2>
          <div className={styles.meta}>{kolPlace(selectedKol).toUpperCase()}, {selectedKol.region}</div>
          <div className={styles.tags}><span>{selectedKol.profession}</span><span>Skin Care</span><span>{selectedKol.regionLabel ?? countryLabel(selectedKol.region)}</span></div>
          <p className={styles.muted}>{selectedKol.bio}</p>
          <div className={styles.preference}><div className={styles.meta}>SKIN CARE PREFERENCE</div><i>{selectedKol.skinCarePreference}.</i></div>
        </article>

        <article className={styles.panel} aria-labelledby="routine-heading">
          <div className={styles.sectionLabel}>02　MY ROUTINE</div>
          <div className={styles.routineTabs} role="tablist" aria-label="Demo routines">
            {selectedPresets.map((preset, index) => <button key={preset.id} type="button" role="tab" aria-selected={presetIndex === index} className={presetIndex === index ? styles.activeRoutine : ""} onClick={() => setPresetIndex(index)}>{index + 1}</button>)}
          </div>
          {selectedPreset ? <>
            <div className={styles.routineTitle}><h2 id="routine-heading">{selectedPreset.name}</h2><b>{padTime(selectedPreset.totalDuration)}</b></div>
            <div className={styles.meta}>{selectedPreset.source === "official" ? "OFFICIAL ROUTINE" : "DEMO DISPLAY ROUTINE"}</div>
            <div className={styles.routineLines}>{selectedPreset.steps.map((step, index) => <div className={styles.routineLine} key={`${selectedPreset.id}-${index}`}><span>0{index + 1}</span><div>{step.function}<small>{step.displayLabel.toUpperCase()} LIGHT {step.brightness}%<span className={styles.meter} style={{ width: `${Math.max(18, step.brightness * 0.55)}px` }} /></small></div><span>{padTime(step.duration)}</span></div>)}</div>
            <button className={styles.outline} type="button" disabled>PREVIEW ONLY · DEVICE TRANSFER DISABLED</button>
            <p className={styles.muted}>Demo routine for layout preview. Not sent to any device.</p>
          </> : <p className={styles.muted}>No routine has been published for this creator yet.</p>}
        </article>

        <article className={styles.panel} aria-labelledby="pairs-heading">
          <div className={styles.sectionLabel} id="pairs-heading">03　SKINCARE PAIRING</div>
          <div className={styles.productList}>{pairedProducts.map((product) => <Link className={styles.product} href="/skincare#collection" key={product.code} aria-label={`View ${product.code} ${product.name} in the skincare collection`}><span className={styles.productImage}><Image src={product.image} alt="" fill sizes="70px" /></span><span><strong>{product.code}</strong><span className={styles.productName}>{product.name}</span><i>Demo pairing for this routine</i></span></Link>)}</div>
          <Link className={styles.outlineLink} href="/skincare#collection">Explore Collection　→</Link>
          <p className={styles.muted}>Pairings are replaceable DEMO data pending confirmation.</p>
        </article>
      </section>

      <footer className={styles.footer}>
        <span className={styles.footerCount}>{activeRegion === "ALL" ? "ALL" : countryLabel(activeRegion)} · {visibleKols.length} DEMO CREATORS</span>
        <div ref={railRef} className={styles.people} aria-label="Demo creator list">{visibleKols.map((kol) => <button key={kol.id} type="button" className={`${styles.person} ${kol.id === selectedKol.id ? styles.activePerson : ""}`} aria-pressed={kol.id === selectedKol.id} aria-label={`Select ${kol.name}`} onClick={() => selectKol(kol)}><span className={styles.avatar}><Image src={kol.avatar} alt="" fill sizes="44px" unoptimized /></span><span>{kol.name.split(" ")[0]}</span></button>)}</div>
        <span className={styles.demoNote}>Fictional demo data.</span>
        <button className={styles.next} type="button" aria-label="Next creator" onClick={nextKol}>→</button>
      </footer>
    </div>
  );
}
