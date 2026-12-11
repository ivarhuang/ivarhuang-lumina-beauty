import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import styles from "../skincare/skincare.module.css";

export const metadata: Metadata = {
  title: "TERRAIN — Wellness",
  description: "TERRAIN Wellness — coming soon.",
};

/** Placeholder until the wellness line launches. Reuses the /skincare layout. */
export default function WellnessPage() {
  return (
    <main className={styles.page}>
      <SiteHeader active="products" productPage="wellness" />
      <div className={styles.content}>
        <section className={styles.hero}>
          <div className={styles.copy}>
            <div className={styles.eyebrow}>WELLNESS</div>
            <h1>
              Coming
              <br />
              soon.
            </h1>
          </div>
        </section>
      </div>
    </main>
  );
}
