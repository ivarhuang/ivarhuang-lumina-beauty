/* Creator, routine and pairing data shared by the EXPERIENCE views
   (ExperienceGallery = live page, ExperienceV2 = kept map view). */
import kolData from "@/public/experience/data/kol.json";
import presetData from "@/public/experience/data/presets.json";
import { countryLabel } from "./kolPlacement";
import type { Preset, PresetStep } from "./presetGenerator";

export type CountryCode = "TW" | "CN" | "JP";
export type RegionCode = "ALL" | CountryCode;
type ProductCode = "U27" | "V34" | "A13" | "A25" | "T02" | "L06" | "C01";

export type Kol = {
  id: string;
  region: CountryCode;
  regionLabel?: string;
  city?: string;
  latitude: number;
  longitude: number;
  name: string;
  profession: string;
  bio: string;
  skinCarePreference: string;
  avatar: string;
  isDemo: boolean;
  isPlaceholder: boolean;
  presetMode?: "auto" | "official";
};

type SkincareProduct = { code: ProductCode; name: string; image: string };

export const KOLS = kolData as unknown as Kol[];
export const OFFICIAL_PRESETS = (presetData as unknown as Preset[]).filter(
  (preset) => preset.source === "official",
);

// Existing SKINCARE collection resources; no generated product art is used.
const SKINCARE_PRODUCTS: readonly SkincareProduct[] = [
  { code: "U27", name: "Tinted Sunscreen", image: "/skincare/u27.webp" },
  { code: "V34", name: "Serum Recovery", image: "/skincare/v34.webp" },
  { code: "A13", name: "Hydrating Cleanser", image: "/skincare/a13.webp" },
  { code: "A25", name: "Brightening Serum", image: "/skincare/a25.webp" },
  { code: "T02", name: "Soothing Cream", image: "/skincare/t02.webp" },
  { code: "L06", name: "Firming Serum", image: "/skincare/l06.webp" },
  { code: "C01", name: "Barrier Cream", image: "/skincare/c01.webp" },
] as const;

/** Replace entries when a KOL/routine pairing is confirmed. Each preset is independent. */
const DEMO_PRODUCT_PAIR_OVERRIDES: Partial<Record<string, readonly [ProductCode, ProductCode]>> = {
  "TW_01-P1": ["A25", "U27"],
  "TW_01-P2": ["V34", "C01"],
  "TW_01-P3": ["A13", "T02"],
};

export const REGION_ORDER: RegionCode[] = ["ALL", "TW", "CN", "JP"];
export const padTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
export const kolPlace = (kol: Kol) => kol.city ?? countryLabel(kol.region);

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

export const productPairFor = (kol: Kol, preset?: Preset) => {
  const override = preset ? DEMO_PRODUCT_PAIR_OVERRIDES[preset.id] : undefined;
  const codes = SKINCARE_PRODUCTS.map((product) => product.code);
  const seed = hashString(`${kol.id}:${preset?.id ?? "default"}`);
  const firstCode = override?.[0] ?? codes[seed % codes.length];
  const candidate = codes[(seed + 3) % codes.length];
  const secondCode = override?.[1] ?? (candidate === firstCode ? codes[(seed + 4) % codes.length] : candidate);
  return [firstCode, secondCode].map((code) => SKINCARE_PRODUCTS.find((product) => product.code === code)!);
};

/* ---------- routine steps ---------- */
export type IconTone = "warm" | "light" | "soft";
export const stepTone = (step: PresetStep): IconTone =>
  step.mode === 7 || step.heat || step.mode === 8 || step.nir ? "warm" : step.mode === 6 ? "light" : "soft";

/** demo playback runs faster than real time so the whole routine can be watched */
export const PREVIEW_SPEED = 8;
