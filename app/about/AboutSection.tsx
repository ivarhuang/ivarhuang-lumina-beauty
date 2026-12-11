"use client";

import SiteHeader from "../components/SiteHeader";

/**
 * ABOUT — the former #about section of the home page.
 * Markup and styled-jsx rules moved verbatim from the former one-page app/page.tsx.
 */
export default function AboutSection() {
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

              <figure className="taPhoto">
                <img
                  src="/about-typography.webp"
                  alt="U27, V34 and front-facing pink beauty device under heart-shaped studio lighting"
                />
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
          grid-template-columns: 1fr 1fr;
          align-items: center;
          gap: 7vw;
          min-height: 0;
        }

        .taCopy {
          min-height: clamp(310px, 29vw, 490px);
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: flex-start;
        }

        .taLabel {
          margin: 0 0 2vw;
          font-family: var(--sans);
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.12em;
        }

        .taCopy h1 {
          margin: 0 0 2vw;
          font-family: var(--serif);
          font-size: clamp(44px, 5.28vw, 76px);
          font-weight: 400;
          line-height: 0.99;
          letter-spacing: -0.015em;
        }

        .taCopy h1 em {
          font-weight: 400;
          font-style: italic;
        }

        .taDescription {
          max-width: 39ch;
          margin: 0;
          font-family: var(--sans);
          font-size: 16px;
          font-weight: 400;
          line-height: 1.55;
        }

        .taScience {
          margin: auto 0 0;
          padding-top: 3vw;
          font-family: var(--sans);
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.26em;
        }

        .taPhoto {
          position: relative;
          align-self: center;
          justify-self: end;
          width: 100%;
          max-width: 640px;
          aspect-ratio: 725 / 452;
          margin: 0;
          overflow: hidden;
        }

        .taPhoto img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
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

          .taCopy h1 {
            margin-bottom: 4vw;
            font-size: clamp(46px, 10vw, 64px);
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
        }
      `}</style>
    </>
  );
}
