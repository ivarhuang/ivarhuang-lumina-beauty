"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import styles from "./AIPersonalizedCare.module.css";

/* ======================================================
   PRODUCT — AI PERSONALIZED CARE
   One fixed phone, four app screens cross-fading inside it.
   Timing is driven by the active step's progress bar: when its
   5 s CSS animation ends, the next screen is shown. Pausing
   freezes that animation, and choosing a step restarts it.
   App screens and the device photo are the original files,
   shown at their own aspect ratio (object-fit: contain).
====================================================== */

const STEPS = [
  {
    number: "01",
    label: "Scan",
    src: "/product/ai-care/01-skin-scan.png",
    width: 474,
    height: 842,
    tone: "rgb(211 184 178)",
    // last ~8px of this file is the mock-up bezel edge: nudge it under the screen edge
    shift: "1%",
    // where the artwork begins inside the 0.485 screen (bottom-aligned)
    top: "14.9%",
    alt: "Skin Scan screen: face scan with Texture, Uneven Tone, Under-Eye, Pores, Fine Lines and Pigmentation marked.",
  },
  {
    number: "02",
    label: "Analyze",
    src: "/product/ai-care/02-skin-analysis.png",
    width: 412,
    height: 808,
    tone: "rgb(233 209 205)",
    shift: "0%",
    top: "4.9%",
    alt: "Your Skin Result screen: overall skin score with Pores, Dark Spots, Texture, Fine Lines and Under-Eye indicators.",
  },
  {
    number: "03",
    label: "Set Goals",
    src: "/product/ai-care/03-set-goals.png",
    width: 414,
    height: 808,
    tone: "rgb(232 207 203)",
    shift: "0%",
    top: "4.6%",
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
    top: "4.4%",
    alt: "Your Program screen: personalized treatment of RF + EMS and EP, with Sync to Device.",
  },
] as const;

