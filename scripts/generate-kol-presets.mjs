import { mkdir, writeFile } from "node:fs/promises";

const SEED = 0x4c554d32;
const OUTPUT_DIR = new URL("../public/experience/data/", import.meta.url);

function mulberry32(seed) {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(SEED);
const pick = (values) => values[Math.floor(random() * values.length)];

const regions = [
  {
    code: "TW",
    label: "TAIWAN",
    camera: { latitude: 23.8, longitude: 121.0 },
    cities: [
      ["Taipei", 25.033, 121.5654], ["New Taipei", 25.012, 121.4657],
      ["Taoyuan", 24.9937, 121.301], ["Hsinchu", 24.8138, 120.9675],
      ["Miaoli", 24.5602, 120.8214], ["Taichung", 24.1477, 120.6736],
      ["Changhua", 24.0756, 120.544], ["Nantou", 23.9609, 120.9719],
      ["Yunlin", 23.7092, 120.4313], ["Chiayi", 23.4801, 120.4491],
      ["Tainan", 22.9999, 120.2269], ["Kaohsiung", 22.6273, 120.3014],
      ["Pingtung", 22.5519, 120.5488], ["Yilan", 24.7021, 121.7378],
      ["Hualien", 23.9911, 121.6112], ["Taitung", 22.7554, 121.1500],
      ["Keelung", 25.1276, 121.7392], ["Penghu", 23.5712, 119.5793],
      ["Kinmen", 24.4321, 118.3171], ["Lienchiang", 26.1605, 119.9517],
    ],
    names: [
      "Claire Lin", "Mina Chen", "Iris Wu", "Lena Tsai", "Eva Hsu",
      "Nora Chang", "Avery Kuo", "Faye Huang", "Zoey Liu", "Yuna Ho",
      "Chloe Yeh", "Rina Chou", "Mabel Kao", "Sora Fang", "Jade Lo",
      "Elise Pan", "Vera Hsieh", "June Cheng", "Demo Creator 19", "Demo Creator 20",
    ],
  },
  {
    code: "CN",
    label: "CHINA",
    camera: { latitude: 31.2, longitude: 112.0 },
    cities: [
      ["Shanghai", 31.2304, 121.4737], ["Beijing", 39.9042, 116.4074],
      ["Guangzhou", 23.1291, 113.2644], ["Shenzhen", 22.5431, 114.0579],
      ["Hangzhou", 30.2741, 120.1551], ["Chengdu", 30.5728, 104.0668],
      ["Chongqing", 29.4316, 106.9123], ["Nanjing", 32.0603, 118.7969],
      ["Suzhou", 31.2989, 120.5853], ["Wuhan", 30.5928, 114.3055],
      ["Xi'an", 34.3416, 108.9398], ["Tianjin", 39.0842, 117.2009],
      ["Qingdao", 36.0671, 120.3826], ["Xiamen", 24.4798, 118.0894],
      ["Changsha", 28.2282, 112.9388], ["Kunming", 25.0389, 102.7183],
      ["Zhengzhou", 34.7466, 113.6254], ["Shenyang", 41.8057, 123.4315],
      ["Dalian", 38.9140, 121.6147], ["Harbin", 45.8038, 126.5349],
    ],
    names: [
      "Aria Zhou", "Lina Xu", "Mia Tang", "Celia Gu", "Nina Qiao",
      "Sienna Lu", "Tessa Bai", "Aimee Han", "Renee Song", "Vivi Jiang",
      "Cora Shen", "Luna Luo", "Kira Yu", "Stella He", "Ava Qin",
      "Fiona Xie", "Lily Deng", "Noah Wei", "Demo Creator 19", "Demo Creator 20",
    ],
  },
  {
    code: "JP",
    label: "JAPAN",
    camera: { latitude: 36.2, longitude: 138.3 },
    cities: [
      ["Tokyo", 35.6762, 139.6503], ["Yokohama", 35.4437, 139.6380],
      ["Osaka", 34.6937, 135.5023], ["Kyoto", 35.0116, 135.7681],
      ["Kobe", 34.6901, 135.1955], ["Nagoya", 35.1815, 136.9066],
      ["Sapporo", 43.0618, 141.3545], ["Fukuoka", 33.5904, 130.4017],
      ["Sendai", 38.2682, 140.8694], ["Hiroshima", 34.3853, 132.4553],
      ["Naha", 26.2124, 127.6809], ["Kanazawa", 36.5613, 136.6562],
      ["Niigata", 37.9161, 139.0364], ["Nagasaki", 32.7503, 129.8779],
      ["Kumamoto", 32.8031, 130.7079], ["Kagoshima", 31.5966, 130.5571],
      ["Matsuyama", 33.8392, 132.7657], ["Takamatsu", 34.3428, 134.0466],
      ["Nagano", 36.6485, 138.1950], ["Shizuoka", 34.9756, 138.3828],
    ],
    names: [
      "Aya Sato", "Mio Suzuki", "Rin Takahashi", "Yui Tanaka", "Hana Watanabe",
      "Mei Ito", "Nao Yamamoto", "Saki Nakamura", "Aoi Kobayashi", "Ema Kato",
      "Riko Yoshida", "Mina Yamada", "Yuna Sasaki", "Rei Yamaguchi", "Sara Matsumoto",
      "Mika Inoue", "Noa Kimura", "Hina Hayashi", "Demo Creator 19", "Demo Creator 20",
    ],
  },
];

const professions = [
  "Beauty Editor", "Skin Care Creator", "Wellness Stylist", "Makeup Artist",
  "Lifestyle Creator", "Beauty Photographer", "Spa Consultant", "Fitness Creator",
];
const preferences = [
  "hydration and a calm morning finish",
  "a lifted look with a gentle evening rhythm",
  "balanced texture and low-intensity care",
  "radiance-focused care with short sessions",
  "a warm, relaxing routine after travel",
  "simple maintenance for a busy schedule",
];
const modeLabels = {
  1: "EP", 2: "EMS", 3: "RF", 4: "EP + EMS", 5: "RF + EMS", 7: "Heat", 8: "NIR",
};
const displayLabels = { 1: "Solid", 2: "Breath", 3: "Pulse" };

function makeStep(mode, duration, level, led, assist = "none") {
  const isHeat = mode === 7 || assist === "heat";
  const isNir = mode === 8 || assist === "nir";
  const display = mode === 8 ? 1 : led.display;
  return {
    mode,
    function: modeLabels[mode],
    level: mode >= 7 ? 0 : level,
    heat: isHeat,
    nir: isNir,
    red: led.red,
    yellow: led.yellow,
    blue: led.blue,
    brightness: led.brightness,
    display,
    displayLabel: displayLabels[display],
    duration,
  };
}

function makePresets(kolId, preferenceIndex) {
  const palettes = [
    { red: 72, yellow: 48, blue: 18, brightness: 68, display: 2 },
    { red: 64, yellow: 30, blue: 12, brightness: 60, display: 1 },
    { red: 78, yellow: 52, blue: 24, brightness: 72, display: 3 },
  ];
  const level = 1 + (preferenceIndex % 3);
  const templates = [
    ["Morning Ritual", [makeStep(1, 60, level, palettes[0]), makeStep(2, 60, level, palettes[0])]],
    ["Evening Ritual", [makeStep(3, 75, level, palettes[1], "heat"), makeStep(8, 60, 0, palettes[1])]],
    ["Signature Ritual", [makeStep(preferenceIndex % 2 ? 4 : 5, 90, level, palettes[2]), makeStep(7, 45, 0, palettes[2])]],
  ];
  return templates.map(([name, steps], index) => ({
    id: `${kolId}-P${index + 1}`,
    kolId,
    name,
    sourceSchema: "STUDIO_Local/app.js step fields and MODE enum",
    validationStatus: "DEMO_DISPLAY_ONLY_UNVERIFIED",
    deviceTransferEnabled: false,
    totalDuration: steps.reduce((sum, step) => sum + step.duration, 0),
    steps,
  }));
}

const kols = [];
const presets = [];
const cities = [];

for (const region of regions) {
  cities.push(...region.cities.map(([name, latitude, longitude]) => ({
    region: region.code, name, latitude, longitude,
  })));
  region.cities.forEach(([city, latitude, longitude], index) => {
    const id = `${region.code}_${String(index + 1).padStart(2, "0")}`;
    const preferenceIndex = Math.floor(random() * preferences.length);
    const personPresets = makePresets(id, preferenceIndex);
    const isPlaceholder = index >= 18;
    const name = region.names[index];
    kols.push({
      id,
      region: region.code,
      regionLabel: region.label,
      city,
      latitude,
      longitude,
      name,
      profession: isPlaceholder ? "Demo Placeholder" : pick(professions),
      bio: isPlaceholder
        ? "Reserved demo profile. No real person or partnership is represented."
        : `${name} is a fictional demo creator profile used to preview LUMINA experience layouts.`,
      skinCarePreference: preferences[preferenceIndex],
      avatar: `/experience/avatars/${id}.webp`,
      presetIds: personPresets.map((preset) => preset.id),
      isDemo: true,
      isPlaceholder,
    });
    presets.push(...personPresets);
  });
}

const regionData = regions.map(({ code, label, camera }) => ({ code, label, count: 20, camera }));

await mkdir(OUTPUT_DIR, { recursive: true });
await Promise.all([
  writeFile(new URL("kol.json", OUTPUT_DIR), `${JSON.stringify(kols, null, 2)}\n`),
  writeFile(new URL("presets.json", OUTPUT_DIR), `${JSON.stringify(presets, null, 2)}\n`),
  writeFile(new URL("cities.json", OUTPUT_DIR), `${JSON.stringify(cities, null, 2)}\n`),
  writeFile(new URL("regions.json", OUTPUT_DIR), `${JSON.stringify(regionData, null, 2)}\n`),
]);

console.log(`Generated ${kols.length} demo KOL profiles and ${presets.length} display-only presets with seed ${SEED}.`);
