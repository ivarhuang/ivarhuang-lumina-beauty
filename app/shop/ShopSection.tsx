"use client";

import ShopEditorial from "../components/ShopEditorial";

/**
 * SHOP — V4 Editorial (assets/shop/TERRAIN_SHOP_V4_Editorial.html).
 * Markup and styled-jsx rules moved verbatim from the former one-page app/page.tsx.
 */
export default function ShopSection() {
  return (
    <>
      <main className="site">
        <ShopEditorial />
      </main>

      <style jsx>{`
        /* ==================================================
           SHOP
           Scoped styles only — Product / Experience / About stay unchanged
        ================================================== */

        .shopSection {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
          justify-content: flex-start;
          padding: 20px 22px 28px;
          color: #0b0b0d;
          background:
            radial-gradient(circle at 18% 20%, rgba(121, 235, 239, 0.66) 0%, rgba(121, 235, 239, 0.14) 24%, rgba(121, 235, 239, 0) 46%),
            radial-gradient(circle at 74% 24%, rgba(213, 180, 255, 0.68) 0%, rgba(213, 180, 255, 0.16) 25%, rgba(213, 180, 255, 0) 48%),
            radial-gradient(circle at 76% 82%, rgba(255, 149, 176, 0.52) 0%, rgba(255, 149, 176, 0.12) 26%, rgba(255, 149, 176, 0) 50%),
            linear-gradient(135deg, #e8fbfb 0%, #eee5ff 48%, #ffdce6 100%);
        }

        .shopHeader {
          position: relative;
          z-index: 10;
        }

        .shopPageTitle {
          position: relative;
          z-index: 5;
          margin: 22px 0 20px;
          font-size: clamp(50px, 4.7vw, 90px);
          line-height: 0.9;
          font-weight: 400;
          letter-spacing: -0.065em;
        }

        .shopLayout {
          position: relative;
          z-index: 2;
          flex: 1;
          min-height: 0;
          display: grid;
          grid-template-columns: minmax(0, 1.18fr) minmax(390px, 0.82fr);
          gap: clamp(34px, 5vw, 84px);
          align-items: stretch;
        }

        .shopVisual {
          position: relative;
          min-width: 0;
          min-height: 0;
          display: grid;
          grid-template-rows: minmax(0, 1fr) auto;
          gap: 14px;
        }

        .shopMediaStage {
          position: relative;
          min-height: 0;
          overflow: hidden;
          aspect-ratio: 3 / 2;
          background: rgba(255,255,255,0.16);
          border-radius: 16px;
        }

        .shopGalleryMainMedia {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
          background: #000;
        }

        .shopThumbViewport {
          width: min(100%, 650px);
          margin: 0 auto;
          overflow-x: auto;
          overflow-y: hidden;
          scroll-snap-type: x mandatory;
          scrollbar-width: none;
          overscroll-behavior-inline: contain;
        }

        .shopThumbViewport::-webkit-scrollbar {
          display: none;
        }

        .shopThumbTrack {
          width: max-content;
          display: flex;
          align-items: center;
          gap: 10px;
          padding-inline: calc(325px - 48px);
        }

        .shopThumb {
          flex: 0 0 96px;
          width: 96px;
          padding: 0;
          border: 0;
          background: transparent;
          color: #0b0b0d;
          cursor: pointer;
          scroll-snap-align: center;
          opacity: 0.48;
          transform: scale(0.92);
          transition:
            opacity 0.25s ease,
            transform 0.25s ease;
        }

        .shopThumb:hover {
          opacity: 0.78;
        }

        .shopThumbActive {
          opacity: 1;
          transform: scale(1);
        }

        .shopThumbMedia {
          position: relative;
          display: block;
          width: 96px;
          aspect-ratio: 3 / 2;
          overflow: hidden;
          border: 1px solid rgba(10,10,13,0.18);
          background: rgba(255,255,255,0.28);
          border-radius: 8px;
        }

        .shopThumbActive .shopThumbMedia {
          border-color: rgba(10,10,13,0.72);
        }

        .shopThumbMedia img,
        .shopThumbMedia video {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
        }

        .shopPanel {
          min-height: 0;
          display: flex;
          flex-direction: column;
          padding: 4px 0 2px;
        }

        .shopCopy {
          padding: clamp(14px, 2.4vh, 28px) 0 28px;
        }

        .shopEyebrow {
          margin: 0 0 16px;
          font-size: 10px;
          line-height: 1;
          font-weight: 600;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .shopCopy h2 {
          margin: 0;
          max-width: 620px;
          font-size: clamp(38px, 3.8vw, 72px);
          line-height: 0.9;
          font-weight: 500;
          letter-spacing: -0.055em;
        }

        .shopDescription {
          max-width: 520px;
          margin: 28px 0 0;
          font-size: clamp(14px, 0.95vw, 17px);
          line-height: 1.5;
          letter-spacing: -0.015em;
          opacity: 0.7;
        }

        .shopFeatureList {
          margin-top: auto;
          border-top: 1px solid rgba(12, 12, 16, 0.24);
        }

        .shopFeatureList {
          border-top: 1px solid rgba(12, 12, 16, 0.22);
        }

        .shopFeatureRow {
          padding: 14px 0 13px;
          border-bottom: 1px solid rgba(12, 12, 16, 0.18);
          display: grid;
          grid-template-columns: minmax(190px, 0.72fr) minmax(0, 1fr);
          gap: 24px;
          align-items: baseline;
        }

        .shopFeatureRow strong {
          font-size: 11px;
          line-height: 1.15;
          font-weight: 600;
          letter-spacing: 0.03em;
        }

        .shopFeatureRow span {
          font-size: 12.5px;
          line-height: 1.5;
          opacity: 0.72;
          max-width: 380px;
        }

        .shopPurchase {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 18px;
          align-items: end;
          padding-top: 10px;
        }

        .shopPriceBlock {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .shopPriceBlock span {
          font-size: 9px;
          line-height: 1;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          opacity: 0.58;
        }

        .shopPriceBlock strong {
          font-size: clamp(20px, 1.6vw, 30px);
          line-height: 1;
          font-weight: 500;
          letter-spacing: -0.035em;
        }

        .shopButton {
          min-width: 180px;
          height: 52px;
          padding: 0 28px;
          border: 1px solid #0a0a0d;
          border-radius: 999px;
          background: #0a0a0d;
          color: #ffffff;
          font: inherit;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.08em;
          cursor: pointer;
          transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
        }

        .shopButton:hover {
          transform: translateY(-2px);
          background: transparent;
          color: #0a0a0d;
        }

        .shopCheckoutNote {
          margin: 12px 0 0;
          text-align: right;
          font-size: 8px;
          line-height: 1;
          letter-spacing: 0.14em;
          opacity: 0.48;
        }

        @media (max-width: 1100px) {
          .shopSection {
            min-height: auto;
          }

          .shopLayout {
            grid-template-columns: minmax(0, 1fr) minmax(330px, 0.82fr);
            gap: 32px;
          }

          .shopThumbViewport {
            width: min(100%, 520px);
          }

          .shopThumbTrack {
            padding-inline: calc(260px - 48px);
          }
        }

        @media (max-width: 700px) {
          .shopSection {
            padding: 14px 12px 34px;
          }

          .shopPageTitle {
            margin: 28px 0;
            font-size: 16vw;
          }

          .shopLayout {
            display: block;
          }

          .shopVisual {
            min-height: 0;
            gap: 12px;
          }

          .shopMediaStage {
            width: 100%;
            min-height: 0;
            aspect-ratio: 3 / 2;
          }

          .shopThumbViewport {
            width: 100%;
          }

          .shopThumbTrack {
            gap: 8px;
            padding-inline: calc(50vw - 41px);
          }

          .shopThumb {
            flex-basis: 82px;
            width: 82px;
          }

          .shopThumbMedia {
            width: 82px;
            aspect-ratio: 3 / 2;
          }

          .shopPanel {
            padding-top: 32px;
          }

          .shopCopy {
            padding: 18px 0 24px;
          }

          .shopCopy h2 {
            font-size: 13vw;
          }

          .shopDescription {
            margin-top: 20px;
            font-size: 15px;
          }

          .shopFeatureRow {
            grid-template-columns: 1fr;
            gap: 6px;
            padding: 16px 0 14px;
          }

          .shopFeatureRow strong {
            font-size: 11px;
          }

          .shopFeatureRow span {
            font-size: 13px;
            line-height: 1.5;
            opacity: 0.72;
            max-width: none;
          }

          .shopPurchase {
            grid-template-columns: 1fr;
            align-items: stretch;
          }

          .shopButton {
            width: 100%;
          }

          .shopCheckoutNote {
            text-align: left;
          }
        }
      `}</style>
    </>
  );
}
