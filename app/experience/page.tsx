import type { Metadata } from "next";
import ExperienceSection from "./ExperienceSection";

export const metadata: Metadata = {
  title: "TERRAIN — Experience",
  description:
    "TERRAIN advanced beauty technology for personalized skincare experiences.",
};

export default function ExperiencePage() {
  return <ExperienceSection />;
}
