import type { Metadata } from "next";
import ShopSection from "./ShopSection";

export const metadata: Metadata = {
  title: "TERRAIN — Shop",
  description:
    "TERRAIN advanced beauty technology for personalized skincare experiences.",
};

export default function ShopPage() {
  return <ShopSection />;
}
