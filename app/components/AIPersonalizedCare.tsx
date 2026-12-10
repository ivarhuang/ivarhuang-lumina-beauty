"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import TerrainPageHeader from "./TerrainPageHeader";
import styles from "./AIPersonalizedCare.module.css";

/* ======================================================
   PRODUCT — BEAUTY DEVICE
   Built from the PRODUCT design reference (rock version):
   copy + four stages on the left, one fixed phone in the
   centre, the original device photo on the natural rock
   pedestal at the bottom right, warm nude / champagne
   light with flowing silk strands.

   Timing is driven by the active stage's progress bar:
   when its 5 s animation ends the next screen fades in
   (700 ms). Pausing freezes it; choosing a stage restarts.
   App screens and the device photo are the original
   files, shown at their own aspect ratio.
====================================================== */

const STEPS = [
  {
    number: "01",
    label: "Scan",
    src: "/product/ai-care/01-skin-scan.png",
    width: 474,
    height: 842,
    tone: "rgb(211 184 178)",
    // the last ~8px of this file is the mock-up bezel: tuck it under the screen edge
    shift: "1%",
    // where the artwork begins inside the screen (bottom-aligned)
    top: "13.9%",
    alt: "Skin Scan screen: face scan marking Texture, Uneven Tone, Under-Eye, Pores, Fine Lines and Pigmentation.",
  },
  {
    number: "02",
    label: "Analyze",
    src: "/product/ai-care/02-skin-analysis.png",
    width: 412,
    height: 808,
    tone: "rgb(233 209 205)",
    shift: "0%",
    top: "3.9%",
    alt: "Your Skin Result screen: overall skin score with Pores, Dark Spots, Texture, Fine Lines and Under-Eye.",
  },
  {
    number: "03",
    label: "Set Goals",
    src: "/product/ai-care/03-set-goals.png",
    width: 414,
    height: 808,
    tone: "rgb(232 207 203)",
    shift: "0%",
    top: "3.6%",
    alt: "Choose Your Goal screen: Pore Refinement, Firming & Lifting, Wrinkle Smoothing, Brightening & Even Tone.",
  },
  {
    number: "04",
    label: "Personalize",
    src: "/product/ai-care/04-personalized-program.png",
    width: 416,
    height: 808,
    tone: "rgb(224 198 193)",
    shift: "0%",
    top: "3.4%",
    alt: "Your Program screen: personalized RF + EMS and EP treatment with Sync to Device.",
  },
] as const;

/* Silk strands traced from the reference (viewBox = reference size). */
const SILK_LEFT = [
  { d: "M-40 872 C 110 800, 260 746, 400 748 S 600 772, 700 752 S 768 728, 800 726", w: 1.6, o: 0.95 },
  { d: "M-40 906 C 150 836, 300 792, 470 790 S 650 800, 790 768", w: 1.2, o: 0.75 },
  { d: "M-40 822 C 100 772, 220 750, 340 748", w: 1, o: 0.5 },
  { d: "M40 950 C 220 872, 380 846, 560 840 S 720 828, 820 818", w: 1, o: 0.55 },
] as const;

const SILK_RIGHT = [
  { d: "M1050 740 C 1180 662, 1290 560, 1400 470 S 1580 322, 1720 282", w: 1.8, o: 1 },
  { d: "M1060 716 C 1200 642, 1330 572, 1450 530 S 1600 504, 1720 498", w: 1.3, o: 0.8 },
  { d: "M1070 762 C 1240 682, 1380 602, 1520 560 S 1640 534, 1720 532", w: 1.1, o: 0.7 },
  { d: "M1080 792 C 1260 722, 1420 662, 1560 630 S 1660 614, 1720 610", w: 0.9, o: 0.45 },
] as const;

function SilkLayer({
  id,
  strands,
  band,
}: {
  id: string;
  strands: readonly { d: string; w: number; o: number }[];
  band: string;
}) {
  return (
    <svg viewBox="0 0 1671 941" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}Fade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.15" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.35" />
        </linearGradient>
        <filter id={`${id}Glow`} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`${id}Haze`} x="-20%" y="-80%" width="140%" height="260%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
      </defs>
      {/* wide luminous haze under the strands */}
      <path d={band} stroke="#fff6f2" strokeOpacity="0.8" strokeWidth="110" filter={`url(#${id}Haze)`} />
      {/* soft glow */}
      <g filter={`url(#${id}Glow)`} stroke={`url(#${id}Fade)`}>
        {strands.map((s) => (
          <path key={`g${s.d}`} d={s.d} strokeWidth={s.w * 7} strokeOpacity={Math.min(1, s.o * 0.95)} />
        ))}
      </g>
      {/* crisp strands */}
      <g stroke={`url(#${id}Fade)`}>
        {strands.map((s) => (
          <path key={s.d} d={s.d} strokeWidth={s.w * 1.7} strokeOpacity={Math.min(1, s.o * 1.15)} />
        ))}
      </g>
    </svg>
  );
}

