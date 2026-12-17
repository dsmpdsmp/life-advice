/** Languages the site is translated into. The first one is the fallback. */
export const LOCALES = ["ru", "en", "kk", "uk"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ru";

/** Language-independent part of the starter content: what exists and in which order. */
export const structure = [
  {
    slug: "plumbing",
    guides: [
      { slug: "toilet-running", difficulty: 1, minutes: 20 },
      { slug: "sink-clog", difficulty: 1, minutes: 15 },
      { slug: "faucet-drip", difficulty: 2, minutes: 30 },
      { slug: "toilet-clog", difficulty: 1, minutes: 15 },
      { slug: "supply-hose", difficulty: 2, minutes: 20 },
      { slug: "shower-hose", difficulty: 1, minutes: 10 },
      { slug: "bath-drain", difficulty: 1, minutes: 20 },
      { slug: "drain-smell", difficulty: 1, minutes: 15 },
      { slug: "toilet-seat", difficulty: 1, minutes: 15 },
      { slug: "toilet-fill", difficulty: 2, minutes: 30 },
    ],
  },
  {
    slug: "electrics",
    guides: [
      { slug: "replace-socket", difficulty: 2, minutes: 30 },
      { slug: "breaker-trips", difficulty: 1, minutes: 15 },
      { slug: "replace-switch", difficulty: 2, minutes: 25 },
      { slug: "bulb-socket", difficulty: 1, minutes: 15 },
      { slug: "ceiling-lamp", difficulty: 2, minutes: 60 },
      { slug: "led-flicker", difficulty: 1, minutes: 15 },
      { slug: "loose-socket", difficulty: 2, minutes: 40 },
      { slug: "extension-cord", difficulty: 1, minutes: 10 },
    ],
  },
  {
    slug: "repair",
    guides: [
      { slug: "drywall-hole", difficulty: 2, minutes: 60 },
      { slug: "squeaky-door", difficulty: 1, minutes: 10 },
      { slug: "door-rubs", difficulty: 2, minutes: 30 },
      { slug: "shelf-concrete", difficulty: 2, minutes: 40 },
      { slug: "bath-sealant", difficulty: 2, minutes: 90 },
      { slug: "wallpaper-seam", difficulty: 1, minutes: 20 },
      { slug: "plaster-crack", difficulty: 2, minutes: 60 },
      { slug: "hang-picture", difficulty: 1, minutes: 20 },
      { slug: "loose-door-handle", difficulty: 1, minutes: 15 },
      { slug: "stiff-lock", difficulty: 1, minutes: 10 },
    ],
  },
  {
    slug: "windows",
    guides: [
      { slug: "window-draft", difficulty: 1, minutes: 15 },
      { slug: "window-seal", difficulty: 2, minutes: 60 },
      { slug: "window-handle", difficulty: 1, minutes: 10 },
      { slug: "sash-sag", difficulty: 2, minutes: 20 },
      { slug: "window-double-open", difficulty: 1, minutes: 10 },
      { slug: "mosquito-net", difficulty: 1, minutes: 20 },
      { slug: "window-condensation", difficulty: 1, minutes: 15 },
    ],
  },
  {
    slug: "appliances",
    guides: [
      { slug: "washer-filter", difficulty: 1, minutes: 20 },
      { slug: "kettle-scale", difficulty: 1, minutes: 30 },
      { slug: "fridge-smell", difficulty: 1, minutes: 45 },
      { slug: "hood-filter", difficulty: 1, minutes: 40 },
      { slug: "dishwasher-filter", difficulty: 1, minutes: 15 },
      { slug: "vacuum-suction", difficulty: 1, minutes: 20 },
      { slug: "fridge-defrost", difficulty: 1, minutes: 180 },
      { slug: "iron-descale", difficulty: 1, minutes: 30 },
      { slug: "fridge-door-seal", difficulty: 1, minutes: 20 },
    ],
  },
  {
    slug: "cleaning",
    guides: [
      { slug: "grout-mold", difficulty: 1, minutes: 40 },
      { slug: "limescale", difficulty: 1, minutes: 30 },
      { slug: "wax-stain", difficulty: 1, minutes: 15 },
      { slug: "clean-windows", difficulty: 1, minutes: 30 },
      { slug: "carpet-stain", difficulty: 1, minutes: 20 },
      { slug: "sofa-clean", difficulty: 1, minutes: 40 },
      { slug: "remove-sticker", difficulty: 1, minutes: 10 },
      { slug: "blinds-clean", difficulty: 1, minutes: 30 },
    ],
  },
  {
    slug: "laundry",
    guides: [
      { slug: "laundry-sorting", difficulty: 1, minutes: 10 },
      { slug: "grease-stain", difficulty: 1, minutes: 20 },
      { slug: "washer-smell", difficulty: 1, minutes: 90 },
      { slug: "shrunk-sweater", difficulty: 1, minutes: 60 },
      { slug: "iron-shirt", difficulty: 1, minutes: 10 },
      { slug: "wine-stain", difficulty: 1, minutes: 20 },
      { slug: "blood-stain", difficulty: 1, minutes: 20 },
      { slug: "sweat-stains", difficulty: 1, minutes: 60 },
      { slug: "down-jacket", difficulty: 1, minutes: 120 },
      { slug: "sew-button", difficulty: 1, minutes: 10 },
    ],
  },
  {
    slug: "furniture",
    guides: [
      { slug: "wobbly-chair", difficulty: 1, minutes: 30 },
      { slug: "cabinet-door", difficulty: 1, minutes: 15 },
      { slug: "sticky-drawer", difficulty: 1, minutes: 20 },
      { slug: "furniture-scratch", difficulty: 1, minutes: 15 },
      { slug: "stuck-zipper", difficulty: 1, minutes: 15 },
      { slug: "stripped-screw", difficulty: 1, minutes: 20 },
      { slug: "water-ring", difficulty: 1, minutes: 15 },
      { slug: "office-chair", difficulty: 2, minutes: 30 },
      { slug: "anchor-furniture", difficulty: 2, minutes: 30 },
    ],
  },
  {
    slug: "kitchen",
    guides: [
      { slug: "burnt-pan", difficulty: 1, minutes: 40 },
      { slug: "microwave-clean", difficulty: 1, minutes: 15 },
      { slug: "sharpen-knife", difficulty: 2, minutes: 20 },
      { slug: "oven-clean", difficulty: 1, minutes: 60 },
      { slug: "cast-iron", difficulty: 1, minutes: 90 },
      { slug: "cooktop-clean", difficulty: 1, minutes: 15 },
      { slug: "greasy-cabinets", difficulty: 1, minutes: 30 },
      { slug: "fruit-flies", difficulty: 1, minutes: 15 },
    ],
  },
  {
    slug: "heating",
    guides: [
      { slug: "radiator-bleed", difficulty: 1, minutes: 15 },
      { slug: "ac-filter", difficulty: 1, minutes: 30 },
      { slug: "dry-air", difficulty: 1, minutes: 10 },
      { slug: "vent-check", difficulty: 1, minutes: 15 },
      { slug: "heater-safety", difficulty: 1, minutes: 10 },
    ],
  },
  {
    slug: "safety",
    guides: [
      { slug: "gas-smell", difficulty: 1, minutes: 5 },
      { slug: "smoke-alarm", difficulty: 1, minutes: 20 },
      { slug: "pipe-burst", difficulty: 1, minutes: 10 },
      { slug: "fire-extinguisher", difficulty: 1, minutes: 5 },
    ],
  },
  {
    // Flat renovation, stage by stage. The site's planner (frontend/src/renovation.ts) knows their order.
    slug: "renovation",
    guides: [
      { slug: "reno-plan", difficulty: 1, minutes: 480 },
      { slug: "reno-demolition", difficulty: 2, minutes: 960 },
      { slug: "reno-electrics-rough", difficulty: 3, minutes: 1440 },
      { slug: "reno-plumbing-rough", difficulty: 3, minutes: 960 },
      { slug: "reno-windows", difficulty: 2, minutes: 480 },
      { slug: "reno-plaster", difficulty: 3, minutes: 1440 },
      { slug: "reno-screed", difficulty: 3, minutes: 960 },
      { slug: "reno-waterproofing", difficulty: 2, minutes: 480 },
      { slug: "reno-ceiling", difficulty: 2, minutes: 960 },
      { slug: "reno-tile", difficulty: 3, minutes: 1440 },
      { slug: "reno-putty", difficulty: 2, minutes: 1440 },
      { slug: "reno-walls-finish", difficulty: 2, minutes: 960 },
      { slug: "reno-floor", difficulty: 2, minutes: 960 },
      { slug: "reno-doors", difficulty: 2, minutes: 480 },
      { slug: "reno-electrics-finish", difficulty: 2, minutes: 480 },
      { slug: "reno-plumbing-finish", difficulty: 2, minutes: 480 },
      { slug: "reno-final", difficulty: 1, minutes: 480 },
    ],
  },
] as const;

export type CategorySlug = (typeof structure)[number]["slug"];
export type GuideSlug = (typeof structure)[number]["guides"][number]["slug"];
export type RenovationSlug = Extract<(typeof structure)[number], { slug: "renovation" }>["guides"][number]["slug"];

export type GuideText = {
  title: string;
  summary: string;
  warning?: string;
  tools: string[];
  steps: string[];
};

/** Everything that has to be written for one language. Missing a guide is a type error. */
export type LocaleContent = {
  categories: Record<CategorySlug, string>;
  guides: Record<GuideSlug, GuideText>;
};
