/*
 * Starter material prices, per unit, in each region's currency. Taken from the stores'
 * own product pages as search results showed them in December 2026 (the range is the
 * cheapest and the dearest offer seen). The seed adds each one once; after that admins
 * keep them current on the «Цены» page. Units are defined in frontend/src/prices.ts.
 *
 * A material without a price in a region is shown converted from another region at the
 * rates below, marked as converted.
 */

export const REGIONS = ["UA", "KZ", "RU"] as const;
export type Region = (typeof REGIONS)[number];

/** Units of the region's currency per US dollar, roughly as of December 2026. */
export const DEFAULT_RATES: Record<Region, number> = { UA: 42, KZ: 515, RU: 80 };

export const CHECKED_AT = new Date("2026-12-18T00:00:00Z");

type P = { min: number; max: number; source: string };
type Item = { key: string } & Partial<Record<Region, P>>;

const p = (min: number, max: number, source: string): P => ({ min, max, source });
const EPI = "Эпицентр";
const SATU = "Satu.kz";
const VI = "ВсеИнструменты";
const YM = "Яндекс Маркет";

export const PRICE_DEFAULTS: Item[] = [
  // Paint, per litre (enamel per kg)
  { key: "paint-acrylic", UA: p(89, 249, `${EPI}, Rozetka`), KZ: p(950, 1900, SATU), RU: p(757, 917, `${VI}, Ozon`) },
  { key: "paint-latex", UA: p(346, 346, EPI), KZ: p(730, 730, SATU), RU: p(1001, 1332, VI) },
  { key: "paint-ceiling", UA: p(234, 234, EPI) },
  { key: "paint-enamel", UA: p(127, 196, `${EPI}, Rozetka`), KZ: p(1600, 1600, SATU) },
  // Primer, per litre (concrete contact per kg)
  { key: "primer-deep", UA: p(30, 57, EPI), KZ: p(450, 450, SATU), RU: p(168, 168, VI) },
  { key: "primer-contact", UA: p(85, 101, `${EPI}, Rozetka, Prom`) },
  // Plaster and filler, per kg
  { key: "plaster-gypsum", UA: p(11.7, 17.9, `${EPI}, Prom`), KZ: p(90, 157, SATU), RU: p(14.2, 15.6, YM) },
  { key: "plaster-cement", UA: p(8.2, 13.7, EPI) },
  { key: "putty-start", RU: p(27.8, 27.8, YM) },
  { key: "putty-finish", UA: p(11.3, 24.1, EPI), RU: p(71.8, 71.8, YM) },
  { key: "putty-ready", KZ: p(511, 868, SATU) },
  { key: "putty-joint", UA: p(55.2, 55.2, EPI) },
  // Wallpaper, per m² of roll
  { key: "wallpaper-paper", UA: p(27, 27, EPI) },
  { key: "wallpaper-vinyl", UA: p(50.2, 133.3, EPI) },
  // Plasterboard, per 2.5 × 1.2 m sheet
  { key: "drywall-regular", UA: p(400, 415, EPI), KZ: p(3000, 3200, SATU) },
  { key: "drywall-moisture", UA: p(429, 437, EPI), KZ: p(2900, 2900, SATU) },
  // Screed, per kg
  { key: "screed-cement", UA: p(6.6, 7.9, EPI) },
  { key: "screed-self", UA: p(11.7, 18, EPI), KZ: p(92, 144, SATU) },
  // Floor coverings, per m² (skirting per metre)
  { key: "laminate", UA: p(544, 544, EPI), KZ: p(3900, 8400, SATU), RU: p(560, 1160, `${VI}, Яндекс Карты`) },
  { key: "linoleum", UA: p(134, 611, `${EPI}, Prom`) },
  { key: "parquet", UA: p(2219, 2219, EPI) },
  { key: "underlay", UA: p(118, 348, "Prom") },
  { key: "skirting", UA: p(37.6, 58.8, EPI) },
  // Tile, per m²
  { key: "tile-ceramic", UA: p(379, 529, EPI), RU: p(370, 750, YM) },
  { key: "tile-porcelain", UA: p(1100, 1100, EPI), KZ: p(2700, 2750, SATU), RU: p(1370, 2500, `${YM}, Яндекс Карты`) },
  // Tile adhesive and grout, per kg
  { key: "adhesive-c1", UA: p(12.6, 14.8, EPI), KZ: p(124, 140, SATU) },
  { key: "adhesive-c2", UA: p(25.2, 25.9, EPI) },
  { key: "adhesive-c2s1", UA: p(41.6, 42.4, EPI) },
  { key: "grout-cg2wa", UA: p(179, 204, `${EPI}, Rozetka`) },
  { key: "grout-epoxy", UA: p(960, 999, `${EPI}, Prom`) },
  // Waterproofing, per kg
  { key: "waterproofing-polymer", UA: p(220, 281, "Rozetka") },
  // Sealants: a 280 ml tube, a 750 ml can
  { key: "sealant-silicone", UA: p(150, 311, EPI) },
  { key: "foam-pro", UA: p(200, 335, EPI), RU: p(609, 1153, `${VI}, ${YM}`) },
  { key: "foam-glue", UA: p(276, 276, EPI) },
  // Wiring: cable per metre, a device each
  { key: "cable-2-5", UA: p(80, 97, `${EPI}, Rozetka`), KZ: p(600, 780, SATU), RU: p(127.6, 161.9, VI) },
  { key: "rcd", UA: p(239, 654, EPI) },
  // Fasteners, per pack of 100
  { key: "dowels", UA: p(66, 108, EPI) },
];

export const PRICE_KEYS = new Set(PRICE_DEFAULTS.map((i) => i.key));
export const isRegion = (v: unknown): v is Region =>
  typeof v === "string" && (REGIONS as readonly string[]).includes(v);
