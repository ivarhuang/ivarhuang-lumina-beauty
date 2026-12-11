"use client";

import SiteHeader from "./components/SiteHeader";
import CategoryEntries from "./components/CategoryEntries";

export default function Home() {
  return (
    <>
      <main className="site">
        {/* ==================================================
            HERO
        ================================================== */}

        <section id="home" className="hero terrainHero">
          <SiteHeader active="home" />

          <img
            className="terrainHeroPortrait"
            src="/terrain-hero.png"
            alt="Platinum-blonde TERRAIN beauty portrait"
            width="1584"
            height="960"
            fetchPriority="high"
          />
          <div className="terrainHeroWash" aria-hidden="true" />
          <div className="terrainLight terrainLight--one" aria-hidden="true" />
          <div className="terrainLight terrainLight--two" aria-hidden="true" />

          <div className="heroStatement">
            <span>WE CREATE</span>
            <span>BEAUTY PEOPLE CAN</span>
            <span>SEE, FEEL AND TRUST.</span>
            <i aria-hidden="true" />
          </div>

          <a className="terrainScroll" href="#categories" aria-label="Scroll to product categories">
            <span /><span />
          </a>
        </section>

        {/* ==================================================
            PRODUCT CATEGORIES — Skincare / Beauty Device / Wellness
        ================================================== */}

        <CategoryEntries />
      </main>

      <style jsx>{`
        /* ==================================================
           MOBILE ONLY: COMPACT TOP NAV
           HOME | PRODUCT | TECHNOLOGY | ABOUT | SHOP | STUDIO
           Desktop / tablet remain unchanged.
        ================================================== */
        @media (max-width: 700px) {
          /* HERO: keep the complete navigation at the top-right. */
          .heroNav {
            top: 18px !important;
            right: 12px !important;
            bottom: auto !important;
            left: auto !important;
            width: auto !important;
            max-width: calc(100vw - 24px) !important;
            margin: 0 !important;
            padding: 0 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: flex-end !important;
            gap: 0 !important;
            font-size: 8px !important;
            line-height: 1 !important;
            white-space: nowrap !important;
          }

          .heroNav a {
            flex: 0 0 auto;
            padding: 0 5px !important;
            border-right: 1px solid rgba(255, 255, 255, 0.55);
            line-height: 1 !important;
          }

          .heroNav a:first-child {
            padding-left: 0 !important;
          }

          .heroNav a:last-child {
            padding-right: 0 !important;
            border-right: 0;
          }

          /* PRODUCT / TECHNOLOGY / ABOUT / SHOP: same compact rule. */
          .productHeader,
          .contentSectionHeader {
            gap: 8px !important;
            min-width: 0 !important;
          }

          .sectionNav {
            flex: 1 1 auto !important;
            min-width: 0 !important;
            max-width: 100% !important;
            margin-left: auto !important;
            display: flex !important;
            align-items: center !important;
            justify-content: flex-end !important;
            gap: 0 !important;
            font-size: 8px !important;
            line-height: 1 !important;
            letter-spacing: 0 !important;
            white-space: nowrap !important;
          }

          .sectionNav a {
            flex: 0 0 auto !important;
            padding: 0 4px !important;
            border-right: 1px solid rgba(255, 255, 255, 0.55);
            line-height: 1 !important;
          }

          .sectionNav a:first-child {
            padding-left: 0 !important;
          }

          .sectionNav a:last-child {
            padding-right: 0 !important;
            border-right: 0;
          }
        }
      `}</style>
    </>
  );
}
