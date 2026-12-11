import Link from "next/link";
import styles from "./CategoryEntries.module.css";

/* Home: the three product lines, skincare first. */
const CATEGORIES = [
  { id: "skincare", label: "SKINCARE", title: "Skincare", href: "/skincare", image: "/skincare/hero.webp" },
  { id: "device", label: "BEAUTY DEVICE", title: "Beauty Device", href: "/device", image: "/shop-v4-device.webp" },
  { id: "wellness", label: "WELLNESS", title: "Wellness", href: "/wellness", image: null, note: "Coming soon" },
] as const;

export default function CategoryEntries() {
  return (
    <section id="categories" className={styles.section} aria-label="Product categories">
      <div className={styles.grid}>
        {CATEGORIES.map((item, index) => (
          <Link key={item.id} href={item.href} className={styles.card}>
            <span className={styles.media} aria-hidden="true">
              {item.image ? <img src={item.image} alt="" loading="lazy" /> : null}
            </span>
            <span className={styles.meta}>
              <span className={styles.eyebrow}>
                0{index + 1} / {item.label}
              </span>
              <span className={styles.title}>{item.title}</span>
              <span className={styles.more}>
                {"note" in item ? item.note : "Explore"} <b aria-hidden="true">→</b>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
