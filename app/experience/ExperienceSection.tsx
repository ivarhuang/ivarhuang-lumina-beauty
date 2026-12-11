"use client";

import ExperienceV2 from "../components/ExperienceV2";
import SiteHeader from "../components/SiteHeader";

/**
 * EXPERIENCE — the former #technology section of the home page.
 * Markup and styled-jsx rules moved verbatim from the former one-page app/page.tsx.
 */
export default function ExperienceSection() {
  return (
    <>
      <main className="site">
        <section
          id="technology"
          className="section sectionDark contentSection experienceSection"
        >
          <SiteHeader active="technology" />
          <ExperienceV2 />
        </section>
      </main>

      <style jsx>{`
        .productHeader {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }

        .brandLockup {
          display: inline-flex;
          align-items: flex-end;
          gap: 5px;
          height: 20px;
          line-height: 1;
        }

        .brandLuminaLogo {
          display: inline-flex;
          align-items: flex-end;
          gap: 0;
          height: 19px;
          color: currentColor;
          flex: 0 0 auto;
        }

        .brandLuminaLogo svg {
          display: block;
          height: 19px;
          width: auto;
          overflow: visible;
          flex: 0 0 auto;
        }

        .brandBeautyText {
          display: inline-block;
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
          letter-spacing: -0.03em;
          padding-bottom: 1px;
        }

        /* On the black Technology page, use the same warm off-white
           as the Product page background instead of pure white. */
        .sectionDark .brandLockup {
          color: #f4f4f1;
        }

        .contentSection {
          position: relative;
          padding:
            20px
            22px
            70px;
        }

        .contentSectionAbout {
          background: #f4f4f1;
          color: #090909;
        }

        .contentSectionHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
          line-height: 1;
        }

        .sectionNav {
          display: flex;
          align-items: center;
          gap: 30px;
          margin-left: auto;
          font-size: 13px;
          font-weight: 500;
          line-height: 1;
          letter-spacing: normal;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .sectionNav a {
          color: inherit;
          text-decoration: none;
          opacity: 0.9;
          transition: opacity 0.2s ease;
        }

        .sectionNav a:hover {
          opacity: 0.55;
        }

        .contentSectionBrand {
          font-weight: 700;
          letter-spacing: -0.03em;
        }

        .contentSectionPageTitle {
          margin:
            22px
            0
            28px;

          font-size: clamp(
            50px,
            4.7vw,
            90px
          );

          line-height: 0.9;
          font-weight: 400;
          letter-spacing: -0.065em;
        }

        .contentSectionHeroTitle {
          margin-top: auto !important;
        }

        .experienceSection {
          position: relative;
          height: 100svh;
          min-height: 100svh;
          overflow: hidden;
          padding: 0 !important;
          justify-content: flex-start;
          color: #ffffff;
          background:
            radial-gradient(
              circle at 16% 20%,
              rgba(118, 242, 235, 0.82) 0%,
              rgba(118, 242, 235, 0.18) 20%,
              rgba(118, 242, 235, 0) 42%
            ),
            radial-gradient(
              circle at 50% 18%,
              rgba(215, 173, 255, 0.88) 0%,
              rgba(215, 173, 255, 0.18) 24%,
              rgba(215, 173, 255, 0) 44%
            ),
            radial-gradient(
              circle at 36% 70%,
              rgba(255, 185, 118, 0.86) 0%,
              rgba(255, 185, 118, 0.18) 24%,
              rgba(255, 185, 118, 0) 46%
            ),
            radial-gradient(
              circle at 84% 72%,
              rgba(255, 103, 133, 0.78) 0%,
              rgba(255, 103, 133, 0.22) 22%,
              rgba(255, 103, 133, 0) 44%
            ),
            linear-gradient(
              135deg,
              #9ddff2 0%,
              #b59bff 38%,
              #ff8fb1 68%,
              #ff9a5a 100%
            );
        }

        @media (max-width: 760px) {
          .experienceSection {
            height: auto;
            min-height: 100svh;
            overflow: visible;
          }
        }


        .experienceGlobe {
          position: absolute;

          /* much bigger and brighter: roughly an extra 1/2 size */
          left: clamp(-220px, -12vw, -110px);
          bottom: clamp(-210px, -15vw, -110px);

          width: clamp(580px, 58vw, 980px);
          aspect-ratio: 1 / 1;

          z-index: 1;

          border-radius: 50%;
          overflow: hidden;

          pointer-events: none;

          opacity: 0.44;

          border:
            1px solid
            rgba(255, 255, 255, 0.24);

          background:
            radial-gradient(
              circle at 35% 30%,
              rgba(255, 255, 255, 0.24),
              rgba(255, 255, 255, 0.08) 42%,
              rgba(255, 255, 255, 0.02) 68%,
              transparent 72%
            );

          box-shadow:
            inset -18px -12px 40px rgba(0, 0, 0, 0.05),
            0 24px 60px rgba(36, 18, 64, 0.05);

          transform:
            rotate(-10deg);
        }

        .experienceGlobeTexture {
          position: absolute;

          inset: -8% -42%;

          background:
            radial-gradient(
              circle,
              rgba(255, 255, 255, 0.94) 0 1.25px,
              transparent 1.7px
            );

          background-size:
            11px 11px;

          opacity: 0.88;

          animation:
            experienceGlobeSurface 24s
            linear
            infinite;

          mask-image:
            radial-gradient(
              circle at center,
              #000 0%,
              #000 66%,
              transparent 72%
            );

          -webkit-mask-image:
            radial-gradient(
              circle at center,
              #000 0%,
              #000 66%,
              transparent 72%
            );
        }

        .experienceGlobeTexture::before {
          content: "";

          position: absolute;

          inset: 10% 18%;

          border-radius: 48% 52% 46% 54% / 58% 42% 60% 40%;

          background:
            linear-gradient(
              145deg,
              rgba(255, 255, 255, 0.52),
              rgba(255, 255, 255, 0.10)
            );

          filter: blur(2px);

          opacity: 0.66;

          transform:
            rotate(18deg)
            scaleX(0.82);
        }

        .experienceGlobeMeridian,
        .experienceGlobeLatitude {
          position: absolute;

          left: 50%;
          top: 50%;

          border:
            1px solid
            rgba(255, 255, 255, 0.24);

          border-radius: 50%;

          pointer-events: none;
        }

        .experienceGlobeMeridian {
          width: 64%;
          height: 100%;

          transform:
            translate(-50%, -50%);
        }

        .experienceGlobeMeridianTwo {
          width: 30%;

          opacity: 0.72;
        }

        .experienceGlobeLatitude {
          width: 100%;
          height: 52%;

          transform:
            translate(-50%, -50%);
        }

        .experienceGlobeLatitudeTwo {
          height: 24%;

          opacity: 0.72;
        }

        .experienceGlobe::after {
          content: "";

          position: absolute;

          inset: 0;

          border-radius: 50%;

          background:
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.05),
              transparent 34%,
              transparent 66%,
              rgba(0, 0, 0, 0.06)
            );

          pointer-events: none;
        }

        @keyframes experienceGlobeSurface {
          from {
            transform:
              translateX(0)
              rotate(0.001deg);
          }

          to {
            transform:
              translateX(22%)
              rotate(0.001deg);
          }
        }

        @media (max-width: 900px) {
          .experienceGlobe {
            width: clamp(420px, 82vw, 620px);
            left: -180px;
            bottom: -90px;
            opacity: 0.36;
          }
        }

        .experienceMain {
          flex: 1;
          min-height: 0;
          display: grid;
          grid-template-columns:
            minmax(320px, 0.9fr)
            minmax(0, 1.45fr);
          gap: clamp(40px, 6vw, 110px);
          align-items: end;
        }

        .experienceIntro {
          position: relative;
          z-index: 6;

          display: flex;
          flex-direction: column;
          justify-content: space-between;
          min-height: 100%;
        }

        .experienceHeroTitle {
          position: relative;
          z-index: 8;

          margin: 0;

          color: #ffffff;
          opacity: 0.5;

          pointer-events: none;

          overflow: visible;

          will-change: opacity;
        }

        .experienceLead {
          max-width: 320px;
          margin: 28px 0 0;
          font-size: clamp(14px, 0.95vw, 18px);
          line-height: 1.45;
          letter-spacing: -0.02em;
          opacity: 0.72;
        }

        .experienceVisualGrid {
          position: relative;
          z-index: 2;

          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: clamp(24px, 3vw, 46px);
          align-items: end;
          min-height: 0;
          max-width: 760px;
          justify-self: end;
          width: 100%;
        }

        .experienceVideoCard {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .experienceVideoCardOffset {
          transform: none;
        }

        .experienceCardMeta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 10px;
          line-height: 1;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          opacity: 0.62;
        }

        .experiencePhoneFrame {
          position: relative;
          width: 100%;
          aspect-ratio: 9 / 18.5;
          overflow: hidden;
          border-radius: 30px;
          border: 1px solid rgba(255, 255, 255, 0.34);
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(4px);
          box-shadow:
            0 20px 50px rgba(0, 0, 0, 0.12),
            inset 0 0 0 1px rgba(255, 255, 255, 0.05);
        }

        .experienceVideo {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
          background: rgba(255, 255, 255, 0.04);

          opacity: 0.9;

          filter:
            saturate(0.92)
            contrast(0.96);
        }

        .experienceCardCaption {
          font-size: 12px;
          line-height: 1.2;
          letter-spacing: -0.02em;
          opacity: 0.84;
        }


        @media (max-width: 900px) {
          .experienceGlobe {
            width: clamp(220px, 46vw, 340px);
            left: -48px;
            bottom: 18px;
            opacity: 0.28;
          }
        }

        @media (max-width: 1400px) {
          .experienceMain {
            grid-template-columns:
              minmax(280px, 0.85fr)
              minmax(0, 1.4fr);
            gap: 44px;
          }

          .experienceVideoCardOffset {
            transform: none;
          }

          .contentSection {
            padding:
              18px
              18px
              60px;
          }

          .contentSectionPageTitle {
            margin:
              18px
              0
              22px;
          }
        }

        @media (max-width: 900px) {
          .sectionNav {
            gap: 18px;
            font-size: 11px;
          }
        }

        @media (max-width: 700px) {
          .sectionNav {
            gap: 18px;
            font-size: 11px;
            letter-spacing: normal;
          }

          .experienceMain {
            display: block;
          }

          .experienceLead {
            max-width: none;
            margin: 18px 0 28px;
            font-size: 15px;
          }

          .experienceVisualGrid {
            grid-template-columns: 1fr;
            gap: 18px;
          }

          .experienceVideoCardOffset {
            transform: none;
          }

          .experiencePhoneFrame {
            max-width: 320px;
          }

          .experienceCardMeta,
          .experienceCardCaption {
            max-width: 320px;
          }

          .brandLockup {
            height: 16px;
            gap: 4px;
          }

          .brandLuminaLogo {
            height: 15px;
          }

          .brandLuminaLogo svg {
            height: 15px;
          }

          .brandBeautyText {
            font-size: 9px;
            padding-bottom: 1px;
          }

          .contentSection {
            padding:
              14px
              12px
              40px;
          }

          .contentSectionPageTitle {
            margin:
              28px
              0
              28px;

            font-size: 16vw;
          }
        }

        .techMotion {
          width: min(760px, 100%);
          margin-bottom: 20px;
        }

        .techMotionHead,
        .techMotionFoot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          font-size: 10px;
          line-height: 1;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .techMotionHead {
          margin-bottom: 10px;
        }

        .techMotionFoot {
          margin-top: 9px;
          font-size: 9px;
          opacity: 0.46;
        }

        .techMotionFootSingle {
          justify-content: flex-end;
          opacity: 1;
          color: #ffffff;
        }

        .techMotionFootSingle span {
          color: #ffffff !important;
          opacity: 1 !important;
        }

        .techMotionRail {
          position: relative;
          width: 100%;
          height: 44px;
          overflow: hidden;
          border-top: 1px solid rgba(0, 0, 0, 0.22);
          border-bottom: 1px solid rgba(0, 0, 0, 0.22);
          background:
            linear-gradient(
              90deg,
              rgba(0, 0, 0, 0.02),
              rgba(0, 0, 0, 0.06),
              rgba(0, 0, 0, 0.02)
            );
        }

        .techMotionRail::before {
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          top: 50%;
          height: 1px;
          background: rgba(0, 0, 0, 0.28);
          transform: translateY(-50%);
        }

        .techMotionLabels {
          position: absolute;
          inset: 0;
          z-index: 3;
          display: grid;
          grid-template-columns: repeat(8, minmax(0, 1fr));
          align-items: center;
          padding: 0 14px;
          pointer-events: none;
        }

        .techMotionLabels span {
          font-size: 10px;
          line-height: 1;
          font-weight: 600;
          letter-spacing: 0.02em;
          text-align: center;
          white-space: nowrap;
          mix-blend-mode: difference;
          color: #f4f4f1;
        }

        .techMotionLabels span:first-child {
          text-align: left;
        }

        .techMotionLabels span:last-child {
          text-align: right;
        }

        .techMotionScanner {
          position: absolute;
          z-index: 2;
          top: 6px;
          left: -110px;
          width: 110px;
          height: 30px;
          background: #0a0a0a;
          animation:
            techScan 3.2s cubic-bezier(0.65, 0, 0.35, 1)
            infinite alternate;
          will-change: transform;
        }

        .techMotionScanner::after {
          content: "";
          position: absolute;
          top: 0;
          right: -12px;
          width: 12px;
          height: 100%;
          background:
            linear-gradient(
              90deg,
              rgba(10, 10, 10, 0.28),
              rgba(10, 10, 10, 0)
            );
        }

        @keyframes techScan {
          0% {
            transform: translateX(0);
          }

          100% {
            transform: translateX(calc(760px + 110px));
          }
        }

        @media (max-width: 900px) {
          .techMotionScanner {
            animation-name: techScanTablet;
          }

          @keyframes techScanTablet {
            0% {
              transform: translateX(0);
            }

            100% {
              transform: translateX(calc(100vw - 10px));
            }
          }
        }

        @media (max-width: 700px) {
          .techMotion {
            margin-bottom: 32px;
          }

          .techMotionHead,
          .techMotionFoot {
            font-size: 8px;
          }

          .techMotionRail {
            height: 42px;
          }

          .techMotionLabels {
            padding: 0 8px;
          }

          .techMotionLabels span {
            font-size: 8px;
          }

          .techMotionScanner {
            top: 7px;
            width: 72px;
            height: 28px;
            left: -72px;
            animation-duration: 2.8s;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .techMotionScanner {
            animation-duration: 8s;
          }
        }

        /* MOBILE ONLY: EXPERIENCE poster title spacing */
        @media (max-width: 700px) {
          .experienceSection .experienceHeroTitle {
            width: 100% !important;
            max-width: 100% !important;
            overflow: visible !important;
            white-space: normal !important;
            line-height: 1 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 0 !important;
          }

          .experienceSection .experienceHeroTitle br {
            display: none !important;
          }

          .experienceSection .experienceHeroBeauty,
          .experienceSection .experienceHeroExperience {
            display: block !important;
            width: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            font-size: clamp(36px, 10vw, 44px) !important;
            line-height: 0.88 !important;
            letter-spacing: -0.02em !important;
            white-space: nowrap !important;
          }
        }
      `}</style>
    </>
  );
}
