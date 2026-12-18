import { randomBytes, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "../content/structure.js";
import { searchGuides } from "../search.js";
import { cleanLine, isSlug, positiveInt, queryInt } from "../validate.js";

/** Searches that found nothing are kept for the admin panel, up to this many different ones. */
const MAX_SEARCH_MISSES = 5000;

/** Notes a search that found nothing. Only the results page asks for it (log=1), not suggestions while typing. */
async function logSearchMiss(q: string, lang: Locale) {
  const query = q.toLowerCase().replace(/\s+/g, " ").trim();
  if (query.length < 2 || query.length > 80) return;
  const where = { query_locale: { query, locale: lang } };
  const updated = await prisma.searchMiss.updateMany({
    where: { query, locale: lang },
    data: { count: { increment: 1 }, lastAt: new Date() },
  });
  if (updated.count > 0) return;
  // A flood of random queries can't grow the table without end
  if ((await prisma.searchMiss.count()) >= MAX_SEARCH_MISSES) return;
  await prisma.searchMiss.upsert({ where, create: { query, locale: lang }, update: { count: { increment: 1 } } });
}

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
      log?: string;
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
      if (ranked.length === 0 && req.query.log === "1" && offset === 0 && !categoryId && !ids) {
        await logSearchMiss(q, lang).catch((err) => req.log.warn(err));
      }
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
    const images = await prisma.guideImage.findMany({
      where: { guideId: id },
      select: { id: true, step: true },
      orderBy: { step: "asc" },
    });
    return {
      ...toSummary(g, lang),
      warning: t?.warning ?? null,
      tools: t?.tools ?? [],
      steps: t?.steps ?? [],
      images,
    };
  });

  // A step's picture. A new upload gets a new id, so a picture never changes under its address.
  app.get<{ Params: { id: string } }>("/api/images/:id", async (req, reply) => {
    const id = positiveInt(req.params.id);
    const img = id ? await prisma.guideImage.findUnique({ where: { id }, select: { mime: true, data: true } }) : null;
    if (!img) return reply.code(404).send({ error: "not_found" });
    return reply
      .header("Content-Type", img.mime)
      .header("Cache-Control", "public, max-age=31536000, immutable")
      .send(Buffer.from(img.data));
  });

  /**
   * "Did this guide help?": the vote is stored at once; the answer carries a key with which
   * the same reader can add a comment to it within an hour (PATCH /api/feedback/:id).
   */
  app.post<{ Params: { id: string }; Body: Record<string, unknown> }>(
    "/api/guides/:id/feedback",
    { config: { rateLimit: { max: 10, timeWindow: 60_000 } } },
    async (req, reply) => {
      const id = positiveInt(req.params.id);
      const b = req.body ?? {};
      if (!id || typeof b.helpful !== "boolean") return reply.code(400).send({ error: "bad_request" });
      const guide = await prisma.guide.findUnique({ where: { id, hidden: false }, select: { id: true } });
      if (!guide) return reply.code(404).send({ error: "not_found" });
      const editKey = randomBytes(16).toString("hex");
      const row = await prisma.feedback.create({
        data: {
          guideId: id,
          helpful: b.helpful,
          locale: toLocale(typeof b.lang === "string" ? b.lang : undefined),
          editKey,
        },
        select: { id: true },
      });
      return { id: row.id, key: editKey };
    },
  );

  app.patch<{ Params: { id: string }; Body: Record<string, unknown> }>(
    "/api/feedback/:id",
    { config: { rateLimit: { max: 10, timeWindow: 60_000 } } },
    async (req, reply) => {
      const id = positiveInt(req.params.id);
      const { key } = req.body ?? {};
      const comment = cleanLine(req.body?.comment).slice(0, 1000);
      if (!id || typeof key !== "string" || key.length !== 32 || !comment) {
        return reply.code(400).send({ error: "bad_request" });
      }
      const row = await prisma.feedback.findUnique({ where: { id }, select: { editKey: true, createdAt: true } });
      const fresh = row && Date.now() - row.createdAt.getTime() < 60 * 60 * 1000;
      if (!row?.editKey || !fresh || !timingSafeEqual(Buffer.from(row.editKey), Buffer.from(key))) {
        return reply.code(404).send({ error: "not_found" });
      }
      // One comment per vote: the key is spent
      await prisma.feedback.update({ where: { id }, data: { comment, editKey: null } });
      return reply.code(204).send();
    },
  );

  // Counts one view. The site calls it once per guide per browser session.
  app.post<{ Params: { id: string } }>(
    "/api/guides/:id/view",
    { config: { rateLimit: { max: 30, timeWindow: 60_000 } } },
    async (req, reply) => {
      const id = positiveInt(req.params.id);
      if (!id) return reply.code(400).send({ error: "Bad id" });
      const { count } = await prisma.guide.updateMany({
        where: { id, hidden: false },
        data: { views: { increment: 1 } },
      });
      if (count === 0) return reply.code(404).send({ error: "Guide not found" });
      return reply.code(204).send();
    },
  );
}
