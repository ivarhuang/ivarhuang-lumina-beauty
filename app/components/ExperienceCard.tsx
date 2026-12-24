"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PREVIEW_SPEED, kolPlace, padTime, productPairFor, stepTone, type Kol } from "./experienceData";
import { countryLabel } from "./kolPlacement";
import type { Preset } from "./presetGenerator";
import styles from "./ExperienceCard.module.css";

const OPEN_MS = 560;
const CLOSE_MS = 440;
const EASE = "cubic-bezier(0.22, 0.7, 0.2, 1)";

/**
 * Keyframes that make the panel look like the wall card it came from.
 * The portrait is the same square crop in both places, so scaling the whole
 * panel until the portrait covers the card, and clipping everything else,
 * gives an exact match without stretching the photo.
 */
function morphFrames(panel: HTMLElement, photo: HTMLElement, origin: HTMLElement): Keyframe[] {
  const p = panel.getBoundingClientRect();
  const f = photo.getBoundingClientRect();
  const o = origin.getBoundingClientRect();
  const scale = o.width / f.width;
  const left = f.left - p.left;
  const top = f.top - p.top;
  const radius = parseFloat(getComputedStyle(origin).borderTopLeftRadius) / scale;
  return [
    {
      transform: `translate(${o.left - p.left - left * scale}px, ${o.top - p.top - top * scale}px) scale(${scale})`,
      clipPath: `inset(${top}px ${p.width - left - f.width}px ${p.height - top - f.height}px ${left}px round ${radius}px)`,
    },
    {
      transform: "translate(0px, 0px) scale(1)",
      clipPath: `inset(0px 0px 0px 0px round ${getComputedStyle(panel).borderTopLeftRadius})`,
    },
  ];
}

type Props = {
  kol: Kol;
  /** the picture already loaded on the wall, shown until the original arrives */
  thumb: string;
  /** opened with a mouse or finger, not the keyboard */
  byPointer: boolean;
  presets: Preset[];
  getOrigin: () => HTMLElement | null;
  onClosed: () => void;
};

