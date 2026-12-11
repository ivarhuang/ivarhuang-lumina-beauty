import type { Metadata } from "next";
import AboutSection from "./AboutSection";

export const metadata: Metadata = {
  title: "TERRAIN — About",
  description:
    "We believe beauty is not a fixed destination, but a personal experience shaped by science, technology and everyday care.",
};

export default function AboutPage() {
  return <AboutSection />;
}
