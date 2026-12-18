import { useSyncExternalStore } from "react";
import { api } from "./api";
import { useLoad } from "./hooks";
import { INTL_LOCALES, useI18n, type Lang } from "./i18n";
import type { MaterialSlug } from "./materials";

/*
 * Material prices by region. The server keeps one price range per material and region
 * (starter prices from store sites, then edited by admins on the «Цены» page). When a region
 * has no price for a material, it's converted from another region at the admins' rates and
 * marked as such.
 */

export const REGIONS = ["UA", "KZ", "RU"] as const;
export type Region = (typeof REGIONS)[number];
export const CURRENCY: Record<Region, { code: string; sign: string }> = {
  UA: { code: "UAH", sign: "₴" },
  KZ: { code: "KZT", sign: "₸" },
  RU: { code: "RUB", sign: "₽" },
};

/** What one price is for: a litre, a kilogram, a 280 ml tube, ... */
export type Unit = "l" | "kg" | "m2" | "m2roll" | "sheet" | "m" | "pcs" | "tube" | "can" | "pack";

/** A priced item: which kind of which material in the reference it is (by index in `kinds`). */
export type PriceItem = { key: string; material: MaterialSlug; kind: number; unit: Unit };

const item = (key: string, material: MaterialSlug, kind: number, unit: Unit): PriceItem => ({
  key,
  material,
  kind,
  unit,
});

export const PRICE_ITEMS: PriceItem[] = [
  item("paint-acrylic", "paint", 0, "l"),
  item("paint-latex", "paint", 1, "l"),
  item("paint-ceiling", "paint", 3, "l"),
  item("paint-enamel", "paint", 4, "kg"),
  item("primer-deep", "primer", 0, "l"),
  item("primer-contact", "primer", 1, "kg"),
  item("plaster-gypsum", "plaster", 0, "kg"),
  item("plaster-cement", "plaster", 1, "kg"),
  item("putty-start", "putty", 0, "kg"),
  item("putty-finish", "putty", 1, "kg"),
  item("putty-ready", "putty", 3, "kg"),
  item("putty-joint", "putty", 5, "kg"),
  item("wallpaper-paper", "wallpaper", 0, "m2roll"),
  item("wallpaper-vinyl", "wallpaper", 2, "m2roll"),
  item("drywall-regular", "drywall", 0, "sheet"),
  item("drywall-moisture", "drywall", 1, "sheet"),
  item("screed-cement", "screed", 0, "kg"),
  item("screed-self", "screed", 2, "kg"),
  item("laminate", "flooring", 0, "m2"),
  item("linoleum", "flooring", 2, "m2"),
  item("parquet", "flooring", 3, "m2"),
  item("underlay", "flooring", 4, "m2"),
  item("skirting", "flooring", 5, "m"),
  item("tile-ceramic", "tile", 0, "m2"),
  item("tile-porcelain", "tile", 1, "m2"),
  item("adhesive-c1", "tile-adhesive", 0, "kg"),
  item("adhesive-c2", "tile-adhesive", 1, "kg"),
  item("adhesive-c2s1", "tile-adhesive", 2, "kg"),
  item("grout-cg2wa", "grout", 1, "kg"),
  item("grout-epoxy", "grout", 2, "kg"),
  item("waterproofing-polymer", "waterproofing", 0, "kg"),
  item("sealant-silicone", "sealant", 0, "tube"),
  item("foam-pro", "sealant", 4, "can"),
  item("foam-glue", "sealant", 5, "can"),
  item("cable-2-5", "cable", 1, "m"),
  item("rcd", "cable", 3, "pcs"),
  item("dowels", "fasteners", 0, "pack"),
];

export type PriceRow = { key: string; region: Region; min: number; max: number; source: string; checkedAt: string };
export type PriceData = { regions: { code: Region; perUsd: number; updatedAt: string }[]; items: PriceRow[] };

/** A price as shown: the region's own, or converted from `from` at the exchange rates. */
export type Price = { min: number; max: number; source: string; checkedAt: string; from: Region | null };

/** Where to take a missing price from, in this order: the regions with the most prices first. */
const FALLBACK: Region[] = ["UA", "RU", "KZ"];

export function priceFor(data: PriceData | null, key: string, region: Region): Price | null {
  if (!data) return null;
  const own = data.items.find((i) => i.key === key && i.region === region);
  if (own) return { min: own.min, max: own.max, source: own.source, checkedAt: own.checkedAt, from: null };
  const rate = (r: Region) => data.regions.find((x) => x.code === r)?.perUsd ?? 0;
  for (const r of FALLBACK) {
    if (r === region) continue;
    const other = data.items.find((i) => i.key === key && i.region === r);
    if (!other || !rate(r) || !rate(region)) continue;
    const k = rate(region) / rate(r);
    return { min: other.min * k, max: other.max * k, source: other.source, checkedAt: other.checkedAt, from: r };
  }
  return null;
}

/** Prices from the server; kept for offline reading like guides. */
export function usePrices() {
  return useLoad(() => api.prices(), []).data;
}

// ---- The reader's region, kept in the browser and shared by every page ----

const KEY = "life-advice:region";
const DEFAULT_BY_LANG: Record<Lang, Region> = { uk: "UA", kk: "KZ", ru: "RU", en: "UA" };
const listeners = new Set<() => void>();

function readRegion(): Region | null {
  try {
    const v = localStorage.getItem(KEY);
    return (REGIONS as readonly string[]).includes(v ?? "") ? (v as Region) : null;
  } catch {
    return null;
  }
}

export function setRegion(r: Region) {
  try {
    localStorage.setItem(KEY, r);
  } catch {
    // storage blocked: the choice lasts until the page is reloaded
  }
  memory = r;
  listeners.forEach((l) => l());
}

let memory: Region | null = null;

export function useRegion(): Region {
  const { lang } = useI18n();
  const saved = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => memory ?? readRegion(),
  );
  return saved ?? DEFAULT_BY_LANG[lang];
}

/** "1 250", "12,5": fewer digits for bigger sums. */
export function formatMoney(n: number, lang: Lang) {
  const digits = n >= 100 ? 0 : 1;
  const rounded = n >= 10_000 ? Math.round(n / 10) * 10 : n;
  return new Intl.NumberFormat(INTL_LOCALES[lang], { maximumFractionDigits: digits }).format(rounded);
}

/** "89–249 ₴" or "346 ₴" when the range is one price. */
export function formatRange(min: number, max: number, region: Region, lang: Lang) {
  const a = formatMoney(min, lang);
  const b = formatMoney(max, lang);
  return `${a === b ? a : `${a}–${b}`} ${CURRENCY[region].sign}`;
}

/** "дек. 2026" */
export function formatMonth(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(INTL_LOCALES[lang], { month: "short", year: "numeric" }).format(new Date(iso));
}