export default function BeautyDevicePage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const running = !paused && inView && pageVisible;

  const goTo = (index: number) => {
    setActive(index);
    setCycle((value) => value + 1); // restarts the 5 s count
  };

  const advance = () => {
    setActive((index) => (index + 1) % STEPS.length);
    setCycle((value) => value + 1);
  };

  return (
    <section
      ref={sectionRef}
      id="products"
      className={styles.section}
      aria-labelledby="beauty-device-title"
    >
      <TerrainPageHeader active="products" productPage="device" variant="black" />

      {/* ---------- background: light, glow, silk ---------- */}
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.floor} />
        <div className={`${styles.silk} ${styles.silkLeft}`}>
          <SilkLayer
            id="bdSilkL"
            strands={SILK_LEFT}
            band="M-60 880 C 140 800, 320 770, 480 780 S 680 790, 800 770"
          />
        </div>
        <div className={`${styles.silk} ${styles.silkRight}`}>
          <SilkLayer
            id="bdSilkR"
            strands={SILK_RIGHT}
            band="M1060 760 C 1220 670, 1360 560, 1480 480 S 1620 380, 1720 340"
          />
        </div>
      </div>

      <div className={styles.layout}>
        {/* ---------- left: copy ---------- */}
        <div className={styles.copy}>
          <p className={styles.eyebrow}>
            <span>AI SKIN ANALYSIS</span>
            <i aria-hidden="true" />
          </p>
          <h1 id="beauty-device-title" className={styles.title}>
            <span>Personalized</span> <span>Care</span>
          </h1>
          <p className={styles.lede}>
            From skin analysis to a tailored treatment,
            <br className={styles.ledeBreak} /> intelligent care just for you.
          </p>
        </div>

        {/* ---------- four stages ---------- */}
        <div className={styles.steps}>
          <ol className={styles.stepList} aria-label="AI care stages">
            {STEPS.map((step, index) => {
              const state = index === active ? "active" : index < active ? "done" : "next";
              return (
                <li key={step.number} className={styles.stepItem} data-state={state}>
                  <button
                    type="button"
                    className={styles.stepButton}
                    aria-current={index === active ? "step" : undefined}
                    aria-controls="beauty-device-screen"
                    onClick={() => goTo(index)}
                  >
                    <span className={styles.stepNumber}>{step.number}</span>
                    <span className={styles.srOnly}> — </span>
                    <span className={styles.stepLabel}>{step.label}</span>
                    <span className={styles.stepDot} aria-hidden="true" />
                  </button>
                  <span className={styles.stepTrack} aria-hidden="true">
                    {index === active ? (
                      <span
                        key={cycle}
                        className={styles.stepProgress}
                        style={{ animationPlayState: running ? "running" : "paused" }}
                        onAnimationEnd={advance}
                      />
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>

          <button
            type="button"
            className={styles.pauseButton}
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          >
            <span className={styles.pauseIcon} data-paused={paused ? "true" : "false"} aria-hidden="true" />
            <span>{paused ? "Play" : "Pause"}</span>
            <span className={styles.srOnly}> slideshow</span>
          </button>
        </div>

        {/* ---------- centre: one fixed phone ---------- */}
        <div className={styles.phoneStage}>
          <div className={styles.phoneHalo} aria-hidden="true" />
          <div className={styles.phone}>
            <span className={`${styles.phoneKey} ${styles.phoneKeyAction}`} aria-hidden="true" />
            <span className={`${styles.phoneKey} ${styles.phoneKeyUp}`} aria-hidden="true" />
            <span className={`${styles.phoneKey} ${styles.phoneKeyDown}`} aria-hidden="true" />
            <span className={`${styles.phoneKey} ${styles.phoneKeyPower}`} aria-hidden="true" />
            <div
              id="beauty-device-screen"
              className={styles.screen}
              role="group"
              aria-roledescription="carousel"
              aria-label="TERRAIN app screens"
              aria-live={running ? "off" : "polite"}
            >
              {STEPS.map((step, index) => (
                <figure
                  key={step.src}
                  className={styles.slide}
                  data-active={index === active ? "true" : "false"}
                  aria-hidden={index === active ? undefined : true}
                  style={{ backgroundColor: step.tone, "--art-top": step.top } as CSSProperties}
                >
                  <img
                    src={step.src}
                    width={step.width}
                    height={step.height}
                    alt={step.alt}
                    loading="eager"
                    decoding="async"
                    draggable={false}
                    style={{ transform: `translateY(${step.shift})` }}
                  />
                </figure>
              ))}
              <span className={styles.island} aria-hidden="true" />
              <span className={styles.glass} aria-hidden="true" />
            </div>
          </div>
          <div className={styles.phoneReflection} aria-hidden="true" />
        </div>

        {/* ---------- right: device on the natural rock ---------- */}
        <div className={styles.deviceStage}>
          <div className={styles.pedestal}>
            <img
              className={styles.rock}
              src="/product/ai-care/rock-pedestal.webp"
              width={731}
              height={241}
              alt=""
              aria-hidden="true"
              decoding="async"
              draggable={false}
            />
            <div className={styles.device}>
              <span className={styles.contactShadow} aria-hidden="true" />
              <img
                src="/product/ai-care/terrain-device.png"
                width={941}
                height={1672}
                alt="TERRAIN beauty device"
                decoding="async"
                draggable={false}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
