import type { Metadata } from "next";
import TerrainNav from "../components/TerrainNav";
import SkincareContent from "./SkincareContent";
import styles from "./skincare.module.css";

export const metadata: Metadata = {
  title: "TERRAIN — Skincare",
  description:
    "A skin ecosystem inspired by nature, restoring balance and resilience from within.",
};

export default function SkincarePage() {
  return (
    <main className={styles.page}>
      <TerrainNav
        active="products"
        productPage="skincare"
        logoVariant="black"
        placement="overlay"
      />
      <SkincareContent />
    </main>
  );
}
