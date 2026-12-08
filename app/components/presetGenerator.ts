/*
 * Demo PRESET generator for the EXPERIENCE page.
 *
 * Every KOL gets three display-only routines built from care-need templates
 * with weighted random choices. The random seed is the KOL id, so a KOL's
 * routines never change between page loads, country switches or reselection.
 *
 * Rules follow the LUMINA A1 Studio app / firmware step schema
 * (public/studio/app.js):
 *   mode 1 EP · 2 EMS · 3 RF · 4 EP + EMS · 5 RF + EMS · 6 Light Therapy · 7 Heat · 8 NIR
 *   level 1–3 for modes 1–5, 0 for modes 6–8
 *   Heat and NIR never together; mode 7 = Heat on, mode 8 = NIR on
 *   NIR (mode 8 or NIR add-on) only with a constant (Solid) LED
 *   RF and EP never combined: only EP + EMS and RF + EMS are composite modes,
 *   and a routine never mixes RF-type and EP-type steps
 *   1–180 s per step, at most 270 s per routine
 *   RGB 0–255, brightness 0–100, LED pattern 0 Off · 1 Solid · 2 Breath · 3 Pulse
 *
 * Templates are picked by the seeded random only. Nothing about a KOL's
 * country, appearance or profile text is used to guess skin type or needs.
 *
 * Generated routines are Demo data: never sent to a device, never presented
 * as a real KOL recommendation. Official presets (source "official") always
 * take priority and are never replaced by generated ones.
 */

export type PresetStep = {
  mode: number;
  function: string;
  level: number;
  heat: boolean;
  nir: boolean;
  red: number;
  yellow: number;
  blue: number;
  brightness: number;
  display: number;
  displayLabel: string;
  duration: number;
};

export type Preset = {
  id: string;
  kolId: string;
  name: string;
  description: string;
  /** "auto-demo" = generated here; "official" = uploaded, verified preset. */
  source: "auto-demo" | "official";
  templateId?: string;
  sourceSchema: string;
  validationStatus: string;
  deviceTransferEnabled: boolean;
  isDemo: boolean;
  totalDuration: number;
  steps: PresetStep[];
};

export const MODE_NAMES: Record<number, string> = {
  1: "EP",
  2: "EMS",
  3: "RF",
  4: "EP + EMS",
  5: "RF + EMS",
  6: "Light Therapy",
  7: "Heat",
  8: "NIR",
};

export const DISPLAY_NAMES = ["Off", "Solid", "Breath", "Pulse"] as const;

export const LIMITS = {
  maxStepSeconds: 180,
  maxTotalSeconds: 270,
  minStepSeconds: 1,
  levels: [1, 2, 3],
  rgbMax: 255,
  brightnessMax: 100,
} as const;

const EP_TYPE = new Set([1, 4]);
const RF_TYPE = new Set([3, 5]);
const HAS_LEVEL = new Set([1, 2, 3, 4, 5]);

/* ---------- Seeded random ---------- */

function hashString(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Random = () => number;
type Weighted<T> = Array<[T, number]>;

const pickWeighted = <T,>(random: Random, options: Weighted<T>): T => {
  const total = options.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [value, weight] of options) {
    roll -= weight;
    if (roll < 0) return value;
  }
  return options[options.length - 1][0];
};
const between = (random: Random, min: number, max: number) =>
  Math.round(min + random() * (max - min));

/* ---------- Care-need templates ---------- */

type Range = [number, number];
type LightPalette = { name: string; red: Range; yellow: Range; blue: Range };

const PALETTES: Record<string, LightPalette> = {
  red: { name: "red", red: [190, 255], yellow: [0, 50], blue: [0, 20] },
  warm: { name: "red–yellow", red: [170, 255], yellow: [90, 180], blue: [0, 30] },
  amber: { name: "amber", red: [140, 210], yellow: [170, 255], blue: [0, 25] },
  yellow: { name: "yellow", red: [40, 110], yellow: [190, 255], blue: [0, 30] },
  blue: { name: "blue", red: [0, 40], yellow: [0, 40], blue: [180, 255] },
  cool: { name: "blue–yellow", red: [0, 50], yellow: [110, 190], blue: [150, 240] },
  rose: { name: "rose", red: [180, 255], yellow: [20, 80], blue: [70, 140] },
  white: { name: "soft white", red: [170, 230], yellow: [170, 230], blue: [150, 210] },
};

