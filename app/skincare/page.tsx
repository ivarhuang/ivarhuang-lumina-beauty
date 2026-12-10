import type { Metadata } from "next";
import TerrainNav from "../components/TerrainNav";

export const metadata: Metadata = {
  title: "Skincare | TERRAIN",
  description: "TERRAIN skincare — coming soon.",
};

/* ======================================================
   PRODUCT — SKINCARE
   Intentionally blank for now; the page will be designed
   later. Same HOME header as every other page.
====================================================== */

export default function SkincarePage() {
  return (
    <main className="site">
      <section id="skincare" className="skincarePage" aria-labelledby="skincare-title">
        <TerrainNav active="products" productPage="skincare" />
        <h1 id="skincare-title" className="skincarePageTitle">
          Skincare
        </h1>
      </section>
    </main>
  );
}
