import type { Metadata } from "next";
import BeautyDevicePage from "../components/BeautyDevicePage";

export const metadata: Metadata = {
  title: "TERRAIN — Beauty Device",
  description:
    "TERRAIN advanced beauty technology for personalized skincare experiences.",
};

export default function DevicePage() {
  return (
    <main className="site">
      <BeautyDevicePage />
    </main>
  );
}