type Template = {
  id: string;
  /** Group used to keep a KOL's three routines different. */
  family: "lift" | "infuse" | "firm" | "calm" | "glow" | "recover" | "express" | "relax";
  names: string[];
  theme: string;
  modes: Weighted<number>;
  steps: Range;
  stepSeconds: Range;
  totalSeconds: Range;
  levels: Weighted<number>;
  addOn: Weighted<"none" | "heat" | "nir">;
  palettes: Weighted<keyof typeof PALETTES>;
  displays: Weighted<number>;
  brightness: Range;
};

export const TEMPLATES: Template[] = [
  { id: "morning-depuff", family: "lift", names: ["Morning Depuff", "Wake-Up Contour", "Fresh Start"], theme: "quick morning refresh", modes: [[2, 4], [4, 3], [6, 1]], steps: [2, 3], stepSeconds: [30, 75], totalSeconds: [100, 180], levels: [[1, 3], [2, 2]], addOn: [["none", 6], ["heat", 1]], palettes: [["cool", 3], ["yellow", 2], ["white", 1]], displays: [[2, 2], [1, 2], [3, 1]], brightness: [45, 75] },
  { id: "jawline-sculpt", family: "lift", names: ["Jawline Sculpt", "Contour Define", "Lower-Face Lift"], theme: "contour and lifting", modes: [[2, 4], [4, 3], [5, 2]], steps: [2, 4], stepSeconds: [40, 90], totalSeconds: [160, 260], levels: [[2, 3], [3, 2], [1, 1]], addOn: [["none", 4], ["heat", 2]], palettes: [["red", 2], ["warm", 2], ["rose", 1]], displays: [[3, 2], [2, 2], [1, 1]], brightness: [50, 85] },
  { id: "lift-tone", family: "lift", names: ["Lift & Tone", "Sculpted Lines", "Tone Up"], theme: "toning with muscle stimulation", modes: [[4, 4], [2, 3], [6, 1]], steps: [2, 3], stepSeconds: [45, 100], totalSeconds: [150, 250], levels: [[2, 3], [1, 2], [3, 1]], addOn: [["none", 5], ["heat", 1]], palettes: [["warm", 2], ["red", 2], ["amber", 1]], displays: [[2, 3], [3, 1]], brightness: [50, 80] },
  { id: "serum-infusion", family: "infuse", names: ["Serum Infusion", "Essence Boost", "Infuse & Seal"], theme: "serum infusion", modes: [[1, 5], [4, 2], [6, 2]], steps: [2, 3], stepSeconds: [40, 100], totalSeconds: [140, 240], levels: [[1, 3], [2, 3]], addOn: [["none", 4], ["heat", 2]], palettes: [["yellow", 2], ["amber", 2], ["white", 1]], displays: [[1, 2], [2, 2]], brightness: [40, 70] },
  { id: "hydration-glow", family: "infuse", names: ["Hydration Glow", "Dewy Layering", "Moisture Ritual"], theme: "hydration layering", modes: [[1, 4], [6, 3], [2, 1]], steps: [2, 3], stepSeconds: [40, 90], totalSeconds: [120, 230], levels: [[1, 4], [2, 2]], addOn: [["none", 5], ["heat", 1]], palettes: [["cool", 2], ["yellow", 2], ["white", 1]], displays: [[2, 3], [1, 2]], brightness: [35, 65] },
  { id: "pore-refine", family: "infuse", names: ["Pore Refine", "Clear Canvas", "Smooth Texture"], theme: "texture refining", modes: [[1, 4], [6, 3], [2, 1]], steps: [2, 3], stepSeconds: [30, 80], totalSeconds: [110, 210], levels: [[1, 2], [2, 3]], addOn: [["none", 6]], palettes: [["blue", 4], ["cool", 2]], displays: [[3, 2], [2, 2], [1, 1]], brightness: [45, 80] },
  { id: "deep-firming", family: "firm", names: ["Deep Firming", "Firm Foundations", "Bounce Back"], theme: "firming with RF", modes: [[5, 4], [3, 3], [8, 1]], steps: [2, 3], stepSeconds: [50, 120], totalSeconds: [180, 270], levels: [[2, 3], [3, 2], [1, 1]], addOn: [["none", 3], ["heat", 2], ["nir", 1]], palettes: [["red", 3], ["warm", 2]], displays: [[1, 3], [2, 1]], brightness: [55, 90] },
  { id: "fine-line-smoothing", family: "firm", names: ["Smooth Lines", "Line Soften", "Velvet Finish"], theme: "smoothing with warm RF", modes: [[3, 4], [5, 2], [6, 1]], steps: [2, 3], stepSeconds: [45, 110], totalSeconds: [150, 260], levels: [[1, 2], [2, 3]], addOn: [["heat", 3], ["none", 2]], palettes: [["red", 3], ["rose", 2]], displays: [[1, 2], [2, 2]], brightness: [50, 85] },
  { id: "neck-decollete", family: "firm", names: ["Neck & Décolleté", "Graceful Neckline", "Neck Revive"], theme: "neck-area care", modes: [[3, 3], [5, 3], [7, 1]], steps: [2, 3], stepSeconds: [40, 100], totalSeconds: [140, 240], levels: [[1, 3], [2, 2]], addOn: [["none", 3], ["heat", 2]], palettes: [["warm", 3], ["amber", 1]], displays: [[2, 2], [1, 2]], brightness: [45, 75] },
  { id: "calm-soothe", family: "calm", names: ["Calm & Soothe", "Quiet Skin", "Soft Reset"], theme: "low-intensity calming", modes: [[6, 5], [2, 1], [8, 2]], steps: [2, 3], stepSeconds: [40, 100], totalSeconds: [120, 220], levels: [[1, 5]], addOn: [["none", 6]], palettes: [["yellow", 3], ["amber", 2], ["white", 1]], displays: [[2, 3], [1, 2]], brightness: [25, 55] },
  { id: "sensitive-gentle", family: "calm", names: ["Gentle Touch", "Sensitive Care", "Light Comfort"], theme: "extra-gentle, low levels", modes: [[6, 4], [1, 2], [2, 1]], steps: [2, 2], stepSeconds: [40, 90], totalSeconds: [90, 180], levels: [[1, 6]], addOn: [["none", 6]], palettes: [["amber", 2], ["yellow", 2], ["white", 1]], displays: [[1, 3], [2, 2]], brightness: [20, 45] },
  { id: "barrier-comfort", family: "calm", names: ["Barrier Comfort", "Skin Shield", "Comfort Layer"], theme: "comfort care", modes: [[6, 4], [8, 2], [1, 1]], steps: [2, 3], stepSeconds: [45, 100], totalSeconds: [130, 230], levels: [[1, 4], [2, 1]], addOn: [["none", 5]], palettes: [["amber", 3], ["red", 1]], displays: [[1, 3], [2, 1]], brightness: [30, 60] },
  { id: "radiance-boost", family: "glow", names: ["Radiance Boost", "Glow Up", "Luminous Finish"], theme: "radiance light", modes: [[6, 4], [1, 2], [4, 1]], steps: [2, 3], stepSeconds: [40, 90], totalSeconds: [120, 230], levels: [[1, 3], [2, 2]], addOn: [["none", 4], ["heat", 1]], palettes: [["yellow", 3], ["amber", 2], ["white", 1]], displays: [[2, 2], [3, 2], [1, 1]], brightness: [50, 85] },
  { id: "even-tone", family: "glow", names: ["Even Tone", "Bright Balance", "Clear Tone"], theme: "even-tone light", modes: [[6, 5], [1, 2]], steps: [2, 3], stepSeconds: [45, 100], totalSeconds: [140, 240], levels: [[1, 3], [2, 1]], addOn: [["none", 5]], palettes: [["yellow", 3], ["amber", 1], ["white", 1]], displays: [[1, 2], [2, 2]], brightness: [45, 80] },
  { id: "clarity-blue", family: "glow", names: ["Clarity Blue", "Blue Balance", "Clear Light"], theme: "blue-light clarity", modes: [[6, 5], [1, 2], [2, 1]], steps: [2, 3], stepSeconds: [40, 90], totalSeconds: [120, 220], levels: [[1, 3], [2, 2]], addOn: [["none", 6]], palettes: [["blue", 4], ["cool", 2]], displays: [[1, 2], [3, 2], [2, 1]], brightness: [40, 75] },
  { id: "pre-makeup-prep", family: "glow", names: ["Pre-Makeup Prep", "Primer Ready", "Canvas Prep"], theme: "short pre-makeup prep", modes: [[2, 3], [1, 3], [6, 2]], steps: [2, 3], stepSeconds: [30, 60], totalSeconds: [90, 160], levels: [[1, 3], [2, 2]], addOn: [["none", 6]], palettes: [["white", 2], ["yellow", 2], ["cool", 1]], displays: [[2, 2], [1, 2]], brightness: [45, 75] },
  { id: "night-recovery", family: "recover", names: ["Night Recovery", "Overnight Reset", "Evening Repair"], theme: "evening wind-down", modes: [[8, 4], [6, 3], [3, 2]], steps: [2, 3], stepSeconds: [50, 120], totalSeconds: [170, 270], levels: [[1, 3], [2, 2]], addOn: [["none", 3], ["nir", 2]], palettes: [["red", 3], ["amber", 2]], displays: [[1, 4]], brightness: [35, 70] },
  { id: "post-travel-reset", family: "recover", names: ["Post-Travel Reset", "Jet-Lag Refresh", "Arrival Revive"], theme: "reset after a long day", modes: [[8, 2], [2, 3], [6, 2], [5, 1]], steps: [2, 3], stepSeconds: [45, 100], totalSeconds: [150, 250], levels: [[1, 3], [2, 2]], addOn: [["none", 4], ["nir", 1]], palettes: [["red", 2], ["warm", 2], ["amber", 1]], displays: [[1, 3], [2, 1]], brightness: [40, 75] },
  { id: "weekend-intensive", family: "recover", names: ["Weekend Intensive", "Sunday Ritual", "Full Routine"], theme: "longer weekend session", modes: [[5, 3], [4, 3], [6, 2], [8, 2], [2, 1]], steps: [3, 4], stepSeconds: [45, 90], totalSeconds: [220, 270], levels: [[2, 3], [1, 2], [3, 1]], addOn: [["none", 4], ["heat", 1], ["nir", 1]], palettes: [["warm", 2], ["red", 2], ["amber", 1]], displays: [[1, 2], [2, 2], [3, 1]], brightness: [50, 85] },
  { id: "express-two-minute", family: "express", names: ["Two-Minute Express", "Quick Refresh", "On-the-Go"], theme: "short express session", modes: [[4, 3], [5, 2], [2, 2], [6, 1]], steps: [1, 2], stepSeconds: [45, 70], totalSeconds: [60, 120], levels: [[2, 3], [1, 2]], addOn: [["none", 5], ["heat", 1]], palettes: [["warm", 2], ["cool", 2], ["white", 1]], displays: [[2, 2], [3, 2]], brightness: [50, 80] },
  { id: "midday-pick-me-up", family: "express", names: ["Midday Pick-Me-Up", "Afternoon Lift", "Desk Break"], theme: "brief midday break", modes: [[2, 4], [6, 2], [1, 1]], steps: [1, 2], stepSeconds: [40, 75], totalSeconds: [60, 140], levels: [[1, 3], [2, 2]], addOn: [["none", 6]], palettes: [["cool", 2], ["yellow", 2]], displays: [[3, 2], [2, 2]], brightness: [45, 75] },
  { id: "warm-relax", family: "relax", names: ["Warm Relax", "Cozy Warmth", "Comfort Heat"], theme: "warming relaxation", modes: [[7, 4], [2, 2], [6, 2]], steps: [2, 3], stepSeconds: [40, 100], totalSeconds: [130, 240], levels: [[1, 4], [2, 1]], addOn: [["heat", 3], ["none", 2]], palettes: [["warm", 3], ["amber", 2]], displays: [[2, 3], [1, 1]], brightness: [35, 65] },
  { id: "massage-circulation", family: "relax", names: ["Massage Flow", "Circulation Ritual", "Rhythm Massage"], theme: "rhythmic massage", modes: [[2, 4], [7, 2], [4, 1]], steps: [2, 3], stepSeconds: [40, 90], totalSeconds: [140, 240], levels: [[2, 3], [1, 2]], addOn: [["none", 3], ["heat", 2]], palettes: [["rose", 2], ["warm", 2]], displays: [[3, 3], [2, 1]], brightness: [40, 75] },
  { id: "eye-area-refresh", family: "relax", names: ["Eye Area Refresh", "Bright Eyes", "Under-Eye Calm"], theme: "gentle eye-area care", modes: [[2, 2], [6, 3], [8, 1]], steps: [2, 2], stepSeconds: [30, 70], totalSeconds: [80, 150], levels: [[1, 6]], addOn: [["none", 6]], palettes: [["yellow", 2], ["cool", 2], ["amber", 1]], displays: [[1, 2], [2, 2]], brightness: [25, 50] },
];

