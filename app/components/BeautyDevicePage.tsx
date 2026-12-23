"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import SiteHeader from "./SiteHeader";
import styles from "./BeautyDevicePage.module.css";

/* ======================================================
   PRODUCT — BEAUTY DEVICE  (TERRAIN preview v13)
   Three columns: copy + step rail (30%), product photo
   carousel (25%), rounded AI stage (45%). Steps 1–3 autoplay 5 s, step 4 (device video)
   9.5 s. Finished steps turn clay; round pause / play.
====================================================== */

const STEP_COPY: { eyebrow: string; title: ReactNode; lede: string }[] = [
  {
    eyebrow: "THE INTELLIGENCE OF SKIN",
    title: (
      <>
        Beauty begins
        <br />
        with knowing
        <br />
        <i>your skin.</i>
      </>
    ),
    lede: "Discover the unique language of your skin. Intelligent analysis, thoughtfully translated into a ritual made for you.",
  },
  {
    eyebrow: "BEYOND THE SURFACE",
    title: (
      <>
        See your skin
        <br />
        in a <i>new light.</i>
      </>
    ),
    lede: "Understand your skin through a personalized analysis of its visible characteristics.",
  },
  {
    eyebrow: "BEAUTY WITH INTENTION",
    title: (
      <>
        Your skin.
        <br />
        <i>Your goals.</i>
      </>
    ),
    lede: "Choose what matters to you, from texture to the appearance of fine lines.",
  },
  {
    eyebrow: "MADE FOR YOU",
    title: (
      <>
        A ritual
        <br />
        as unique
        <br />
        as <i>you are.</i>
      </>
    ),
    lede: "Discover a personalized beauty routine that brings intelligent software and advanced beauty technology together.",
  },
];

const NAMES = ["Scan", "Analyze", "Set Goals", "Personalize"] as const;

/* product photo carousel (centre column) — independent of the AI steps */
const PRODUCT_PHOTOS = [
  { src: "/product/device/01-angle.webp", alt: "TERRAIN beauty device, three-quarter front view" },
  { src: "/product/device/02-front.webp", alt: "TERRAIN beauty device, front view" },
  { src: "/product/device/03-side.webp", alt: "TERRAIN beauty device, side view" },
  { src: "/product/device/04-back.webp", alt: "TERRAIN beauty device, back view" },
];
const PHOTO_MS = 5000;

const METRICS: [string, number][] = [
  ["Texture", 42],
  ["Pores", 65],
  ["Fine lines", 31],
  ["Skin tone", 26],
  ["Under-eye", 64],
  ["Pigmentation", 23],
];

const GOALS: [string, string, string][] = [
  ["Texture", "Refine skin texture", "M4 12 Q8 4 12 12 T20 12 M4 17 Q8 9 12 17 T20 17"],
  ["Pores", "Smooth appearance", "M6 6h.1 M12 6h.1 M18 6h.1 M6 12h.1 M12 12h.1 M18 12h.1 M6 18h.1 M12 18h.1 M18 18h.1"],
  ["Fine lines", "Soften visible lines", "M3 8 Q12 2 21 8 M3 13 Q12 7 21 13 M3 18 Q12 12 21 18"],
  ["Skin tone", "Even-looking complexion", "M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M12 3 V21"],
];

const duration = (step: number) => (step === 3 ? 9500 : 5000);

