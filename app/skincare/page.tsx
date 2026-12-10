import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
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
      <SiteHeader active="products" productPage="skincare" />
      <SkincareContent />
    </main>
  );
}