export default function AIPersonalizedCare() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const [cycle, setCycle] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.2 },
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
    // A new key restarts the progress bar, so the 5 s count starts over.
    setCycle((value) => value + 1);
  };

  const advance = () => {
    setActive((index) => (index + 1) % STEPS.length);
    setCycle((value) => value + 1);
  };

  return (
    <section
      ref={sectionRef}
      id="ai-care"
      className={styles.section}
      aria-labelledby="ai-care-title"
      data-running={running ? "true" : "false"}
    >
      {/* Background: champagne glow + slow silk light. Decorative only. */}
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.glow} />
        <div className={`${styles.silk} ${styles.silkOne}`}>
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="aiSilkA" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff6f1" stopOpacity="0" />
                <stop offset="0.35" stopColor="#fff6f1" stopOpacity="0.85" />
                <stop offset="0.7" stopColor="#ffe9df" stopOpacity="0.55" />
                <stop offset="1" stopColor="#fff6f1" stopOpacity="0" />
              </linearGradient>
              <filter id="aiSilkBlur" x="-10%" y="-50%" width="120%" height="200%">
                <feGaussianBlur stdDeviation="14" />
              </filter>
            </defs>
            <path
              className={styles.silkBand}
              d="M-80 760 C 260 640, 520 700, 780 790 S 1260 860, 1680 700"
              stroke="url(#aiSilkA)"
              strokeWidth="70"
              filter="url(#aiSilkBlur)"
            />
            <path
              d="M-80 742 C 260 628, 520 690, 790 778 S 1260 846, 1680 690"
              stroke="url(#aiSilkA)"
              strokeWidth="1.6"
            />
            <path
              d="M-80 790 C 300 700, 560 760, 820 820 S 1300 880, 1680 760"
              stroke="url(#aiSilkA)"
              strokeWidth="1"
              opacity="0.6"
            />
          </svg>
        </div>
        <div className={`${styles.silk} ${styles.silkTwo}`}>
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="aiSilkB" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#fff4ee" stopOpacity="0" />
                <stop offset="0.45" stopColor="#fff4ee" stopOpacity="0.7" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <path
              className={styles.silkBand}
              d="M980 720 C 1180 640, 1290 470, 1440 380 S 1620 300, 1700 290"
              stroke="url(#aiSilkB)"
              strokeWidth="90"
              filter="url(#aiSilkBlur)"
              opacity="0.55"
            />
            <path
              d="M960 700 C 1170 630, 1280 450, 1430 360 S 1610 280, 1700 270"
              stroke="url(#aiSilkB)"
              strokeWidth="2"
            />
            <path
              d="M1000 760 C 1200 690, 1320 520, 1470 440 S 1640 370, 1700 360"
              stroke="url(#aiSilkB)"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <path
              d="M1040 800 C 1230 740, 1350 590, 1500 510 S 1650 450, 1700 440"
              stroke="url(#aiSilkB)"
              strokeWidth="0.9"
              opacity="0.45"
            />
          </svg>
        </div>
        <div className={`${styles.silk} ${styles.silkThree}`}>
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <path
              d="M-60 860 C 240 800, 420 830, 640 880"
              stroke="url(#aiSilkA)"
              strokeWidth="1.2"
              opacity="0.55"
            />
            <path
              d="M1100 560 C 1260 520, 1400 420, 1700 360"
              stroke="url(#aiSilkB)"
              strokeWidth="1"
              opacity="0.4"
            />
          </svg>
        </div>
      </div>

      <div className={styles.layout}>
        {/* LEFT — copy */}
        <div className={styles.copy}>
          <p className={styles.eyebrow}>
            <span>AI SKIN ANALYSIS</span>
            <i aria-hidden="true" />
          </p>
          <h2 id="ai-care-title" className={styles.title}>
            <span>Personalized</span> <span>Care</span>
          </h2>
          <p className={styles.lede}>
            From skin analysis to a tailored treatment, intelligent care just
            for you.
          </p>
        </div>

        {/* LEFT (desktop) / BELOW PHONE (mobile) — four-stage navigation */}
        <div className={styles.steps}>
          <ol className={styles.stepList} aria-label="AI care stages">
            {STEPS.map((step, index) => {
              const state =
                index === active ? "active" : index < active ? "done" : "next";
              return (
                <li key={step.number} className={styles.stepItem} data-state={state}>
                  <button
                    type="button"
                    className={styles.stepButton}
                    aria-current={index === active ? "step" : undefined}
                    aria-controls="ai-care-screen"
                    onClick={() => goTo(index)}
                  >
                    <span className={styles.stepNumber}>{step.number}</span>
                    <span className={styles.stepDash} aria-hidden="true">
                      —
                    </span>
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

        {/* CENTER — single fixed phone */}
        <div className={styles.phoneStage}>
          <div className={styles.phone}>
            <span className={`${styles.phoneKey} ${styles.phoneKeyAction}`} aria-hidden="true" />
            <span className={`${styles.phoneKey} ${styles.phoneKeyUp}`} aria-hidden="true" />
            <span className={`${styles.phoneKey} ${styles.phoneKeyDown}`} aria-hidden="true" />
            <span className={`${styles.phoneKey} ${styles.phoneKeyPower}`} aria-hidden="true" />
            <div
              id="ai-care-screen"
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
                  style={
                    {
                      backgroundColor: step.tone,
                      "--art-top": step.top,
                    } as CSSProperties
                  }
                >
                  <img
                    src={step.src}
                    width={step.width}
                    height={step.height}
                    alt={step.alt}
                    loading={index === 0 ? "eager" : "lazy"}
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
          <div className={styles.phoneShadow} aria-hidden="true" />
        </div>

        {/* RIGHT — original device photo on a rock pedestal */}
        <div className={styles.deviceStage}>
          <div className={styles.pedestal}>
            <div className={styles.device}>
              <span className={styles.contactShadow} aria-hidden="true" />
              <img
                src="/product/ai-care/terrain-device.png"
                width={941}
                height={1672}
                alt="TERRAIN beauty device"
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>

            <svg
              className={styles.rock}
              viewBox="0 0 560 320"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id="aiRockTop" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f3d3c7" />
                  <stop offset="0.55" stopColor="#e8bfb1" />
                  <stop offset="1" stopColor="#dcae9f" />
                </linearGradient>
                <linearGradient id="aiRockLeft" x1="0" y1="0" x2="0.4" y2="1">
                  <stop offset="0" stopColor="#e2b4a5" />
                  <stop offset="1" stopColor="#c99486" />
                </linearGradient>
                <linearGradient id="aiRockFront" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#dcab9c" />
                  <stop offset="1" stopColor="#bf897c" />
                </linearGradient>
                <linearGradient id="aiRockRight" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#d6a294" />
                  <stop offset="1" stopColor="#ad776c" />
                </linearGradient>
                <filter id="aiRockGrain" x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" result="noise" />
                  <feColorMatrix
                    in="noise"
                    type="matrix"
                    values="0 0 0 0 0.42  0 0 0 0 0.26  0 0 0 0 0.22  0 0 0 -1.6 1.05"
                    result="speck"
                  />
                  <feComposite in="speck" in2="SourceGraphic" operator="in" result="grain" />
                  <feMerge>
                    <feMergeNode in="SourceGraphic" />
                    <feMergeNode in="grain" />
                  </feMerge>
                </filter>
              </defs>
              <g filter="url(#aiRockGrain)">
                {/* left facet */}
                <path d="M34 86 L120 120 L104 320 L0 320 L6 172 Z" fill="url(#aiRockLeft)" />
                {/* front facets */}
                <path d="M120 120 L300 132 L318 320 L104 320 Z" fill="url(#aiRockFront)" />
                <path d="M300 132 L446 116 L470 320 L318 320 Z" fill="url(#aiRockRight)" />
                {/* right facet */}
                <path d="M446 116 L530 82 L560 168 L560 320 L470 320 Z" fill="#b07a6f" />
                {/* top face */}
                <path
                  d="M34 86 C 70 56, 150 38, 270 34 C 390 30, 488 46, 530 82 L446 116 L300 132 L120 120 Z"
                  fill="url(#aiRockTop)"
                />
              </g>
              {/* soft edge highlights */}
              <path
                d="M40 86 C 80 58, 160 40, 270 36 C 388 32, 486 48, 526 82"
                fill="none"
                stroke="#fff3ec"
                strokeOpacity="0.55"
                strokeWidth="1.4"
              />
              <path d="M120 121 L300 133 L446 117" fill="none" stroke="#fde6dc" strokeOpacity="0.4" strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