export default function BeautyDevicePage() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prevStep = useRef(0);

  const [step, setStep] = useState(0); // scene / rail
  const [shown, setShown] = useState(0); // copy (lags 280 ms for the fade)
  const [textOut, setTextOut] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [cycle, setCycle] = useState(0); // restarts the progress bar + timer
  const [inView, setInView] = useState(true);
  const [chosen, setChosen] = useState([true, false, false, false]);

  const [photo, setPhoto] = useState(0);
  const [photoHover, setPhotoHover] = useState(false);

  const textTimer = useRef<number | undefined>(undefined);

  /* show step n: scene + rail now, copy fades out → swaps after 280 ms → in */
  const show = (n: number) => {
    setStep(n);
    setCycle((c) => c + 1);
    setTextOut(true);
    window.clearTimeout(textTimer.current);
    textTimer.current = window.setTimeout(() => {
      setShown(n);
      setTextOut(false);
    }, 280);
  };

  useEffect(() => () => window.clearTimeout(textTimer.current), []);

  /* autoplay timer (5 s / 9.5 s) */
  const showRef = useRef(show);
  useEffect(() => {
    showRef.current = show;
  });

  useEffect(() => {
    if (!playing || !inView) return;
    const t = window.setTimeout(() => showRef.current((step + 1) % 4), duration(step));
    return () => window.clearTimeout(t);
  }, [step, cycle, playing, inView]);

  /* product photos: own 5 s cross-fade, paused on hover / off screen / reduced motion */
  useEffect(() => {
    if (photoHover || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setPhoto((p) => (p + 1) % PRODUCT_PHOTOS.length), PHOTO_MS);
    return () => window.clearTimeout(t);
  }, [photo, photoHover, inView]);

  /* only run while the page is on screen; restart the step on return */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setCycle((c) => c + 1);
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /* step 4 video: play from the start when entering, pause elsewhere */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.defaultMuted = true;
    if (step === 3 && inView) {
      if (prevStep.current !== 3) video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    prevStep.current = step;
  }, [step, inView]);

  const togglePlay = () => {
    setPlaying((p) => !p);
    setCycle((c) => c + 1);
  };

  const copy = STEP_COPY[shown];
  const label = `0${step + 1}`;

  return (
    <section
      ref={sectionRef}
      id="products"
      className={`${styles.page} ${playing ? "" : styles.paused}`}
      aria-labelledby="beauty-device-title"
    >
      <SiteHeader active="products" productPage="device" />

      <div className={styles.hero}>
        <div className={styles.copy}>
          <div className={`${styles.text} ${textOut ? styles.out : ""}`}>
            <div className={styles.eyebrow}>
              0{shown + 1} / {copy.eyebrow}
            </div>
            <h1 id="beauty-device-title" className={styles.title}>
              <span>{copy.title}</span>
            </h1>
            <p className={styles.lede}>{copy.lede}</p>
            <button type="button" className={styles.next} onClick={() => show((step + 1) % 4)}>
              DISCOVER THE EXPERIENCE <b aria-hidden="true">↗</b>
            </button>
          </div>

          <div className={styles.rail}>
            <div className={styles.steps}>
              {NAMES.map((name, j) => {
                const cls = [
                  j === step ? styles.active : "",
                  j < step ? styles.done : "",
                  !playing && j === step ? styles.still : "",
                ].join(" ");
                return (
                  <button
                    key={name}
                    type="button"
                    className={cls}
                    style={{ "--dur": `${duration(j)}ms` } as CSSProperties}
                    aria-label={`Step ${j + 1}: ${name}`}
                    aria-current={j === step ? "step" : undefined}
                    onClick={() => show(j)}
                  >
                    <span className={styles.bar}>
                      <i
                        key={j === step ? `run-${cycle}` : "idle"}
                        style={j === step && !inView ? { animationPlayState: "paused" } : undefined}
                      />
                    </span>
                    <small>0{j + 1}</small>
                    <strong>{name}</strong>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className={styles.playControl}
              aria-label={playing ? "Pause autoplay" : "Resume autoplay"}
              onClick={togglePlay}
            >
              <span className={styles.sr}>{playing ? "Ⅱ  PAUSE" : "▷  PLAY"}</span>
            </button>
          </div>
        </div>

        <div
          className={styles.product}
          aria-roledescription="carousel"
          aria-label="TERRAIN beauty device photos"
          onMouseEnter={() => setPhotoHover(true)}
          onMouseLeave={() => setPhotoHover(false)}
        >
          {PRODUCT_PHOTOS.map((p, j) => (
            <img
              key={p.src}
              src={p.src}
              alt={p.alt}
              className={j === photo ? styles.photoOn : undefined}
              aria-hidden={j === photo ? undefined : true}
              loading={j === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
            />
          ))}
          <div className={styles.photoDots}>
            {PRODUCT_PHOTOS.map((p, j) => (
              <button
                key={p.src}
                type="button"
                aria-label={`Show photo ${j + 1} of ${PRODUCT_PHOTOS.length}`}
                aria-current={j === photo ? "true" : undefined}
                onClick={() => setPhoto(j)}
              />
            ))}
          </div>
        </div>

        <div className={`${styles.visual} ${step === 3 ? styles.dark : ""}`} aria-live="polite">
          <div className={styles.ghost} aria-hidden="true">
            {label}
          </div>
          <div className={styles.stagelabel} aria-hidden="true">
            <span>
              {label} — {NAMES[step].toUpperCase()}
            </span>
            <span>{label} / 04</span>
          </div>

          {/* 01 — SCAN */}
          <div className={`${styles.scene} ${step === 0 ? styles.on : ""}`} aria-hidden={step !== 0}>
            <div className={styles.editorial}>
              <div className={`${styles.appframe} ${styles.scanframe}`}>
                <div className={styles.island} />
                <div className={styles.apphead}>
                  TERRAIN <span>01 / SCAN</span>
                </div>
                <div className={styles.appintro}>Skin scan</div>
                <div className={styles.scanlead}>Intelligent facial mapping</div>
                <div className={styles.portraitscan}>
                  <img
                    alt="Facial scan demonstration"
                    src="/assets/beauty-device/face-scan.webp"
                    width={1086}
                    height={1448}
                    decoding="async"
                  />
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <g fill="none" stroke="white" strokeWidth=".35" opacity=".85">
                      <path d="M30 24 Q50 10 70 24 L78 48 Q75 72 50 83 Q25 72 22 48Z" strokeDasharray="1 2" />
                      <path d="M50 20 V80 M27 45 H73 M30 61 H70" strokeDasharray="1 3" />
                      <path d="M30 30 L13 20 M70 30 L88 20 M30 52 L12 48 M70 52 L88 48 M34 69 L12 78 M66 69 L88 78" />
                    </g>
                    <g fill="white">
                      {[
                        [30, 30], [50, 27], [70, 30], [27, 45], [39, 44], [61, 44], [73, 45],
                        [30, 52], [70, 52], [50, 55], [34, 69], [66, 69], [50, 80],
                      ].map(([cx, cy]) => (
                        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r=".7" />
                      ))}
                    </g>
                  </svg>
                  <div className={styles.scanbeam} />
                </div>
                <div className={styles.scanstatus}>
                  <span>Scanning your skin</span>
                  <strong>72%</strong>
                </div>
                <div className={styles.track}>
                  <b style={{ width: "72%" }} />
                </div>
                <div className={styles.scanmetrics}>
                  {METRICS.map(([name, value]) => (
                    <div key={name}>
                      <span>{name}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                <div className={styles.appfoot}>
                  INTELLIGENT SKIN MAPPING <span>↗</span>
                </div>
              </div>
            </div>
          </div>

          {/* 02 — ANALYZE */}
          <div className={`${styles.scene} ${step === 1 ? styles.on : ""}`} aria-hidden={step !== 1}>
            <div className={styles.editorial}>
              <div className={styles.appframe}>
                <div className={styles.island} />
                <div className={styles.apphead}>
                  TERRAIN <span>02 / ANALYZE</span>
                </div>
                <div className={styles.appintro}>Your skin profile</div>
                <div className={styles.summary}>
                  <div className={styles.ring}>
                    <div>
                      <strong>37</strong>
                      <small> / 100</small>
                    </div>
                  </div>
                  <div>
                    <small>SKIN INDEX</small>
                    <h4>Know your skin.</h4>
                    <span>Six visible skin characteristics</span>
                  </div>
                </div>
                <div className={styles.metricgrid}>
                  {METRICS.map(([name, value]) => (
                    <div key={name} className={styles.metriccard}>
                      <div>
                        {name}
                        <strong>{value}</strong>
                      </div>
                      <div className={styles.track}>
                        <b style={{ width: `${value}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className={styles.appfoot}>
                  YOUR PERSONAL SKIN REPORT <span>↗</span>
                </div>
              </div>
            </div>
          </div>

          {/* 03 — SET GOALS */}
          <div className={`${styles.scene} ${step === 2 ? styles.on : ""}`} aria-hidden={step !== 2}>
            <div className={styles.editorial}>
              <div className={styles.appframe}>
                <div className={styles.island} />
                <div className={styles.apphead}>
                  TERRAIN <span>03 / SET GOALS</span>
                </div>
                <div className={styles.appintro}>Your beauty priorities</div>
                <div className={styles.goalintro}>Select the concerns you want to focus on.</div>
                <div className={styles.goalgrid}>
                  {GOALS.map(([name, note, d], j) => (
                    <button
                      key={name}
                      type="button"
                      className={`${styles.goalcard} ${chosen[j] ? styles.chosen : ""}`}
                      aria-pressed={chosen[j]}
                      onClick={() => setChosen((list) => list.map((v, k) => (k === j ? !v : v)))}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d={d} />
                      </svg>
                      <strong>{name}</strong>
                      <small>{note}</small>
                      <span className={styles.tick}>✓</span>
                    </button>
                  ))}
                </div>
                <button type="button" className={styles.appaction} onClick={() => show(3)}>
                  Create my ritual <span>→</span>
                </button>
              </div>
            </div>
          </div>

          {/* 04 — PERSONALIZE (device video fills the stage) */}
          <div className={`${styles.scene} ${styles.vid} ${step === 3 ? styles.on : ""}`} aria-hidden={step !== 3}>
            <video
              ref={videoRef}
              className={styles.deviceVideo}
              src="/assets/beauty-device/beauty-device.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="TERRAIN beauty device video"
            />
            <div className={styles.panel}>
              YOUR RITUAL<strong>04</strong>
              <em>Personalized care</em>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