export default function ExperienceCard({ kol, thumb, byPointer, presets, getOrigin, onClosed }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const opening = useRef<Animation[]>([]);
  const closing = useRef(false);

  const run = useCallback(
    (direction: "open" | "close") => {
      const panel = panelRef.current;
      const photo = photoRef.current;
      const scrim = scrimRef.current;
      const origin = getOrigin();
      if (!panel || !photo || !scrim) return [];
      const timing: KeyframeAnimationOptions = {
        duration: direction === "open" ? OPEN_MS : CLOSE_MS,
        easing: EASE,
        fill: "both",
        direction: direction === "open" ? "normal" : "reverse",
      };
      const still = !origin || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return [
        scrim.animate({ opacity: [0, 1] }, timing),
        still
          ? panel.animate({ opacity: [0, 1] }, { ...timing, duration: 160 })
          : panel.animate(morphFrames(panel, photo, origin), timing),
      ];
    },
    [getOrigin],
  );

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    closing.current = false;

    /* hold the page still without moving it when its scrollbar goes */
    const { documentElement: html, body } = document;
    const scrollbar = window.innerWidth - html.clientWidth;
    const previous = { overflow: html.style.overflow, padding: body.style.paddingRight };
    html.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    const animations = run("open");
    opening.current = animations;
    return () => {
      animations.forEach((animation) => animation.cancel());
      html.style.overflow = previous.overflow;
      body.style.paddingRight = previous.padding;
      dialog.close();
      /* focus goes back to the wall card; after a click it must not stay highlighted */
      if (byPointer) (document.activeElement as HTMLElement | null)?.blur();
    };
  }, [run, byPointer]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;

    const stillOpening = opening.current.some((animation) => animation.playState === "running");
    let animations = opening.current;
    if (stillOpening) {
      animations.forEach((animation) => animation.reverse());
    } else {
      animations.forEach((animation) => animation.cancel());
      animations = run("close");
    }
    Promise.all(animations.map((animation) => animation.finished)).then(onClosed, () => {});
  }, [onClosed, run]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="creator-name"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      /* a second Escape can close the dialog without a cancel event */
      onClose={onClosed}
    >
      <div ref={scrimRef} className={styles.scrim} onClick={close} />
      <div ref={panelRef} className={styles.panel}>
        <button type="button" className={styles.close} aria-label="Close" onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        <div ref={scrollerRef} className={styles.scroller}>
          <header className={styles.profile}>
            <div ref={photoRef} className={styles.photo} style={{ backgroundImage: `url("${thumb}")` }}>
              <Image src={kol.avatar} alt={`Portrait of ${kol.name}`} fill sizes="400px" loading="eager" unoptimized />
            </div>
            <div className={styles.about}>
              {kol.isDemo && <p className={styles.eyebrow}>Demo profile</p>}
              <h2 id="creator-name">{kol.name}</h2>
              <p className={styles.place}>
                <span>{kolPlace(kol)}, {countryLabel(kol.region)}</span>
                <span>{kol.profession}</span>
              </p>
              <p className={styles.bio}>{kol.bio}</p>
              <p className={styles.bio}>Skin care preference: {kol.skinCarePreference}.</p>
            </div>
          </header>
          {presets.length > 0 ? (
            <Routines kol={kol} presets={presets} />
          ) : (
            <p className={styles.note}>No routine has been published for this creator yet.</p>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Routines({ kol, presets }: { kol: Kol; presets: Preset[] }) {
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const preset = presets[index];
  const total = preset.totalDuration;
  const started = playing || elapsed > 0;

  const segments = preset.steps.map((step, position) => {
    const start = preset.steps.slice(0, position).reduce((sum, earlier) => sum + earlier.duration, 0);
    return { step, start, progress: Math.min(1, Math.max(0, (elapsed - start) / step.duration)) };
  });
  const activeIndex = started ? segments.findIndex(({ progress }) => progress < 1) : -1;
  const finished = started && activeIndex === -1;

  useEffect(() => {
    if (!playing) return;
    const origin = performance.now() - (elapsed * 1000) / PREVIEW_SPEED;
    let frame = requestAnimationFrame(function tick(now) {
      const next = Math.min(total, Math.max(0, ((now - origin) / 1000) * PREVIEW_SPEED));
      setElapsed(next);
      if (next >= total) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
    // elapsed is read once when playback (re)starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total]);

  const choose = (next: number) => {
    setIndex(next);
    setPlaying(false);
    setElapsed(0);
  };

  const toggle = () => {
    if (!playing && elapsed >= total) setElapsed(0);
    setPlaying(!playing);
  };

  return (
    <>
      <div className={styles.tabs} role="group" aria-label={`${kol.name}'s routines`}>
        {presets.map((item, position) => (
          <button key={item.id} type="button" aria-pressed={position === index} onClick={() => choose(position)}>
            <span>{item.name}</span>
          </button>
        ))}
      </div>

      <section aria-labelledby="routine-name">
        <div className={styles.routineHead}>
          <h3 id="routine-name">{preset.name}</h3>
          <p>{started ? `${padTime(Math.floor(elapsed))} / ${padTime(total)}` : `Total ${padTime(total)}`}</p>
        </div>

        <ol className={styles.timeline}>
          {segments.map(({ step, start, progress }, position) => (
            <li
              key={`${preset.id}-${start}`}
              data-tone={stepTone(step)}
              aria-current={position === activeIndex ? "step" : undefined}
              style={{ flexGrow: step.duration }}
            >
              <i style={{ transform: `scaleX(${progress})` }} />
              <b aria-hidden="true">{position + 1}</b>
              <span className={styles.stepName}>{step.function}</span>
              <span>{padTime(step.duration)}</span>
            </li>
          ))}
        </ol>
        {/* narrow screens: the bar keeps its true proportions, the names move below it */}
        <ol className={styles.legend} aria-hidden="true">
          {preset.steps.map((step, position) => (
            <li key={position} data-active={position === activeIndex || undefined}>
              <span>{position + 1}</span>
              <span>{step.function}</span>
              <span>{padTime(step.duration)}</span>
            </li>
          ))}
        </ol>

        <button type="button" className={styles.play} onClick={toggle}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <path d="M8 6h3v12H8zM13 6h3v12h-3z" /> : <path d="M8 5.5v13L18.5 12z" />}
          </svg>
          {playing ? "PAUSE ROUTINE PREVIEW" : "PLAY ROUTINE PREVIEW"}
        </button>
        <p className={styles.note} aria-live="polite">
          {finished
            ? "Preview complete"
            : activeIndex >= 0
              ? `Demo mode · Step ${activeIndex + 1} of ${segments.length} · ${segments[activeIndex].step.function}`
              : `Demo mode · ${PREVIEW_SPEED}× speed`}
          <span> · </span>
          Device transfer disabled
        </p>
      </section>

      <div className={styles.products} role="group" aria-label="Skincare pairing">
        {productPairFor(kol, preset).map((product) => (
          <Link key={product.code} href="/skincare#collection" aria-label={`View ${product.code} ${product.name} in the skincare collection`}>
            <span className={styles.productImage}><Image src={product.image} alt="" fill sizes="60px" /></span>
            <span>{product.code}<br />{product.name}</span>
            <span aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </>
  );
}
