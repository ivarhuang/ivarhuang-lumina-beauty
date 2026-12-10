"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import kolData from "@/public/experience/data/kol.json";
import presetData from "@/public/experience/data/presets.json";
import { countryLabel } from "./kolPlacement";
import LuminaWorld, { ALL_REGIONS } from "./luminaWorld/LuminaWorld";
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

export default function ExperienceV2() {
  const [kols, setKols] = useState<Kol[]>(BASE_KOLS);
  const regions = useMemo<Region[]>(() => {
    const byCode = new Map<CountryCode, Region>();
    for (const kol of kols) {
      const region = byCode.get(kol.region)
        ?? { code: kol.region, label: countryLabel(kol.region), count: 0 };
      region.count += 1;
      byCode.set(kol.region, region);
    }
    // "ALL" first: every KOL wanders the world as a small avatar.
    return [{ code: ALL_REGIONS, label: "ALL", count: kols.length }, ...byCode.values()];
  }, [kols]);
  const [activeRegion, setActiveRegion] = useState<CountryCode>(ALL_REGIONS);
  // null = nobody selected; an id = that KOL is selected (large avatar, camera focus).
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
      setActiveRegion(ALL_REGIONS);
      setPanelId(testKols[0].id);
    });
  }, []);

  const region = regions.find((item) => item.code === activeRegion) ?? regions[0];
  const selectedKol = kols.find((kol) => kol.id === panelId) ?? kols[0];
  const regionKols = useMemo(
    () => (activeRegion === ALL_REGIONS ? kols : kols.filter((kol) => kol.region === activeRegion)),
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

  const selectKolById = useCallback((id: string) => {
    const kol = kols.find((item) => item.id === id);
    if (kol) selectKol(kol);
  }, [kols, selectKol]);

  const selectRegion = (code: CountryCode) => {
    const inRegion = (kol: Kol) => code === ALL_REGIONS || kol.region === code;
    const first = kols.find((kol) => inRegion(kol) && !kol.isPlaceholder)
      ?? kols.find(inRegion);
    setActiveRegion(code);
    setSelectedId(null);
    if (first) setPanelId(first.id);
    setPresetIndex(0);
  };

  return (
    <div className={styles.root}>
      <div className={styles.globeStage}>
        <LuminaWorld
          kols={kols}
          activeRegion={activeRegion}
          selectedId={selectedId}
          onSelect={selectKolById}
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
                ? "Official preset within TERRAIN A1 limits."
                : "Auto-generated Demo routine within TERRAIN A1 limits (max 180 s per step, 270 s in total). Not safety-verified, not sent to any device, and not a recommendation by this creator."}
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
