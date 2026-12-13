"use client";

import Image from "next/image";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import FeatureIcon, { type FeatureIconName } from "./components/FeatureIcon";
import SiteHeader from "./components/SiteHeader";
import styles from "./home.module.css";

type Promotion = {
  headline: string;
  subtitle: string;
  learn: string;
  shop: string;
};

// focus: object-position on desktop; mobileFocus: object-position on narrow screens,
// where only the middle quarter of a 2:1 banner is visible.
type Feature = { eyebrow: string; lines: string[]; icons?: { icon: FeatureIconName; label: string[] }[] };

type Slide = { promotion?: Promotion; feature?: Feature; title: string; image: string | null; href: string | null; focus?: string; mobileFocus?: string };

const slides: Slide[] = [
  { title: "TERRAIN", image: "/terrain-hero.png", href: null },
  { title: "TERRAIN RF · EP · EMS 居家專業級美容儀，緊緻彈性、導入吸收、透亮細緻", image: "/terrain-beauty-device-ad.png", href: null, focus: "50% 40%", mobileFocus: "51% 40%",
    feature: {
      eyebrow: "RF · EP · EMS",
      lines: ["Professional", "Home Beauty Device"],
      icons: [
        { icon: "waves", label: ["Firm & Lift"] },
        { icon: "drop", label: ["Enhance", "Absorption"] },
        { icon: "sparkles", label: ["Refine", "Skin Texture"] },
      ],
    },
    promotion: {
      headline: "Beauty, Your Way.",
      subtitle: "Advanced technology. Personalized skincare.",
      learn: "/device",
      shop: "/shop?product=device",
    },
  },
  { title: "TERRAIN U27 輕透潤色防曬霜 SPF 50+ PA+++", image: "/terrain-u27-ad.png", href: null, focus: "center", mobileFocus: "60% center",
    promotion: {
      headline: "Face the Day, Beautifully.",
      subtitle: "Everyday protection. Effortless radiance.",
      learn: "/skincare#collection",
      shop: "/shop?product=u27",
    },
  },
  { title: "TERRAIN V51 修護平衡精華，舒緩修護、強化屏障、長效保濕", image: "/terrain-v51-ad.png", href: null, focus: "center", mobileFocus: "51% center",
    promotion: {
      headline: "Beauty Begins with Balance.",
      subtitle: "A moment of care for your everyday ritual.",
      learn: "/skincare",
      shop: "/shop?product=v51",
    },
  },
  { title: "TERRAIN PDRN 水潤修護凝膠，美容儀專用", image: "/terrain-pdrn-ad.png", href: null, focus: "center", mobileFocus: "50% center",
    promotion: {
      headline: "Better Together.",
      subtitle: "Designed to pair with your TERRAIN Beauty Device.",
      learn: "/device#beauty-device-title",
      shop: "/shop?product=pdrn",
    },
  },
];

const wrap = (index: number) => (index + slides.length) % slides.length;

