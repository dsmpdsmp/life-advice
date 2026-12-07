/** Languages the site is translated into. The first one is the fallback. */
export const LOCALES = ["ru", "en", "kk"] as const;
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
    ],
  },
  {
    slug: "electrics",
    guides: [
      { slug: "replace-socket", difficulty: 2, minutes: 30 },
      { slug: "breaker-trips", difficulty: 1, minutes: 15 },
      { slug: "replace-switch", difficulty: 2, minutes: 25 },
      { slug: "bulb-socket", difficulty: 1, minutes: 15 },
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
    ],
  },
  {
    slug: "windows",
    guides: [
      { slug: "window-draft", difficulty: 1, minutes: 15 },
      { slug: "window-seal", difficulty: 2, minutes: 60 },
      { slug: "window-handle", difficulty: 1, minutes: 10 },
    ],
  },
  {
    slug: "appliances",
    guides: [
      { slug: "washer-filter", difficulty: 1, minutes: 20 },
      { slug: "kettle-scale", difficulty: 1, minutes: 30 },
      { slug: "fridge-smell", difficulty: 1, minutes: 45 },
      { slug: "hood-filter", difficulty: 1, minutes: 40 },
    ],
  },
  {
    slug: "cleaning",
    guides: [
      { slug: "grout-mold", difficulty: 1, minutes: 40 },
      { slug: "limescale", difficulty: 1, minutes: 30 },
      { slug: "wax-stain", difficulty: 1, minutes: 15 },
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
    ],
  },
  {
    slug: "furniture",
    guides: [
      { slug: "wobbly-chair", difficulty: 1, minutes: 30 },
      { slug: "cabinet-door", difficulty: 1, minutes: 15 },
      { slug: "sticky-drawer", difficulty: 1, minutes: 20 },
      { slug: "furniture-scratch", difficulty: 1, minutes: 15 },
    ],
  },
  {
    slug: "kitchen",
    guides: [
      { slug: "burnt-pan", difficulty: 1, minutes: 40 },
      { slug: "microwave-clean", difficulty: 1, minutes: 15 },
      { slug: "sharpen-knife", difficulty: 2, minutes: 20 },
    ],
  },
] as const;

export type CategorySlug = (typeof structure)[number]["slug"];
export type GuideSlug = (typeof structure)[number]["guides"][number]["slug"];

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
