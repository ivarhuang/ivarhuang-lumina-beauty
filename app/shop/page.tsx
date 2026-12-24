import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { shopProducts } from "../components/cartData";
import ShopShowcase from "./ShopShowcase";

export const metadata: Metadata = {
  title: "TERRAIN — Shop",
  description:
    "TERRAIN advanced beauty technology for personalized skincare experiences.",
};

export default function ShopPage() {
  // A cut-out that is not in public/shop yet leaves its place empty
  // instead of showing a broken image.
  const cutouts = shopProducts
    .map((product) => product.cutout)
    .filter((file) => existsSync(join(process.cwd(), "public", "shop", file)));

  return <ShopShowcase cutouts={cutouts} />;
}
