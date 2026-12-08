import { access, readFile } from "node:fs/promises";

const dataUrl = new URL("../public/experience/data/", import.meta.url);
const avatarsUrl = new URL("../public/experience/avatars/", import.meta.url);
const [kols, presets, cities] = await Promise.all([
  readFile(new URL("kol.json", dataUrl), "utf8").then(JSON.parse),
  readFile(new URL("presets.json", dataUrl), "utf8").then(JSON.parse),
  readFile(new URL("cities.json", dataUrl), "utf8").then(JSON.parse),
]);

const fail = (message) => { throw new Error(message); };
const unique = (values) => new Set(values).size === values.length;
const allowedModes = new Set([1, 2, 3, 4, 5, 7, 8]);

if (kols.length !== 60) fail(`Expected 60 KOL profiles, received ${kols.length}`);
if (presets.length !== 180) fail(`Expected 180 presets, received ${presets.length}`);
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
  if (kol.presetIds.length !== 3) fail(`${kol.id} must reference three presets`);
  await access(new URL(`${kol.id}.webp`, avatarsUrl));
}

for (const preset of presets) {
  if (preset.deviceTransferEnabled !== false) fail(`${preset.id} must be display-only`);
  if (preset.validationStatus !== "DEMO_DISPLAY_ONLY_UNVERIFIED") fail(`${preset.id} is missing the unverified label`);
  if (!preset.steps.length) fail(`${preset.id} has no steps`);
  const total = preset.steps.reduce((sum, step) => sum + step.duration, 0);
  if (total !== preset.totalDuration || total > 270) fail(`${preset.id} has an invalid total duration`);
  for (const step of preset.steps) {
    if (!allowedModes.has(step.mode)) fail(`${preset.id} uses unsupported mode ${step.mode}`);
    if (step.duration < 1 || step.duration > 180) fail(`${preset.id} has an invalid step duration`);
    if (step.heat && step.nir) fail(`${preset.id} enables Heat and NIR together`);
    if (step.mode === 8 && step.display !== 1) fail(`${preset.id} must keep NIR solid`);
    if (step.level < 0 || step.level > 3) fail(`${preset.id} has an invalid intensity`);
    for (const key of ["red", "yellow", "blue", "brightness"]) {
      if (step[key] < 0 || step[key] > 100) fail(`${preset.id} has an invalid ${key} value`);
    }
  }
}

console.log("Experience data valid: 60 Demo KOLs, 180 display-only presets, 60 avatars, and all schema constraints passed.");
