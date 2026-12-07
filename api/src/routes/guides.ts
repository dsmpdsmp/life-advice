import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "../content/structure.js";

export function toLocale(lang?: string): Locale {
  return (LOCALES as readonly string[]).includes(lang ?? "") ? (lang as Locale) : DEFAULT_LOCALE;
}

/** Translations to load: the requested language and the fallback. */
const localesFor = (lang: Locale) => ({ locale: { in: [...new Set([lang, DEFAULT_LOCALE])] } });

/** Picks the requested language, or the fallback when a text isn't translated yet. */
function pick<T extends { locale: string }>(rows: T[], lang: Locale): T | undefined {
  return rows.find((r) => r.locale === lang) ?? rows.find((r) => r.locale === DEFAULT_LOCALE);
}

/**
 * Splits a query into words; each word becomes a list of spellings to look for.
 * Long words lose their ending so "смесителя" finds "смеситель",
 * and е/ё are treated as the same letter.
 */
function searchTerms(q = ""): string[][] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .slice(0, 8)
    .map((word) => {
      const stem = word.length >= 6 ? word.slice(0, -2) : word;
      const plain = stem.replaceAll("ё", "е");
      const variants = new Set([plain]);
      // A Russian word has at most one "ё": try it in place of each "е"
      for (let i = plain.indexOf("е"); i !== -1; i = plain.indexOf("е", i + 1)) {
        variants.add(plain.slice(0, i) + "ё" + plain.slice(i + 1));
      }
      return [...variants];
    });
}

const summarySelect = (lang: Locale) =>
  ({
    id: true,
    slug: true,
    difficulty: true,
    minutes: true,
    category: {
      select: { slug: true, translations: { where: localesFor(lang), select: { locale: true, name: true } } },
    },
    translations: {
      where: localesFor(lang),
      select: { locale: true, title: true, summary: true, warning: true, tools: true, steps: true },
    },
  }) as const;

type GuideRow = {
  id: number;
  slug: string;
  difficulty: number;
  minutes: number;
  category: { slug: string; translations: { locale: string; name: string }[] };
  translations: {
    locale: string;
    title: string;
    summary: string;
    warning: string | null;
    tools: string[];
    steps: string[];
  }[];
};

function toSummary(g: GuideRow, lang: Locale) {
  const t = pick(g.translations, lang);
  return {
    id: g.id,
    slug: g.slug,
    difficulty: g.difficulty,
    minutes: g.minutes,
    title: t?.title ?? g.slug,
    summary: t?.summary ?? "",
    category: { slug: g.category.slug, name: pick(g.category.translations, lang)?.name ?? g.category.slug },
  };
}


export async function guideRoutes(app: FastifyInstance) {
  app.get("/api/health", async () => ({ ok: true }));

  app.get<{ Querystring: { lang?: string } }>("/api/categories", async (req) => {
    const lang = toLocale(req.query.lang);
    const categories = await prisma.category.findMany({
      orderBy: { id: "asc" },
      select: {
        slug: true,
        translations: { where: localesFor(lang), select: { locale: true, name: true } },
        _count: { select: { guides: { where: { hidden: false } } } },
      },
    });
    // Sections with nothing to show yet (e.g. just created in the admin panel) stay out of the menu
    return categories
      .filter((c) => c._count.guides > 0)
      .map((c) => ({
        slug: c.slug,
        name: pick(c.translations, lang)?.name ?? c.slug,
        count: c._count.guides,
      }));
  });

  app.get<{
    Querystring: {
      lang?: string;
      category?: string;
      q?: string;
      ids?: string;
      sort?: string;
      limit?: string;
      offset?: string;
    };
  }>("/api/guides", async (req, reply) => {
    const lang = toLocale(req.query.lang);
    // sort=popular: most viewed first; otherwise newest first
    const orderBy =
      req.query.sort === "popular"
        ? [{ views: "desc" as const }, { id: "asc" as const }]
        : [{ id: "desc" as const }];

    const { category: slug } = req.query;
    let categoryId: number | undefined;
    if (slug) {
      const found = await prisma.category.findUnique({ where: { slug } });
      if (!found) return reply.code(404).send({ error: "Category not found" });
      categoryId = found.id;
    }

    // ids=3,7,12 returns exactly those guides (used for saved guides)
    const ids = req.query.ids
      ?.split(",")
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 200);

    const terms = searchTerms(req.query.q);
    const matches = (variants: string[]) => ({
      OR: variants.flatMap((w) => [
        { title: { contains: w, mode: "insensitive" as const } },
        { summary: { contains: w, mode: "insensitive" as const } },
      ]),
    });
    const scope = {
      hidden: false,
      ...(categoryId ? { categoryId } : {}),
      ...(ids ? { id: { in: ids } } : {}),
    };
    // Search only in the texts of the chosen language
    const textWhere = (cond: object) => (terms.length ? { translations: { some: { locale: lang, ...cond } } } : {});

    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 200);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const find = (where: object) =>
      Promise.all([
        prisma.guide.findMany({ where, orderBy, skip: offset, take: limit, select: summarySelect(lang) }),
        prisma.guide.count({ where }),
      ]);

    // Best: every word matches. If nothing does, show guides matching any word.
    let [rows, total] = await find({ ...scope, ...textWhere({ AND: terms.map(matches) }) });
    if (total === 0 && terms.length > 1) {
      [rows, total] = await find({ ...scope, ...textWhere({ OR: terms.map(matches) }) });
    }
    return { items: rows.map((g) => toSummary(g, lang)), total };
  });

  app.get<{ Params: { id: string }; Querystring: { lang?: string } }>("/api/guides/:id", async (req, reply) => {
    const lang = toLocale(req.query.lang);
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return reply.code(400).send({ error: "Bad id" });
    const g = await prisma.guide.findUnique({ where: { id, hidden: false }, select: summarySelect(lang) });
    if (!g) return reply.code(404).send({ error: "Guide not found" });
    const t = pick(g.translations, lang);
    return {
      ...toSummary(g, lang),
      warning: t?.warning ?? null,
      tools: t?.tools ?? [],
      steps: t?.steps ?? [],
    };
  });

  // Counts one view. The site calls it once per guide per browser session.
  app.post<{ Params: { id: string } }>("/api/guides/:id/view", async (req, reply) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) return reply.code(400).send({ error: "Bad id" });
    const { count } = await prisma.guide.updateMany({ where: { id, hidden: false }, data: { views: { increment: 1 } } });
    if (count === 0) return reply.code(404).send({ error: "Guide not found" });
    return reply.code(204).send();
  });
}
