"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import ExperienceCard from "./ExperienceCard";
import { KOLS, OFFICIAL_PRESETS, REGION_ORDER, kolPlace, type Kol, type RegionCode } from "./experienceData";
import { countryLabel } from "./kolPlacement";
import { buildPresetLibrary } from "./presetGenerator";
import { useWallIntro } from "./useWallIntro";
import styles from "./ExperienceGallery.module.css";

const EASE = "cubic-bezier(0.22, 0.7, 0.2, 1)";
const LEAVE_MS = 180;
const MOVE_MS = 620;

const kolsIn = (region: RegionCode) => KOLS.filter((kol) => kol.region === region);
const countOf = (region: RegionCode) => (region === "ALL" ? KOLS.length : kolsIn(region).length);

/** ALL takes one creator from each region in turn, so every row mixes them. */
const MIXED_KOLS = (() => {
  const groups = REGION_ORDER.filter((region) => region !== "ALL").map(kolsIn);
  const longest = Math.max(...groups.map((group) => group.length));
  return Array.from({ length: longest }, (_, index) => groups.flatMap((group) => group[index] ?? [])).flat();
})();

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function ExperienceGallery() {
  /** the chosen filter; the wall follows once the leaving cards have faded */
  const [region, setRegion] = useState<RegionCode>("ALL");
  const [shownRegion, setShownRegion] = useState<RegionCode>("ALL");
  const [opened, setOpened] = useState<{ kol: Kol; thumb: string; byPointer: boolean } | null>(null);
  const cards = useRef(new Map<string, HTMLButtonElement>());
  const previousRects = useRef<Map<string, DOMRect> | null>(null);
  const leaveTimer = useRef(0);
  const wallRef = useRef<HTMLUListElement>(null);
  const { phase, endIntro, pauseIntro, resumeIntro } = useWallIntro(wallRef);
  const presetLibrary = useMemo(() => buildPresetLibrary(KOLS, OFFICIAL_PRESETS), []);

  const shownKols = shownRegion === "ALL" ? MIXED_KOLS : MIXED_KOLS.filter((kol) => kol.region === shownRegion);

  const selectRegion = (next: RegionCode) => {
    if (next === region) return;
    pauseIntro();
    window.clearTimeout(leaveTimer.current);
    setRegion(next);

    if (reducedMotion()) {
      endIntro();
      setShownRegion(next);
      return;
    }

    let leaving = 0;
    for (const kol of shownKols) {
      const card = cards.current.get(kol.id);
      if (!card) continue;
      if (next === "ALL" || kol.region === next) {
        // a card that was fading for an earlier click stays after all
        card.getAnimations().forEach((animation) => animation.id === "leave" && animation.cancel());
      } else {
        leaving += 1;
        card.animate({ opacity: 0, transform: "scale(0.94)" }, { id: "leave", duration: LEAVE_MS, easing: "ease", fill: "forwards" });
      }
    }

    leaveTimer.current = window.setTimeout(() => {
      previousRects.current = new Map([...cards.current].map(([id, card]) => [id, card.getBoundingClientRect()]));
      endIntro();
      setShownRegion(next);
    }, leaving ? LEAVE_MS : 0);
  };

  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  /* cards that stay glide from their old place to the new one, new cards fade in */
  useLayoutEffect(() => {
    const before = previousRects.current;
    previousRects.current = null;
    if (!before) return;
    for (const [id, card] of cards.current) {
      card.getAnimations().forEach((animation) => animation.cancel());
      const from = before.get(id);
      const to = card.getBoundingClientRect();
      if (from) {
        card.animate(
          { transform: [`translate(${from.left - to.left}px, ${from.top - to.top}px)`, "none"] },
          { duration: MOVE_MS, easing: EASE },
        );
      } else {
        card.animate(
          { opacity: [0, 1], transform: ["scale(0.94)", "none"] },
          { duration: MOVE_MS * 0.7, delay: MOVE_MS * 0.2, easing: EASE, fill: "backwards" },
        );
      }
    }
  }, [shownRegion]);

  const openedId = opened?.kol.id;
  const getOrigin = useCallback(() => (openedId ? cards.current.get(openedId) ?? null : null), [openedId]);
  const handleClosed = useCallback(() => {
    setOpened(null);
    resumeIntro();
  }, [resumeIntro]);

  return (
    <div className={styles.root}>
      <header>
        <h1>Shared Rituals.</h1>
        <div className={styles.filters} role="group" aria-label="Creator regions">
          {REGION_ORDER.map((code) => (
            <button key={code} type="button" aria-pressed={region === code} onClick={() => selectRegion(code)}>
              <span>{code === "ALL" ? "ALL" : countryLabel(code)} ({countOf(code)})</span>
            </button>
          ))}
        </div>
      </header>

      <ul ref={wallRef} className={styles.wall} data-intro={phase === "done" ? undefined : phase} aria-label="Demo creators">
        {shownKols.map((kol, index) => (
          <li key={kol.id}>
            <button
              ref={(node) => {
                if (node) cards.current.set(kol.id, node);
                return () => {
                  cards.current.delete(kol.id);
                };
              }}
              type="button"
              className={styles.card}
              data-kol={kol.id}
              data-open={openedId === kol.id || undefined}
              aria-haspopup="dialog"
              aria-label={`View routine: ${kol.name}, ${kolPlace(kol)}, ${countryLabel(kol.region)}`}
              onClick={(event) => {
                pauseIntro();
                setOpened({
                  kol,
                  thumb: event.currentTarget.querySelector("img")?.currentSrc ?? kol.avatar,
                  byPointer: event.detail > 0,
                });
              }}
            >
              <Image
                src={kol.avatar}
                alt=""
                fill
                sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 20vw"
                loading={index < 10 ? "eager" : "lazy"}
              />
              <span className={styles.caption}>
                <span className={styles.captionName}>{kol.name}</span>
                <span>{kolPlace(kol)}, {countryLabel(kol.region)}</span>
                <span className={styles.captionLink}>View Routine</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {opened && (
        <ExperienceCard
          key={opened.kol.id}
          kol={opened.kol}
          thumb={opened.thumb}
          byPointer={opened.byPointer}
          presets={presetLibrary.get(opened.kol.id) ?? []}
          getOrigin={getOrigin}
          onClosed={handleClosed}
        />
      )}
    </div>
  );
}
