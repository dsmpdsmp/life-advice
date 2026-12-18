import { useEffect, useState } from "react";
import { useI18n, type Lang } from "../i18n";
import type { MaterialSlug, MaterialTexts } from "./types";

export type { MaterialSlug, MaterialText, MaterialKind } from "./types";

export type MaterialGroup = "walls" | "floor" | "tile" | "install";
export const MATERIAL_GROUPS: MaterialGroup[] = ["walls", "floor", "tile", "install"];

/**
 * The materials reference: its order, groups, and the guides (by slug) where each material
 * is bought or used. Those guides link here and the material page links back to them.
 */
export const MATERIALS: { slug: MaterialSlug; group: MaterialGroup; guides: string[] }[] = [
  { slug: "paint", group: "walls", guides: ["reno-walls-finish", "reno-ceiling"] },
  { slug: "primer", group: "walls", guides: ["reno-plaster", "reno-screed", "reno-putty", "reno-walls-finish", "reno-tile"] },
  { slug: "plaster", group: "walls", guides: ["reno-plaster", "plaster-crack"] },
  { slug: "putty", group: "walls", guides: ["reno-putty", "reno-ceiling", "drywall-hole", "plaster-crack"] },
  { slug: "wallpaper", group: "walls", guides: ["reno-walls-finish", "wallpaper-seam"] },
  { slug: "drywall", group: "walls", guides: ["reno-ceiling", "drywall-hole"] },
  { slug: "screed", group: "floor", guides: ["reno-screed"] },
  { slug: "flooring", group: "floor", guides: ["reno-floor"] },
  { slug: "tile", group: "tile", guides: ["reno-tile"] },
  { slug: "tile-adhesive", group: "tile", guides: ["reno-tile"] },
  { slug: "grout", group: "tile", guides: ["reno-tile", "grout-mold"] },
  { slug: "waterproofing", group: "tile", guides: ["reno-waterproofing"] },
  {
    slug: "sealant",
    group: "tile",
    guides: ["reno-windows", "reno-doors", "reno-plumbing-finish", "bath-sealant", "grout-mold", "window-draft"],
  },
  { slug: "cable", group: "install", guides: ["reno-electrics-rough", "reno-electrics-finish", "breaker-trips", "extension-cord"] },
  { slug: "fasteners", group: "install", guides: ["reno-final", "shelf-concrete", "hang-picture", "anchor-furniture"] },
];

export const isMaterial = (slug: string | undefined): slug is MaterialSlug => MATERIALS.some((m) => m.slug === slug);

/** Materials worth reading before a guide, in reference order. */
export const materialsForGuide = (guideSlug: string) =>
  MATERIALS.filter((m) => m.guides.includes(guideSlug)).map((m) => m.slug);

// Each language is its own file, loaded when needed (and kept by the offline worker)
const loaders: Record<Lang, () => Promise<MaterialTexts>> = {
  ru: () => import("./ru").then((m) => m.ru),
  en: () => import("./en").then((m) => m.en),
  kk: () => import("./kk").then((m) => m.kk),
  uk: () => import("./uk").then((m) => m.uk),
};
const loaded = new Map<Lang, MaterialTexts>();

/** The reference in the site's language; null while it loads (a moment, once per language). */
export function useMaterials(): MaterialTexts | null {
  const { lang } = useI18n();
  const [texts, setTexts] = useState(() => loaded.get(lang) ?? null);
  useEffect(() => {
    const ready = loaded.get(lang);
    if (ready) return setTexts(ready);
    let active = true;
    setTexts(null);
    loaders[lang]()
      .then((t) => {
        loaded.set(lang, t);
        if (active) setTexts(t);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [lang]);
  return texts;
}

// ---- Search over the reference ----

const norm = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll("ґ", "г")
    .replace(/(?<=\p{L})['’ʼ](?=\p{L})/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Question words and prepositions that say nothing about the material. */
const SKIP = new Set(
  "как какая какой какую какие что для чем выбрать нужна нужен нужно купить лучше яка який яку які що вибрати обрати потрібна потрібен краще қай қандай үшін керек таңдау which what for the and how choose best buy need with"
    .split(" "),
);

const stem = (w: string) => (w.length >= 6 ? w.slice(0, -2) : w.length === 5 ? w.slice(0, -1) : w);

/**
 * Materials a search query is about, best first (at most `limit`). A material counts when at least
 * half the meaningful words are found in its title, question, kinds or keywords, and it scores at
 * least half as well as the best one.
 */
export function findMaterials(texts: MaterialTexts, q: string, limit = 3): MaterialSlug[] {
  const words = [...new Set(norm(q).split(" "))].filter((w) => w.length >= 3 && !SKIP.has(w)).map(stem);
  if (!words.length) return [];
  const hits: { slug: MaterialSlug; score: number }[] = [];
  for (const { slug } of MATERIALS) {
    const t = texts[slug];
    const title = " " + norm(t.title);
    const rest = " " + norm([t.question, t.keywords, ...t.kinds.map((k) => k.name)].join(" "));
    let found = 0;
    let score = 0;
    for (const w of words) {
      const inTitle = title.includes(" " + w);
      const inRest = rest.includes(" " + w);
      if (inTitle || inRest) found++;
      score += (inTitle ? 3 : 0) + (inRest ? 1 : 0);
    }
    if (found > 0 && found * 2 >= words.length) hits.push({ slug, score });
  }
  // Weak side matches ("красной маркировкой" for "краска") drop out when something fits far better
  const best = Math.max(0, ...hits.map((h) => h.score));
  return hits
    .filter((h) => h.score * 2 >= best)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((h) => h.slug);
}
