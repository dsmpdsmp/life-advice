import { prisma } from "./db.js";
import { DEFAULT_LOCALE, type Locale } from "./content/structure.js";

/*
 * Guide search.
 *
 * The query never reaches SQL: it is split into words here, and texts are loaded with a plain
 * Prisma query that has no user input in it except numeric ids. Matching and ranking happen in
 * memory, which is fast for a household-guide catalog (thousands of texts at most).
 *
 * Ranking: a word found in the title counts most, then the section name, the summary,
 * the tools and the steps. A word at the start of a word beats one inside a word.
 * Guides where every query word was found come first; if there are none, guides
 * matching any word are shown. A query typed in the wrong keyboard layout
 * ("rfr gjxbybnm rhfy") is retried in the site language's Cyrillic layout:
 * Ukrainian for "uk" ("zr gjkfujlbnb rhfy" → "як полагодити кран"), Russian otherwise.
 */

const MAX_QUERY = 200;
const MAX_WORDS = 8;

const WEIGHTS = { title: 10, category: 4, summary: 3, tools: 2, steps: 1 } as const;
type Field = keyof typeof WEIGHTS;

/**
 * Lowercase, ё → е, ґ → г, an apostrophe inside a word is dropped ("м’який", "м'який" and
 * "мякий" all become "мякий"), every run of non-letters and non-digits becomes one space.
 */
