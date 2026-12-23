"use client";

import { useEffect, useState } from "react";
import SiteHeader from "../components/SiteHeader";

/**
 * Product photos shown on the right, cross-fading automatically.
 * To add a photo: put the file in public/about/ and add one line here.
 */
const ABOUT_PHOTOS = [
  {
    src: "/about/product-set-01.webp",
    alt: "TERRAIN beauty device, U27 Total Radiance sunscreen and V34 Intensive Repair serum side by side in pink studio light",
  },
  {
    src: "/about/product-set-02-u27.webp",
    alt: "U27 Tinted Sunscreen tube on a pink pedestal",
  },
  {
    src: "/about/product-set-03-v34.webp",
    alt: "V34 Skin Recovery System serum bottle on a pink pedestal",
  },
  {
    src: "/about/product-set-04-device.webp",
    alt: "TERRAIN beauty device in side profile against a pink wall",
  },
];

const ROTATE_MS = 5000;

/**
 * ABOUT — the former #about section of the home page.
 * Markup and styled-jsx rules moved verbatim from the former one-page app/page.tsx.
 */
export default function AboutSection() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = ABOUT_PHOTOS.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setCurrent((index) => (index + 1) % count);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  return (
    <>
      <main className="site">
        <section id="about" className="section aboutTypographySection">
          <SiteHeader active="about" />

          <main className="terrainAbout">
            <div className="taWater" aria-hidden="true">
              <svg
                viewBox="0 0 1440 900"
                preserveAspectRatio="xMidYMid slice"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <filter id="ta-blur">
                    <feGaussianBlur stdDeviation="13" />
                  </filter>
                  <filter id="ta-soft">
                    <feGaussianBlur stdDeviation="4" />
                  </filter>
                </defs>
                <g
                  className="taRipple"
                  fill="none"
                  stroke="#fff9ef"
                  filter="url(#ta-blur)"
                >
                  <path
                    strokeWidth="24"
                    d="M180 950 Q490 590 850 740 T1510 450 M260 1000 Q550 660 920 800 T1550 520 M340 1050 Q610 730 990 860 T1580 590"
                  />
                  <path
                    strokeWidth="15"
                    d="M480 -90 Q850 280 1460 90 M570 -120 Q940 220 1490 20"
                  />
                </g>
                <g
                  className="taRipple"
                  fill="none"
                  stroke="#fffaf3"
                  filter="url(#ta-soft)"
                  strokeWidth="3"
                >
                  <path d="M180 950 Q490 590 850 740 T1510 450 M260 1000 Q550 660 920 800 T1550 520 M340 1050 Q610 730 990 860 T1580 590 M480 -90 Q850 280 1460 90 M570 -120 Q940 220 1490 20" />
                </g>
              </svg>
            </div>

            <div className="taMain">
              <div className="taCopy">
                <p className="taLabel">ABOUT / OUR PHILOSOPHY</p>
                <h1>
                  Beauty begins
                  <br />
                  <em>with balance.</em>
                </h1>
                <p className="taDescription">
                  We believe beauty is not a fixed destination, but a personal
                  experience shaped by science, technology and everyday care.
                </p>
                <p className="taScience">SCIENCE. SKIN. SELF.</p>
              </div>

              <figure
                className="taPhoto"
                aria-roledescription={count > 1 ? "carousel" : undefined}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
              >
                {ABOUT_PHOTOS.map((photo, index) => (
                  <img
                    key={photo.src}
                    src={photo.src}
                    alt={photo.alt}
                    className={index === current ? "isActive" : undefined}
                    aria-hidden={index === current ? undefined : true}
                    loading={index === 0 ? "eager" : "lazy"}
                    draggable={false}
                  />
                ))}
                {count > 1 && (
                  <div className="taDots">
                    {ABOUT_PHOTOS.map((photo, index) => (
                      <button
                        key={photo.src}
                        type="button"
                        aria-label={`Show photo ${index + 1} of ${count}`}
                        aria-current={index === current ? "true" : undefined}
                        onClick={() => setCurrent(index)}
                      />
                    ))}
                  </div>
                )}
              </figure>
            </div>
          </main>
        </section>
      </main>

      <style jsx>{`
        /* ==================================================
           ABOUT — TERRAIN_ABOUT_Typography.html
           Header remains the shared site component above this content.
        ================================================== */

        .aboutTypographySection {
          --serif: "Instrument Serif", Georgia, serif;
          --sans: "Instrument Sans", Arial, sans-serif;
          min-height: 100svh;
          padding: 0;
          justify-content: flex-start;
          background: #ead7cb;
          color: #30231d;
        }

        .terrainAbout {
          position: relative;
          isolation: isolate;
          flex: 1 0 auto;
          min-height: 0;
          overflow: hidden;
          padding: clamp(75px, 8vw, 145px) 7vw;
          display: flex;
          flex-direction: column;
          justify-content: center;
          background: #ead7cb;
          font-family: var(--sans);
          font-weight: 400;
        }

        .taMain {
          position: relative;
          z-index: 1;
          display: grid;
          /* copy 40% · photo 60% on desktop */
          grid-template-columns: 2fr 3fr;
          align-items: center;
          gap: 5vw;
          min-height: 0;
        }

        .taCopy {
          min-height: clamp(310px, 29vw, 490px);
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: flex-start;
        }

        /* type follows the HOME first-slide statement: Instrument Serif 400,
           uppercase, 0.17em tracking, 1.28 line height, no italics,
           two sizes (title / small). Colours unchanged. */
        .taLabel {
          margin: 0 0 2vw;
          font-family: var(--serif);
          font-size: clamp(12px, 0.9vw, 16px);
          font-weight: 400;
          line-height: 1.28;
          letter-spacing: 0.17em;
          text-transform: uppercase;
        }

        .taCopy h1 {
          margin: 0 0 2vw;
          font-family: var(--serif);
          font-size: clamp(28px, 2.25vw, 44px);
          font-weight: 400;
          line-height: 1.28;
          letter-spacing: 0.17em;
          text-transform: uppercase;
        }

        .taCopy h1 em {
          font-weight: 400;
          font-style: normal;
        }

        .taDescription {
          max-width: 30em;
          margin: 0;
          font-family: var(--serif);
          font-size: clamp(12px, 0.9vw, 16px);
          font-weight: 400;
          line-height: 1.28;
          letter-spacing: 0.17em;
          text-transform: uppercase;
        }

        .taScience {
          margin: auto 0 0;
          padding-top: 3vw;
          font-family: var(--serif);
          font-size: clamp(12px, 0.9vw, 16px);
          font-weight: 400;
          line-height: 1.28;
          letter-spacing: 0.17em;
          text-transform: uppercase;
        }

        .taPhoto {
          position: relative;
          align-self: center;
          justify-self: end;
          width: 100%;
          max-width: 900px;
          aspect-ratio: 16 / 9;
          margin: 0;
          overflow: hidden;
        }

        .taPhoto img {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0;
          transition: opacity 1.2s ease;
        }

        .taPhoto img.isActive {
          opacity: 1;
        }

        .taDots {
          position: absolute;
          left: 50%;
          bottom: 14px;
          z-index: 2;
          display: flex;
          gap: 8px;
          transform: translateX(-50%);
        }

        .taDots button {
          width: 7px;
          height: 7px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.9);
          border-radius: 50%;
          background: transparent;
          cursor: pointer;
          transition: background 0.3s ease;
        }

        .taDots button[aria-current="true"] {
          background: #fff;
        }

        .taPhoto::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: 1;
          pointer-events: none;
          background: linear-gradient(
            115deg,
            transparent 23%,
            rgba(255, 244, 226, 0.36) 43%,
            rgba(255, 249, 239, 0.52) 49%,
            transparent 68%
          );
          mix-blend-mode: screen;
          animation: taShimmer 7s ease-in-out infinite alternate;
        }

        .taPhoto::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: radial-gradient(
            ellipse at 50% 42%,
            rgba(255, 239, 221, 0.25),
            transparent 65%
          );
          mix-blend-mode: screen;
          animation: taLight 6s ease-in-out infinite alternate;
          transform: translateX(-18%);
          opacity: 0.3;
        }

        .taWater {
          position: absolute;
          inset: 0;
          z-index: 0;
          overflow: hidden;
          pointer-events: none;
          opacity: 0.85;
          mask-image: linear-gradient(110deg, transparent 3%, #000 48%);
        }

        .taWater svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
        }

        .taRipple {
          transform-origin: center;
          animation: taDrift 7s ease-in-out infinite alternate;
        }

        .taRipple:nth-child(2) {
          animation-duration: 9s;
          animation-direction: alternate-reverse;
        }

        @keyframes taDrift {
          0% {
            transform: translate(-100px, -55px) scale(1.03);
            opacity: 0.45;
          }
          100% {
            transform: translate(95px, 45px) scale(1.13);
            opacity: 1;
          }
        }

        @keyframes taShimmer {
          from {
            transform: translateX(-65%);
            opacity: 0.45;
          }
          to {
            transform: translateX(65%);
            opacity: 0.9;
          }
        }

        @keyframes taLight {
          0% {
            transform: translateX(-18%) translateY(3%);
            opacity: 0.25;
          }
          100% {
            transform: translateX(18%) translateY(-4%);
            opacity: 0.8;
          }
        }

        @media (max-width: 700px) {
          .terrainAbout {
            min-height: 0;
            padding: 75px 6vw 55px;
          }

          .taMain {
            grid-template-columns: 1fr;
            gap: 8vw;
          }

          .taCopy {
            min-height: 0;
          }

          .taLabel {
            margin-bottom: 5vw;
          }

          /* the HOME first slide's mobile statement: 17–22px, 0.13em, 1.36 */
          .taCopy h1 {
            margin-bottom: 4vw;
            font-size: clamp(17px, 5vw, 22px);
            line-height: 1.36;
            letter-spacing: 0.13em;
          }

          .taLabel,
          .taDescription,
          .taScience {
            font-size: 11px;
            line-height: 1.36;
            letter-spacing: 0.13em;
          }

          .taScience {
            margin-top: 2vw;
            padding-top: 7vw;
          }

          .taPhoto {
            justify-self: center;
          }

          .taWater {
            opacity: 0.22;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .taRipple,
          .taPhoto::before,
          .taPhoto::after {
            animation: none;
          }

          .taPhoto img {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
