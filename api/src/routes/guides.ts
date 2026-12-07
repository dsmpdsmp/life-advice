import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "../content/structure.js";
import { searchGuides } from "../search.js";
import { isSlug, positiveInt, queryInt } from "../validate.js";

export function toLocale(lang?: string): Locale {
  return (LOCALES as readonly string[]).includes(lang ?? "") ? (lang as Locale) : DEFAULT_LOCALE;
}

/** Translations to load: the requested language and the fallback. */
const localesFor = (lang: Locale) => ({ locale: { in: [...new Set([lang, DEFAULT_LOCALE])] } });

/** Picks the requested language, or the fallback when a text isn't translated yet. */
function pick<T extends { locale: string }>(rows: T[], lang: Locale): T | undefined {
  return rows.find((r) => r.locale === lang) ?? rows.find((r) => r.locale === DEFAULT_LOCALE);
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
    if (slug !== undefined) {
      const found = isSlug(slug) ? await prisma.category.findUnique({ where: { slug } }) : null;
      if (!found) return reply.code(404).send({ error: "Category not found" });
      categoryId = found.id;
    }

    // ids=3,7,12 returns exactly those guides (used for saved guides)
    const ids =
      typeof req.query.ids === "string"
        ? [...new Set(req.query.ids.split(",", 200).map(positiveInt).filter((n): n is number => n !== null))]
        : undefined;

    const limit = queryInt(req.query.limit, 20, 1, 200);
    const offset = queryInt(req.query.offset, 0, 0, 100_000);
    const select = summarySelect(lang);

    // Search: ranked ids come from the search module, then one page of them is loaded
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      const ranked = await searchGuides(q, lang, { categoryId, ids });
      const page = ranked.slice(offset, offset + limit);
      const rows = await prisma.guide.findMany({ where: { id: { in: page }, hidden: false }, select });
      const byId = new Map(rows.map((g) => [g.id, g]));
      const items = page.flatMap((id) => (byId.has(id) ? [toSummary(byId.get(id)!, lang)] : []));
      return { items, total: ranked.length };
    }

    const where = {
      hidden: false,
      ...(categoryId ? { categoryId } : {}),
      ...(ids ? { id: { in: ids } } : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.guide.findMany({ where, orderBy, skip: offset, take: limit, select }),
      prisma.guide.count({ where }),
    ]);
    return { items: rows.map((g) => toSummary(g, lang)), total };
  });

  app.get<{ Params: { id: string }; Querystring: { lang?: string } }>("/api/guides/:id", async (req, reply) => {
    const lang = toLocale(req.query.lang);
    const id = positiveInt(req.params.id);
    if (!id) return reply.code(400).send({ error: "Bad id" });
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
    const id = positiveInt(req.params.id);
    if (!id) return reply.code(400).send({ error: "Bad id" });
    const { count } = await prisma.guide.updateMany({ where: { id, hidden: false }, data: { views: { increment: 1 } } });
    if (count === 0) return reply.code(404).send({ error: "Guide not found" });
    return reply.code(204).send();
  });
}
