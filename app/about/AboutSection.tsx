"use client";

import { useEffect, useRef, useState } from "react";
import SiteHeader from "../components/SiteHeader";
import { introScript, useAboutIntro } from "./useAboutIntro";

/** Full-bleed background photo behind the About copy (the carousel was retired). */
const ABOUT_PHOTO = {
  src: "/about/product-grid-mobile.webp", // mobile (9:16, empty band across the middle for the copy)
  wideSrc: "/about/product-grid-wide.webp", // desktop (2.4:1)
  alt: "TERRAIN beauty device, U27 sunscreen and V34 serum shown alone and together against pink fluted glass",
};

/**
 * ABOUT — the former #about section of the home page.
 * Markup and styled-jsx rules moved verbatim from the former one-page app/page.tsx.
 */
export default function AboutSection() {
  // the photo fades in once decoded instead of popping in over the beige base
  const photoRef = useRef<HTMLImageElement | null>(null);
  const [photoReady, setPhotoReady] = useState(false);
  useEffect(() => {
    if (photoRef.current?.complete) setPhotoReady(true);
  }, []);

  // computers only: the brand film plays once, then the page returns to normal
  const pageRef = useRef<HTMLElement | null>(null);
  const introRef = useRef<HTMLVideoElement | null>(null);
  useAboutIntro(pageRef, introRef);

  return (
    <>
      <main className="site">
        <section id="about" className="section aboutTypographySection">
          <SiteHeader active="about" />

          <main ref={pageRef} className="terrainAbout" suppressHydrationWarning>
            {/* text/plain in the browser: React warns about rendering executable scripts there */}
            <script
              type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: introScript }}
            />
            <figure className="taPhoto">
              <link rel="preload" as="image" href={ABOUT_PHOTO.wideSrc} media="(min-width: 701px)" fetchPriority="high" />
              <link rel="preload" as="image" href={ABOUT_PHOTO.src} media="(max-width: 700px)" fetchPriority="high" />
              <picture>
                {/* desktop: the 2.4:1 wide artwork fills any window shape */}
                <source media="(min-width: 701px)" srcSet={ABOUT_PHOTO.wideSrc} />
                <img
                  ref={photoRef}
                  className="taPhotoMain"
                  data-ready={photoReady ? "true" : undefined}
                  src={ABOUT_PHOTO.src}
                  alt={ABOUT_PHOTO.alt}
                  loading="eager"
                  fetchPriority="high"
                  draggable={false}
                  onLoad={() => setPhotoReady(true)}
                />
              </picture>
              {/* inside the figure, so the page's light effects keep flowing over the film */}
              <video ref={introRef} className="taIntro" muted playsInline preload="none" aria-hidden="true" tabIndex={-1} />
            </figure>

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
          --serif: "Instrument Serif", "Instrument Serif Fallback", Georgia, serif;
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
          position: absolute;
          inset: 0;
          z-index: 0;
          margin: 0;
          overflow: hidden;
          pointer-events: none;
        }

        .taPhoto img {
          position: absolute;
          inset: 0;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .taPhoto img.taPhotoMain {
          opacity: 0;
          transition: opacity 0.6s ease;
        }

        .taPhoto img.taPhotoMain[data-ready="true"] {
          opacity: 1;
        }

        .taPhoto {
          opacity: 0.85;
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

          .taWater {
            opacity: 0.22;
          }

          /* mobile: the 9:16 artwork; its empty middle band holds the centred copy */
          .taPhoto img.taPhotoMain {
            object-position: center 50%;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .taRipple,
          .taPhoto::before,
          .taPhoto::after {
            animation: none;
          }

          .taPhoto img.taPhotoMain {
            transition: none;
          }
        }

        /* ==================================================
           CENTRED EDITORIAL LAYOUT (the user's About mock-up):
           italic caps eyebrow · large serif title, second line italic ·
           centred sentence-case description, over the four-up photo.
        ================================================== */
        .taMain {
          grid-template-columns: 1fr;
          justify-items: center;
          gap: 0;
        }

        .taMain::before {
          content: "";
          position: absolute;
          left: 50%;
          top: 50%;
          z-index: -1;
          width: min(64vw, 1100px);
          height: 150%;
          transform: translate(-50%, -50%);
          background: radial-gradient(
            ellipse at center,
            rgba(250, 232, 229, 0.78) 0%,
            rgba(250, 232, 229, 0.5) 38%,
            rgba(250, 232, 229, 0) 70%
          );
          pointer-events: none;
        }

        .taCopy {
          min-height: 0;
          align-items: center;
          text-align: center;
          color: #2e1f19;
        }

        /* type = the HOME first-slide statement, one face only:
           Instrument Serif 400, all caps, 0.17em tracking, 1.28 line height,
           no italics; two sizes (title / small), one colour */
        .taLabel,
        .taCopy h1,
        .taCopy h1 em,
        .taDescription,
        .taScience {
          font-family: var(--serif);
          font-weight: 400;
          font-style: normal;
          line-height: 1.28;
          letter-spacing: 0.17em;
          text-transform: uppercase;
          color: #0a0a0a;
        }

        .taLabel {
          margin: 0 0 clamp(16px, 1.6vw, 30px);
          font-size: clamp(12px, 0.9vw, 16px);
        }

        .taCopy h1 {
          margin: 0 0 clamp(16px, 1.6vw, 30px);
          font-size: clamp(28px, 2.25vw, 44px);
        }

        .taDescription {
          max-width: 34em;
          font-size: clamp(12px, 0.9vw, 16px);
        }

        .taScience {
          margin: 0;
          padding-top: clamp(16px, 1.6vw, 30px);
          font-size: clamp(12px, 0.9vw, 16px);
        }

        @media (max-width: 700px) {
          .taLabel,
          .taDescription,
          .taScience {
            font-size: 11px;
            line-height: 1.36;
            letter-spacing: 0.13em;
          }

          .taLabel {
            margin-bottom: 9px;
          }

          .taCopy h1 {
            margin-bottom: 9px;
            font-size: clamp(17px, 5vw, 22px);
            line-height: 1.36;
            letter-spacing: 0.13em;
          }

          .taScience {
            padding-top: 9px;
          }

          .taMain::before {
            width: 130vw;
            height: 140%;
            background: radial-gradient(
              ellipse at center,
              rgba(250, 232, 229, 0.88) 0%,
              rgba(250, 232, 229, 0.62) 42%,
              rgba(250, 232, 229, 0) 72%
            );
          }
        }
      `}</style>
    </>
  );
}
