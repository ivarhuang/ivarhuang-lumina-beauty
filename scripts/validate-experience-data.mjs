import { access, readFile } from "node:fs/promises";
import { buildPresetLibrary, presetSignature, validatePreset } from "../app/components/presetGenerator.ts";

const dataUrl = new URL("../public/experience/data/", import.meta.url);
const avatarsUrl = new URL("../public/experience/avatars/", import.meta.url);
const [kols, presets, cities] = await Promise.all([
  readFile(new URL("kol.json", dataUrl), "utf8").then(JSON.parse),
  readFile(new URL("presets.json", dataUrl), "utf8").then(JSON.parse),
  readFile(new URL("cities.json", dataUrl), "utf8").then(JSON.parse),
]);

const fail = (message) => { throw new Error(message); };
const unique = (values) => new Set(values).size === values.length;

if (kols.length !== 60) fail(`Expected 60 KOL profiles, received ${kols.length}`);
if (!unique(kols.map((kol) => kol.id))) fail("KOL IDs are not unique");
if (!unique(presets.map((preset) => preset.id))) fail("Preset IDs are not unique");

for (const region of ["TW", "CN", "JP"]) {
  const regionKols = kols.filter((kol) => kol.region === region);
  if (regionKols.length !== 20) fail(`${region} must contain 20 KOL profiles`);
  if (regionKols.filter((kol) => kol.isPlaceholder).length !== 2) {
    fail(`${region} must contain exactly two explicit placeholders`);
  }
}

const cityKeys = new Set(cities.map((city) => `${city.region}:${city.name}`));
for (const kol of kols) {
  if (!kol.isDemo) fail(`${kol.id} is not marked Demo`);
  if (!cityKeys.has(`${kol.region}:${kol.city}`)) fail(`${kol.id} has an invalid city`);
  await access(new URL(`${kol.id}.webp`, avatarsUrl));
}

// Official presets (presets.json) must pass the same firmware rules.
for (const preset of presets) {
  if (preset.source !== "official") fail(`${preset.id} in presets.json must have source "official"`);
  const errors = validatePreset(preset);
  if (errors.length) fail(`${preset.id}: ${errors.join("; ")}`);
}

// Generated Demo presets: three per KOL, all valid, none duplicated.
const library = buildPresetLibrary(kols, presets);
const signatures = new Set();
let generated = 0;
for (const kol of kols) {
  const list = library.get(kol.id) ?? [];
  const official = list.some((preset) => preset.source === "official");
  if (official ? !list.length : list.length !== 3) fail(`${kol.id} has ${list.length} presets`);
  for (const preset of list) {
    const errors = validatePreset(preset);
    if (errors.length) fail(`${preset.id}: ${errors.join("; ")}`);
    if (preset.source === "auto-demo") {
      generated += 1;
      if (!preset.isDemo || preset.deviceTransferEnabled !== false) fail(`${preset.id} must be a display-only Demo`);
    }
    const signature = presetSignature(preset.steps);
    if (signatures.has(signature)) fail(`${preset.id} duplicates another routine`);
    signatures.add(signature);
  }
}

console.log(`Experience data valid: ${kols.length} Demo KOLs, ${presets.length} official presets, ${generated} generated Demo presets, avatars present, all firmware rules passed.`);