/* ---------- Step building ---------- */

function makeStep(random: Random, template: Template, mode: number, seconds: number, palette: LightPalette): PresetStep {
  const level = HAS_LEVEL.has(mode) ? pickWeighted(random, template.levels) : 0;

  let heat = mode === 7;
  let nir = mode === 8;
  if (mode <= 6) {
    const addOn = pickWeighted(random, template.addOn);
    heat = addOn === "heat";
    nir = addOn === "nir";
  }

  const usesNir = nir; // NIR mode or NIR add-on
  let display = pickWeighted(random, template.displays);
  if (usesNir) display = 1; // NIR supports constant light only
  if (mode === 6 && display === 0) display = 1;

  const step: PresetStep = {
    mode,
    function: "",
    level,
    heat,
    nir,
    red: between(random, ...palette.red),
    yellow: between(random, ...palette.yellow),
    blue: between(random, ...palette.blue),
    brightness: between(random, ...template.brightness),
    display,
    displayLabel: DISPLAY_NAMES[display],
    duration: seconds,
  };
  step.function = functionLabel(step);
  return step;
}

export function functionLabel(step: Pick<PresetStep, "mode" | "heat" | "nir">) {
  const base = MODE_NAMES[step.mode] ?? `Mode ${step.mode}`;
  if (step.mode <= 6 && step.heat) return `${base} · Heat`;
  if (step.mode <= 6 && step.nir) return `${base} · NIR`;
  return base;
}