export function normalize(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll("ё", "е")
    .replaceAll("ґ", "г")
    .replace(/(?<=\p{L})['’ʼ](?=\p{L})/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Drops a likely ending so "смесителя" finds "смеситель" and "крана" finds "кран". */
function stem(word: string): string {
  if (/^\d+$/.test(word)) return word;
  if (word.length >= 6) return word.slice(0, -2);
  if (word.length === 5) return word.slice(0, -1);
  return word;
}

/**
 * Prepositions, conjunctions and question words in all four site languages (already normalized:
 * ё → е, no apostrophes). They say nothing about the topic, and in the "any word" fallback they
 * would match almost every guide ("телепорт на марс" → everything with "на").
 */
const STOP_WORDS = new Set(
  [
    // ru
    "в во и й на с со к ко у о об обо от до по под над из за для без при про через как что это не ни или а но же ли бы мой моя мое мои мне если где когда чем чтобы",
    // uk
    "і та з із зі від під як що це або чи але щоб якщо коли де мій моя моє мої мені",
    // kk
    "және мен бен пен да де та те ма ме ба бе па пе үшін немесе қалай не",
    // en
    "a an the of to in on at for and or with my is it how do does i if what why when by from",
  ]
    .join(" ")
    .split(" "),
);

/** Query → list of word stems; empty when there is nothing to search for. */
export function queryWords(q: unknown): string[] {
  if (typeof q !== "string") return [];
  const all = normalize(q.slice(0, MAX_QUERY))
    .split(" ")
    .filter((w) => w.length >= 2 && w.length <= 40);
  // Stop words are dropped, unless the query has nothing else ("как" alone is still searched)
  const meaningful = all.filter((w) => !STOP_WORDS.has(w));
  const words = (meaningful.length ? meaningful : all).map(stem);
  return [...new Set(words)].slice(0, MAX_WORDS);
}

const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const RU = "йцукенгшщзхъфывапролджэячсмитьбюё";
const UK = "йцукенгшщзхїфівапролджєячсмитьбю'";

/**
 * "ghbdtn" → "привет" ("ghbdsn" → "привіт" for Ukrainian), for a query typed with the English
 * layout on. Null when not applicable.
 */
export function fromWrongLayout(q: string, lang: Locale = DEFAULT_LOCALE): string | null {
  if (!/[a-z]/i.test(q) || /\p{Script=Cyrillic}/u.test(q)) return null;
  const target = lang === "uk" ? UK : RU;
  return [...q.toLowerCase()].map((c) => {
    const i = EN.indexOf(c);
    return i === -1 ? c : target[i];
  }).join("");
}

type Doc = { id: number; views: number; fields: Record<Field, string> };

/** How well one word matches a text: 1 at the start of a word, 0.5 inside one, 0 if absent. */
function wordScore(text: string, word: string): number {
  if (!text) return 0;
  // Two-letter words ("тв", "уф") only count as whole words, or they'd match the start of too many
  if (word.length <= 2) return (" " + text + " ").includes(" " + word + " ") ? 1 : 0;
  if ((" " + text).includes(" " + word)) return 1;
  return text.includes(word) ? 0.5 : 0;
}

function rank(docs: Doc[], words: string[], phrase: string, every: boolean) {
  const hits: { id: number; views: number; score: number }[] = [];
  for (const doc of docs) {
    let score = 0;
    let found = 0;
    for (const word of words) {
      let s = 0;
      for (const field of Object.keys(WEIGHTS) as Field[]) s += WEIGHTS[field] * wordScore(doc.fields[field], word);
      if (s > 0) found++;
      score += s;
    }
    if (found === 0 || (every && found < words.length)) continue;
    if (phrase.length >= 3 && doc.fields.title.includes(phrase)) score += 15;
    hits.push({ id: doc.id, views: doc.views, score: score + found * 5 });
  }
  return hits.sort((a, b) => b.score - a.score || b.views - a.views || a.id - b.id).map((h) => h.id);
}

/*
 * The whole set of texts per language is kept for a minute: a search then costs no database
 * round trip, and a burst of searches can't each reload every guide. An edit in the admin
 * panel shows in search within that minute.
 */
const CACHE_MS = 60_000;
const cache = new Map<Locale, { at: number; docs: Promise<Doc[]> }>();

/** Loads the searchable texts in one language (Russian where a guide isn't translated). */
async function loadDocs(lang: Locale, scope: { categoryId?: number; ids?: number[] }): Promise<Doc[]> {
  if (scope.categoryId || scope.ids) return readDocs(lang, scope);
  const hit = cache.get(lang);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.docs;
  const docs = readDocs(lang, {});
  cache.set(lang, { at: Date.now(), docs });
  docs.catch(() => cache.delete(lang));
  return docs;
}

async function readDocs(lang: Locale, scope: { categoryId?: number; ids?: number[] }): Promise<Doc[]> {
  const locales = [...new Set([lang, DEFAULT_LOCALE])];
  const guides = await prisma.guide.findMany({
    where: {
      hidden: false,
      ...(scope.categoryId ? { categoryId: scope.categoryId } : {}),
      ...(scope.ids ? { id: { in: scope.ids } } : {}),
    },
    select: {
      id: true,
      views: true,
      translations: {
        where: { locale: { in: locales } },
        select: { locale: true, title: true, summary: true, tools: true, steps: true },
      },
      category: { select: { translations: { where: { locale: { in: locales } }, select: { locale: true, name: true } } } },
    },
  });
  return guides.flatMap((g) => {
    const pick = <T extends { locale: string }>(rows: T[]) =>
      rows.find((r) => r.locale === lang) ?? rows.find((r) => r.locale === DEFAULT_LOCALE);
    const t = pick(g.translations);
    if (!t) return [];
    return [
      {
        id: g.id,
        views: g.views,
        fields: {
          title: normalize(t.title),
          category: normalize(pick(g.category.translations)?.name ?? ""),
          summary: normalize(t.summary),
          tools: normalize(t.tools.join(" ")),
          steps: normalize(t.steps.join(" ")),
        },
      },
    ];
  });
}

/** Guide ids for a query, best match first. */
export async function searchGuides(
  q: string,
  lang: Locale,
  scope: { categoryId?: number; ids?: number[] },
): Promise<number[]> {
  const words = queryWords(q);
  if (!words.length) return [];
  const docs = await loadDocs(lang, scope);

  const attempt = (ws: string[], query: string) => {
    const phrase = normalize(query.slice(0, MAX_QUERY));
    const all = rank(docs, ws, phrase, true);
    return all.length || ws.length === 1 ? all : rank(docs, ws, phrase, false);
  };

  const found = attempt(words, q);
  if (found.length) return found;
  const switched = fromWrongLayout(q, lang);
  const switchedWords = switched ? queryWords(switched) : [];
  return switchedWords.length ? attempt(switchedWords, switched!) : [];
}
