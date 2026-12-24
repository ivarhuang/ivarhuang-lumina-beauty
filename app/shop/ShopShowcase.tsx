"use client";

import { useState, type CSSProperties } from "react";
import { useCart } from "../components/CartProvider";
import { formatPrice, shopProducts } from "../components/cartData";
import SiteHeader from "../components/SiteHeader";
import styles from "./shop.module.css";

/**
 * SHOP: one full-screen stage. Background, product, copy and purchase controls
 * are separate layers; choosing a product only fades the last three.
 */
export default function ShopShowcase({ cutouts }: { cutouts: string[] }) {
  const [current, setCurrent] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const { addItem, openCart } = useCart();

  const product = shopProducts[current];

  const showProduct = (index: number) => {
    if (index === current) return;
    setCurrent(index);
    setQuantity(1);
  };

  const addToBag = () => {
    addItem(product.id, quantity);
    openCart();
  };

  return (
    <main id="shop" className={styles.page}>
      <img className={styles.background} src="/shop/background.webp" alt="" fetchPriority="high" />

      <SiteHeader active="shop" />

      <div className={styles.stage}>
        <div className={styles.product}>
          {shopProducts.map((item, index) =>
            cutouts.includes(item.cutout) ? (
              <img
                key={item.id}
                className={styles.fade}
                data-active={index === current || undefined}
                src={`/shop/${item.cutout}`}
                alt={item.name}
                style={{ "--shown": item.cutoutOpacity } as CSSProperties}
              />
            ) : null,
          )}
        </div>

        <div className={styles.selector} role="group" aria-label="Products">
          {shopProducts.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={index === current}
              onClick={() => showProduct(index)}
            >
              <span>{item.name}</span>
            </button>
          ))}
        </div>

        <div className={styles.copy}>
          {shopProducts.map((item, index) => (
            <div
              key={item.id}
              className={styles.fade}
              data-active={index === current || undefined}
            >
              <p className={styles.slogan}>{item.slogan}</p>
              <p className={styles.description}>{item.description}</p>
            </div>
          ))}
        </div>

        <div className={styles.purchase}>
          <div className={styles.summary}>
            {shopProducts.map((item, index) => (
              <div
                key={item.id}
                className={styles.fade}
                data-active={index === current || undefined}
              >
                <h1>{item.name}</h1>
                <p className={styles.price}>{formatPrice(item.price)}</p>
              </div>
            ))}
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
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((value) => Math.min(99, value + 1))}
              >
                +
              </button>
            </div>
            <button className={styles.add} type="button" onClick={addToBag}>
              ADD TO BAG
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