/** Splits a total into `count` durations within the per-step limits. */
function splitDurations(random: Random, template: Template, count: number): number[] {
  const [minStep, maxStep] = template.stepSeconds;
  const total = THREE_CLAMP(
    between(random, ...template.totalSeconds),
    count * minStep,
    Math.min(LIMITS.maxTotalSeconds, count * Math.min(maxStep, LIMITS.maxStepSeconds)),
  );
  const weights = Array.from({ length: count }, () => 0.6 + random());
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  // Round to 5 s, like the app's duration presets, while keeping limits.
  const durations = weights.map((weight) =>
    THREE_CLAMP(Math.round((total * weight) / weightSum / 5) * 5, minStep, Math.min(maxStep, LIMITS.maxStepSeconds)),
  );
  let sum = durations.reduce((a, b) => a + b, 0);
  for (let i = 0; sum > LIMITS.maxTotalSeconds && i < 200; i += 1) {
    const index = i % count;
    if (durations[index] > Math.max(LIMITS.minStepSeconds, minStep)) {
      durations[index] -= 5;
      sum -= 5;
    }
  }
  return durations;
}

function THREE_CLAMP(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function pickModes(random: Random, template: Template, count: number): number[] {
  const modes: number[] = [];
  let family: "ep" | "rf" | null = null;
  for (let attempt = 0; modes.length < count && attempt < 60; attempt += 1) {
    const mode = pickWeighted(random, template.modes);
    // RF and EP are mutually exclusive: keep one type per routine.
    const type = EP_TYPE.has(mode) ? "ep" : RF_TYPE.has(mode) ? "rf" : null;
    if (type && family && type !== family) continue;
    // Avoid the same mode twice in a row so steps read as a sequence.
    if (modes.length && modes[modes.length - 1] === mode && template.modes.length > 1) continue;
    if (type) family = type;
    modes.push(mode);
  }
  return modes;
}

/* ---------- Description from the actual steps ---------- */

const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function describeStep(step: PresetStep, palette: string) {
  const name = MODE_NAMES[step.mode];
  const level = step.level ? ` Lv${step.level}` : "";
  const addOn = step.mode <= 6 && step.heat ? " with Heat" : step.mode <= 6 && step.nir ? " with NIR" : "";
  const light = step.display === 0
    ? "LED off"
    : `${palette} ${step.displayLabel.toLowerCase()} light at ${step.brightness}%`;
  return `${name}${level}${addOn} for ${step.duration}s (${light})`;
}

export function describePreset(steps: PresetStep[], theme: string, palette: string) {
  const total = steps.reduce((sum, step) => sum + step.duration, 0);
  const parts = steps.map((step) => describeStep(step, palette));
  let sequence: string;
  if (parts.length === 1) sequence = `One step: ${parts[0]}`;
  else if (parts.length === 2) sequence = `Starts with ${parts[0]}, then ${parts[1]}`;
  else sequence = `Starts with ${parts[0]}, then ${parts.slice(1, -1).join(", then ")}, and ends with ${parts[parts.length - 1]}`;
  return `Demo routine · theme: ${theme}. ${formatSeconds(total)} in total. ${sequence}.`;
}

/* ---------- Validation ---------- */

export function validatePreset(preset: Pick<Preset, "steps" | "totalDuration">): string[] {
  const errors: string[] = [];
  const total = preset.steps.reduce((sum, step) => sum + step.duration, 0);
  if (!preset.steps.length) errors.push("no steps");
  if (total !== preset.totalDuration) errors.push("total mismatch");
  if (total > LIMITS.maxTotalSeconds) errors.push(`total ${total}s > ${LIMITS.maxTotalSeconds}s`);
  const hasEp = preset.steps.some((step) => EP_TYPE.has(step.mode));
  const hasRf = preset.steps.some((step) => RF_TYPE.has(step.mode));
  if (hasEp && hasRf) errors.push("RF and EP in one routine");
  for (const step of preset.steps) {
    if (!MODE_NAMES[step.mode]) errors.push(`mode ${step.mode} unsupported`);
    if (!Number.isInteger(step.duration) || step.duration < 1 || step.duration > LIMITS.maxStepSeconds) errors.push(`step ${step.duration}s out of range`);
    if (step.heat && step.nir) errors.push("Heat and NIR together");
    if (step.mode === 7 && (!step.heat || step.nir)) errors.push("Heat mode flags");
    if (step.mode === 8 && (!step.nir || step.heat)) errors.push("NIR mode flags");
    if (step.nir && step.display !== 1) errors.push("NIR without constant light");
    if (HAS_LEVEL.has(step.mode) ? !LIMITS.levels.includes(step.level as 1 | 2 | 3) : step.level !== 0) errors.push(`level ${step.level} invalid for mode ${step.mode}`);
    for (const key of ["red", "yellow", "blue"] as const) {
      if (step[key] < 0 || step[key] > LIMITS.rgbMax) errors.push(`${key} out of range`);
    }
    if (step.brightness < 0 || step.brightness > LIMITS.brightnessMax) errors.push("brightness out of range");
    if (step.display < 0 || step.display > 3) errors.push("display out of range");
    if (step.mode === 6 && (step.display === 0 || step.brightness === 0)) errors.push("light therapy without light");
    if (step.function !== functionLabel(step)) errors.push("function label mismatch");
  }
  return errors;
}

export const presetSignature = (steps: PresetStep[]) =>
  steps
    .map((step) => [step.mode, step.level, +step.heat, +step.nir, step.red, step.yellow, step.blue, step.brightness, step.display, step.duration].join(","))
    .join("|");

/* ---------- Generation ---------- */

const PRESETS_PER_KOL = 3;

function generateOne(random: Random, template: Template, kolId: string, index: number): Preset | null {
  const count = between(random, ...template.steps);
  const modes = pickModes(random, template, count);
  if (!modes.length) return null;
  const durations = splitDurations(random, template, modes.length);
  const paletteKey = pickWeighted(random, template.palettes);
  const palette = PALETTES[paletteKey];
  const steps = modes.map((mode, stepIndex) => makeStep(random, template, mode, durations[stepIndex], palette));
  const name = template.names[Math.floor(random() * template.names.length)];
  const totalDuration = steps.reduce((sum, step) => sum + step.duration, 0);
  return {
    id: `${kolId}-P${index + 1}`,
    kolId,
    name,
    description: describePreset(steps, template.theme, palette.name),
    source: "auto-demo",
    templateId: template.id,
    sourceSchema: "LUMINA A1 Studio step fields and MODE enum",
    validationStatus: "DEMO_DISPLAY_ONLY_UNVERIFIED",
    deviceTransferEnabled: false,
    isDemo: true,
    totalDuration,
    steps,
  };
}

const primaryModes = (preset: Preset) => new Set(preset.steps.map((step) => step.mode));

function tooSimilar(a: Preset, b: Preset) {
  if (a.name === b.name) return true;
  const modesA = primaryModes(a);
  const modesB = primaryModes(b);
  const shared = [...modesA].filter((mode) => modesB.has(mode)).length;
  const union = new Set([...modesA, ...modesB]).size;
  return shared / union > 0.5;
}

/**
 * Generates the three Demo routines for one KOL. `usedSignatures` holds the
 * step signatures already given to other KOLs; it is updated in place so no
 * two KOLs share an identical routine.
 */
export function generateKolPresets(kolId: string, usedSignatures: Set<string>): Preset[] {
  const random = mulberry32(hashString(`lumina-preset-v1:${kolId}`));
  const presets: Preset[] = [];
  const usedFamilies = new Set<string>();

  for (let attempt = 0; presets.length < PRESETS_PER_KOL && attempt < 200; attempt += 1) {
    const candidates = TEMPLATES.filter((template) => !usedFamilies.has(template.family));
    const pool = candidates.length ? candidates : TEMPLATES;
    const template = pool[Math.floor(random() * pool.length)];
    const preset = generateOne(random, template, kolId, presets.length);
    if (!preset) continue;
    if (validatePreset(preset).length) continue;
    const signature = presetSignature(preset.steps);
    if (usedSignatures.has(signature)) continue;
    if (presets.some((other) => tooSimilar(other, preset))) continue;
    presets.push(preset);
    usedFamilies.add(template.family);
    usedSignatures.add(signature);
  }
  return presets;
}

/**
 * Presets for every KOL. Official presets win and are never overwritten; KOLs
 * without official presets get three generated Demo routines (unless the KOL
 * opted out with presetMode "official").
 */
export function buildPresetLibrary(
  kols: Array<{ id: string; presetMode?: "auto" | "official" }>,
  officialPresets: Preset[],
): Map<string, Preset[]> {
  const library = new Map<string, Preset[]>();
  const usedSignatures = new Set<string>();
  for (const preset of officialPresets) {
    usedSignatures.add(presetSignature(preset.steps));
    const list = library.get(preset.kolId) ?? [];
    list.push(preset);
    library.set(preset.kolId, list);
  }
  // Stable order so duplicate checks resolve the same way on every load.
  const sorted = [...kols].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const kol of sorted) {
    if (library.has(kol.id) || kol.presetMode === "official") continue;
    library.set(kol.id, generateKolPresets(kol.id, usedSignatures));
  }
  return library;
}
