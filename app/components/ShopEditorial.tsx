"use client";

import { useRef, useState, type PointerEvent } from "react";
import { useCart } from "./CartProvider";
import { formatPrice, shopProducts } from "./cartData";
import SiteHeader from "./SiteHeader";
import styles from "./ShopEditorial.module.css";

export default function ShopEditorial() {
  const [current, setCurrent] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState("");
  const pointerStart = useRef<number | null>(null);
  const { addItem, openCart } = useCart();

  const product = shopProducts[current];

  const showProduct = (index: number) => {
    setCurrent((index + shopProducts.length) % shopProducts.length);
    setQuantity(1);
    setStatus("");
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button")) return;
    pointerStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStart.current === null) return;
    const movement = event.clientX - pointerStart.current;
    if (Math.abs(movement) > 45) showProduct(current + (movement < 0 ? 1 : -1));
    pointerStart.current = null;
  };

  const addToBag = () => {
    addItem(product.id, quantity);
    setStatus("Added to your bag.");
    openCart();
  };

  return (
    <section id="shop" className={styles.page}>
      <SiteHeader active="shop" />

      <main className={styles.main}>
        <div className={styles.top}>
          <span className={styles.label}>Shop / The collection</span>
        </div>

        <div className={styles.layout}>
          <section className={styles.stage} aria-label="TERRAIN collection">
            <div
              className={styles.visual}
              onPointerDown={handlePointerDown}
              onPointerUp={handlePointerUp}
              onPointerCancel={() => {
                pointerStart.current = null;
              }}
            >
              <img
                src={product.hero ?? product.image}
                alt={product.subtitle}
                data-product={product.id}
                data-fill={product.hero ? "" : undefined}
              />
              <button
                className={`${styles.arrow} ${styles.prev}`}
                type="button"
                aria-label="Previous product"
                onClick={() => showProduct(current - 1)}
              >
                ‹
              </button>
              <button
                className={`${styles.arrow} ${styles.next}`}
                type="button"
                aria-label="Next product"
                onClick={() => showProduct(current + 1)}
              >
                ›
              </button>
              <span className={`${styles.label} ${styles.index}`}>
                0{current + 1} / 0{shopProducts.length}
              </span>
            </div>

            <div className={styles.tabs} role="tablist" aria-label="Products">
              {shopProducts.map((item, index) => (
                <button
                  key={item.id}
                  className={index === current ? styles.active : undefined}
                  type="button"
                  role="tab"
                  aria-selected={index === current}
                  onClick={() => showProduct(index)}
                >
                  {item.tab}
                </button>
              ))}
            </div>

            <div className={styles.editorial}>
              <span>THE TERRAIN COLLECTION</span>
              <span>Beauty in your own rhythm.</span>
            </div>
          </section>

          <section className={styles.detail} aria-live="polite">
            {/* every product's copy is stacked in the same cell, so the panel is
                always as tall as the longest one and the price / buttons never move */}
            <div className={styles.copyStack}>
              {shopProducts.map((item, index) => (
                <div
                  key={item.id}
                  className={styles.copy}
                  data-active={index === current || undefined}
                  aria-hidden={index === current ? undefined : true}
                >
                  <span className={styles.label}>{item.category}</span>
                  <h1>{item.title}</h1>
                  <p className={styles.subtitle}>{item.subtitle}</p>
                  <p className={styles.description}>{item.description}</p>
                </div>
              ))}
            </div>

            <div className={styles.price}>
              <span className={styles.label}>Price</span>
              <span>{formatPrice(product.price)}</span>
            </div>

            <div className={styles.buy}>
              <div className={styles.quantity}>
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                >
                  −
                </button>
                <span>{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((value) => Math.min(99, value + 1))}
                >
                  +
                </button>
              </div>
              <button className={styles.primary} type="button" onClick={addToBag}>
                ADD TO BAG　→
              </button>
            </div>

            <p className={styles.note}>A considered ritual, designed around you.</p>
            <div className={styles.status} role="status">
              {status}
            </div>
          </section>
        </div>
      </main>
    </section>
  );
}
