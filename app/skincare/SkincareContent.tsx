"use client";

import { useRef } from "react";
import styles from "./skincare.module.css";

const products = [
  { code: "U27", name: "Tinted Sunscreen", image: "/skincare/u27.webp" },
  { code: "V34", name: "Serum Recovery", image: "/skincare/v34.webp" },
  { code: "A13", name: "Hydrating Cleanser", image: "/skincare/a13.webp" },
  { code: "A25", name: "Brightening Serum", image: "/skincare/a25.webp" },
  { code: "T02", name: "Soothing Cream", image: "/skincare/t02.webp" },
  { code: "L06", name: "Firming Serum", image: "/skincare/l06.webp" },
  { code: "C01", name: "Barrier Cream", image: "/skincare/c01.webp" },
] as const;

export default function SkincareContent() {
  const trackRef = useRef<HTMLDivElement>(null);

  const showNextProducts = () => {
    const track = trackRef.current;
    if (!track) return;

    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 3;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    track.scrollTo({
      left: atEnd ? 0 : track.scrollLeft + track.clientWidth * 0.7,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className={styles.content}>
      <section className={styles.hero}>
        <img
          className={styles.heroArt}
          src="/skincare/hero-v3.webp"
          alt="U27 tinted sunscreen and V34 serum with their boxes on a frosted display, in teal and coral light"
        />
        <div className={styles.copy}>
          <div className={styles.eyebrow}>SKINCARE</div>
          <h1>
            Balance
            <br />
            Shapes.
          </h1>
          <p>
            A skin ecosystem inspired by nature, restoring balance and resilience
            from within.
          </p>
          <a className={styles.cta} href="#collection">
            Explore Collection <span aria-hidden="true">→</span>
          </a>
        </div>
      </section>

      <section className={styles.values} aria-label="Brand concepts">
        <div className={styles.value}>
          <svg viewBox="0 0 42 44" aria-hidden="true">
            <path d="M5 34C7 10 24 4 35 4c-1 17-11 29-26 26M2 38 28 12M12 27l-1-10M20 19l9 1" />
          </svg>
          Clean Formula
        </div>
        <div className={styles.value}>
          <svg viewBox="0 0 42 44" aria-hidden="true">
            <path d="m20 3 10 6v12l-10 6-10-6V9z M10 21 1 27v10l9 5 10-5V27 M30 21l10 6v10l-10 5-10-5" />
          </svg>
          High-Performance Actives
        </div>
        <div className={styles.value}>
          <svg viewBox="0 0 42 44" aria-hidden="true">
            <path d="m2 12 18-9 18 9-18 9z M2 21l18 9 18-9 M2 30l18 9 18-9" />
          </svg>
          Skin Ecosystem Care
        </div>
        <div className={styles.value}>
          <svg viewBox="0 0 42 44" aria-hidden="true">
            <path d="M20 3C15 13 8 22 8 29a12 12 0 0 0 24 0C32 22 25 13 20 3z M12 29q0 7 7 8" />
          </svg>
          Daily Balance
        </div>
      </section>

      <section className={styles.collection} id="collection">
        <header>
          <div className={styles.eyebrow}>THE COLLECTION</div>
          <h2>
            Skincare
            <br />
            Series
          </h2>
        </header>
        <div className={styles.track} ref={trackRef}>
          {products.map((product) => (
            <article className={styles.product} key={product.code}>
              <img
                src={product.image}
                alt={`${product.code} packaging concept`}
              />
              <strong>{product.code}</strong>
              <span>{product.name}</span>
            </article>
          ))}
        </div>
        <button
          className={styles.next}
          type="button"
          aria-label="Next products"
          onClick={showNextProducts}
        >
          →
        </button>
      </section>
    </div>
  );
}