export default function Home() {
  const [current, setCurrent] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef(0);
  const moved = useRef(false);
  const track = useRef<HTMLDivElement>(null);

  const go = useCallback((step: number) => {
    const elements = track.current?.children;
    const next = wrap(current + step);
    if (!elements || next === current) return;
    const direction = Math.sign(step);
    const offset = drag ?? 0;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 620;
    for (const element of elements) element.getAnimations().forEach(a => a.cancel());
    for (const index of [current, next]) {
      const from = index === current ? 0 : direction;
      elements[index].animate([
        { transform: `translateX(calc(${from * 100}% + ${offset}px))`, visibility: "visible" },
        { transform: `translateX(${(from - direction) * 100}%)`, visibility: "visible" },
      ], { duration, easing: "cubic-bezier(.22,.65,.28,1)" });
    }
    setCurrent(next);
  }, [current, drag]);

  useEffect(() => {
    if (drag !== null) return;
    const timer = window.setTimeout(() => go(1), 6000);
    return () => window.clearTimeout(timer);
  }, [go, drag]);

  return (
    <main id="home" className={styles.home}>
      <SiteHeader active="home" />
      <section className={`hero terrainHero ${styles.carousel}`} aria-label="TERRAIN highlights" aria-roledescription="carousel">
        <div ref={track} className={styles.track}
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0) return;
            (event.target as Element).setPointerCapture(event.pointerId);
            start.current = event.clientX;
            moved.current = false;
            setDrag(0);
          }}
          onPointerMove={event => {
            if (!event.isPrimary || drag === null) return;
            const dx = event.clientX - start.current;
            if (Math.abs(dx) > 5) moved.current = true;
            const width = event.currentTarget.clientWidth;
            setDrag(Math.max(-width, Math.min(width, dx)));
          }}
          onPointerUp={event => {
            if (!event.isPrimary || drag === null) return;
            if (Math.abs(drag) >= Math.min(60, event.currentTarget.clientWidth * .12)) {
              go(drag < 0 ? 1 : -1);
            }
            setDrag(null);
          }}
          onPointerCancel={() => setDrag(null)}
          onClickCapture={event => {
            if (moved.current && event.detail) event.preventDefault();
          }}
        >
          {slides.map(({ title, image, href, promotion, feature, focus, mobileFocus }, index) => {
            const isPortrait = image === "/terrain-hero.png";
            const distance = wrap(index - current);
            const position = distance > 2 ? distance - slides.length : distance;
            return (
              <div key={title} className={styles.slide} aria-hidden={index !== current}
                style={{
                  visibility: !position || (drag !== null && Math.abs(position) === 1) ? "visible" : "hidden",
                  transform: `translateX(calc(${position * 100}% + ${drag ?? 0}px))`,
                }}>
                {image ? (
                  <Image fill unoptimized src={image} draggable={false}
                    className={isPortrait ? "terrainHeroPortrait" : styles.ad}
                    style={isPortrait ? undefined : { "--focus": focus, "--focus-mobile": mobileFocus } as CSSProperties}
                    alt={isPortrait ? "Platinum-blonde TERRAIN beauty portrait" : title}
                    fetchPriority={index ? "auto" : "high"} />
                ) : <span className={styles.placeholder}>{title}</span>}
                {isPortrait && <>
                  <div className="terrainHeroWash" aria-hidden="true" />
                  <div className="terrainLight terrainLight--one" aria-hidden="true" />
                  <div className="terrainLight terrainLight--two" aria-hidden="true" />
                  <div className="heroStatement">
                    <span>WE CREATE</span>
                    <span>BEAUTY PEOPLE CAN</span>
                    <span>SEE, FEEL AND TRUST.</span>
                    <i aria-hidden="true" />
                  </div>
                </>}
                {feature && (
                  <div className={styles.feature}>
                    <span>{feature.eyebrow}</span>
                    <i aria-hidden="true" />
                    <h3>{feature.lines.map(line => <span key={line}>{line}</span>)}</h3>
                    {feature.icons && (
                      <ul className={styles.icons}>
                        {feature.icons.map(({ icon, label }) => (
                          <li key={icon}><FeatureIcon name={icon} /><span>{label.map(part => <span key={part}>{part}</span>)}</span></li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                {promotion && (
                  <div className={styles.promotion}>
                    <h2>{promotion.headline}</h2>
                    <p>{promotion.subtitle}</p>
                    <div className={styles.actions}>
                      <a href={promotion.learn} draggable={false} tabIndex={position ? -1 : 0}>Learn More</a>
                      <a href={promotion.shop} draggable={false} tabIndex={position ? -1 : 0}>Shop Now</a>
                    </div>
                  </div>
                )}
                {href && <a className={styles.link} href={href} aria-label={title} draggable={false} tabIndex={position ? -1 : 0} />}
              </div>
            );
          })}
        </div>
        <button className={styles.prev} aria-label="Previous slide" onClick={() => go(-1)} />
        <button className={styles.next} aria-label="Next slide" onClick={() => go(1)} />
      </section>
    </main>
  );
}
