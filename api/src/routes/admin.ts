import { randomBytes } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "../content/structure.js";
import { toLocale } from "./guides.js";
import { requireAdmin, publicUser } from "../auth/session.js";
import { cleanLine, isPlainObject, positiveInt, queryInt, SLUG_RE } from "../validate.js";

/*
 * Admin panel API. Every route checks the session for role "admin" (401/403 otherwise)
 * and every change is written to the log with the admin's id.
 */

type Body = Record<string, unknown>;
type Fail = { error: string; field?: string };

const LIMITS = { title: 200, summary: 1000, warning: 1000, item: 2000, tools: 30, steps: 50, name: 100 };
const intId = positiveInt;
/** One line of text without control or invisible characters (see validate.ts). */
const str = cleanLine;
/** Lines of a list (tools, steps): cleaned, empty ones dropped. Each step is one paragraph. */
const lines = (v: unknown) =>
  (Array.isArray(v) ? v.slice(0, 200) : typeof v === "string" ? v.split("\n", 200) : []).map(str).filter(Boolean);

type GuideText = { title: string; summary: string; warning: string | null; tools: string[]; steps: string[] };
type GuideInput = {
  categoryId: number;
  difficulty: number;
  minutes: number;
  hidden: boolean;
  texts: Partial<Record<Locale, GuideText>>;
};

/** Checks a guide from the editor. A language counts as filled in when it has a title. */
function parseGuide(b: Body): GuideInput | Fail {
  const categoryId = positiveInt(b.categoryId) ?? 0;
  const difficulty = Number(b.difficulty);
  const minutes = Number(b.minutes);
  if (!categoryId) return { error: "invalid_guide", field: "category" };
  if (![1, 2, 3].includes(difficulty)) return { error: "invalid_guide", field: "difficulty" };
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 24 * 60) return { error: "invalid_guide", field: "minutes" };

  const raw = isPlainObject(b.translations) ? b.translations : {};
  const texts: GuideInput["texts"] = {};
  for (const locale of LOCALES) {
    const t = raw[locale];
    if (!isPlainObject(t)) continue;
    const text: GuideText = {
      title: str(t.title),
      summary: str(t.summary),
      warning: str(t.warning) || null,
      tools: lines(t.tools),
      steps: lines(t.steps),
    };
    const empty = !text.title && !text.summary && !text.warning && !text.tools.length && !text.steps.length;
    if (empty) continue;
    const f = (name: string) => ({ error: "invalid_guide", field: `${locale}.${name}` });
    if (!text.title || text.title.length > LIMITS.title) return f("title");
    if (!text.summary || text.summary.length > LIMITS.summary) return f("summary");
    if (text.warning && text.warning.length > LIMITS.warning) return f("warning");
    if (text.tools.length > LIMITS.tools || text.tools.some((x) => x.length > LIMITS.title)) return f("tools");
    if (!text.steps.length || text.steps.length > LIMITS.steps || text.steps.some((x) => x.length > LIMITS.item)) {
      return f("steps");
    }
    texts[locale] = text;
  }
  // Russian is the fallback for every other language, so it must be there
  if (!texts[DEFAULT_LOCALE]) return { error: "invalid_guide", field: `${DEFAULT_LOCALE}.title` };
  // Ticked steps are stored by number, so every language needs the same steps
  const counts = new Set(Object.values(texts).map((t) => t!.steps.length));
  if (counts.size > 1) return { error: "steps_mismatch" };

  return { categoryId, difficulty, minutes, hidden: b.hidden === true, texts };
}

function parseCategory(b: Body): { slug: string; names: Partial<Record<Locale, string>> } | Fail {
  const slug = str(b.slug).toLowerCase();
  if (!SLUG_RE.test(slug) || slug.length > 60) return { error: "invalid_category", field: "slug" };
  const raw = isPlainObject(b.names) ? b.names : {};
  const names: Partial<Record<Locale, string>> = {};
  for (const locale of LOCALES) {
    const name = str(raw[locale]);
    if (name.length > LIMITS.name) return { error: "invalid_category", field: locale };
    if (name) names[locale] = name;
  }
  if (!names[DEFAULT_LOCALE]) return { error: "invalid_category", field: DEFAULT_LOCALE };
  return { slug, names };
}

const isFail = (x: object): x is Fail => "error" in x;
const pickText = <T extends { locale: string }>(rows: T[], lang: Locale) =>
  rows.find((r) => r.locale === lang) ?? rows.find((r) => r.locale === DEFAULT_LOCALE);

/** After a guide loses steps, ticks pointing past the end are dropped. */
/** The picture types a step can have, told apart by the file's first bytes (not by what the browser says). */
function imageType(buf: Buffer): string | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

/** Largest picture accepted. The editor shrinks photos to 1600 px before sending, which is far below. */
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

async function trimProgress(guideId: number, stepCount: number) {
  // Pictures of steps that no longer exist go too
  await prisma.guideImage.deleteMany({ where: { guideId, step: { gte: stepCount } } });
  const rows = await prisma.stepProgress.findMany({ where: { guideId } });
  for (const r of rows) {
    const done = r.done.filter((i) => i < stepCount);
    if (done.length === r.done.length) continue;
    if (done.length) {
      await prisma.stepProgress.update({ where: { userId_guideId: { userId: r.userId, guideId } }, data: { done } });
    } else {
      await prisma.stepProgress.delete({ where: { userId_guideId: { userId: r.userId, guideId } } });
    }
  }
}

export async function adminRoutes(app: FastifyInstance) {
  // ---- Guides ----

  app.get<{ Querystring: { lang?: string } }>("/api/admin/guides", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    const lang = toLocale(req.query.lang);
    const guides = await prisma.guide.findMany({
      orderBy: { id: "desc" },
      select: {
        id: true,
        difficulty: true,
        minutes: true,
        views: true,
        hidden: true,
        updatedAt: true,
        categoryId: true,
        translations: { select: { locale: true, title: true } },
        _count: { select: { savedBy: true } },
      },
    });
    return {
      items: guides.map((g) => ({
        id: g.id,
        title: pickText(g.translations, lang)?.title ?? `#${g.id}`,
        categoryId: g.categoryId,
        difficulty: g.difficulty,
        minutes: g.minutes,
        views: g.views,
        saves: g._count.savedBy,
        hidden: g.hidden,
        locales: g.translations.map((t) => t.locale),
        updatedAt: g.updatedAt,
      })),
    };
  });

  app.get<{ Params: { id: string } }>("/api/admin/guides/:id", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    const id = intId(req.params.id);
    const g = id
      ? await prisma.guide.findUnique({
          where: { id },
          include: { translations: true, images: { select: { id: true, step: true }, orderBy: { step: "asc" } } },
        })
      : null;
    if (!g) return reply.code(404).send({ error: "not_found" });
    return {
      id: g.id,
      images: g.images,
      categoryId: g.categoryId,
      difficulty: g.difficulty,
      minutes: g.minutes,
      hidden: g.hidden,
      views: g.views,
      translations: Object.fromEntries(
        g.translations.map((t) => [
          t.locale,
          { title: t.title, summary: t.summary, warning: t.warning, tools: t.tools, steps: t.steps },
        ]),
      ),
    };
  });

  app.post<{ Body: Body }>("/api/admin/guides", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const input = parseGuide(req.body ?? {});
    if (isFail(input)) return reply.code(400).send(input);
    if (!(await prisma.category.findUnique({ where: { id: input.categoryId } }))) {
      return reply.code(400).send({ error: "invalid_guide", field: "category" });
    }
    const guide = await prisma.guide.create({
      data: {
        // Starter guides have readable slugs; ones made here only need a unique one
        slug: `custom-${randomBytes(5).toString("hex")}`,
        categoryId: input.categoryId,
        difficulty: input.difficulty,
        minutes: input.minutes,
        hidden: input.hidden,
        translations: {
          create: Object.entries(input.texts).map(([locale, t]) => ({ locale, ...t! })),
        },
      },
    });
    req.log.info({ adminId: admin.id, guideId: guide.id }, "admin: guide created");
    return reply.code(201).send({ id: guide.id });
  });

  app.put<{ Params: { id: string }; Body: Body }>("/api/admin/guides/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    if (!id || !(await prisma.guide.findUnique({ where: { id } }))) return reply.code(404).send({ error: "not_found" });
    const input = parseGuide(req.body ?? {});
    if (isFail(input)) return reply.code(400).send(input);
    if (!(await prisma.category.findUnique({ where: { id: input.categoryId } }))) {
      return reply.code(400).send({ error: "invalid_guide", field: "category" });
    }
    const locales = Object.keys(input.texts);
    await prisma.$transaction([
      prisma.guide.update({
        where: { id },
        data: {
          categoryId: input.categoryId,
          difficulty: input.difficulty,
          minutes: input.minutes,
          hidden: input.hidden,
        },
      }),
      // Languages cleared in the editor are removed
      prisma.guideTranslation.deleteMany({ where: { guideId: id, locale: { notIn: locales } } }),
      ...Object.entries(input.texts).map(([locale, t]) =>
        prisma.guideTranslation.upsert({
          where: { guideId_locale: { guideId: id, locale } },
          create: { guideId: id, locale, ...t! },
          update: t!,
        }),
      ),
    ]);
    await trimProgress(id, input.texts[DEFAULT_LOCALE]!.steps.length);
    req.log.info({ adminId: admin.id, guideId: id }, "admin: guide updated");
    return { id };
  });

  // ---- Step pictures ----

  /** Sets a step's picture: { data: base64 } of a JPEG, PNG or WebP file. Replacing gives it a new id. */
  app.put<{ Params: { id: string; step: string }; Body: Body }>(
    "/api/admin/guides/:id/images/:step",
    { bodyLimit: 4 * 1024 * 1024 },
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      if (!admin) return reply;
      const id = intId(req.params.id);
      const step = /^\d{1,2}$/.test(req.params.step) ? Number(req.params.step) : -1;
      const tr = id
        ? await prisma.guideTranslation.findFirst({ where: { guideId: id, locale: DEFAULT_LOCALE }, select: { steps: true } })
        : null;
      if (!id || !tr) return reply.code(404).send({ error: "not_found" });
      if (step < 0 || step >= tr.steps.length) return reply.code(400).send({ error: "bad_request" });
      const raw = req.body?.data;
      if (typeof raw !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
        return reply.code(400).send({ error: "invalid_image" });
      }
      const data = Buffer.from(raw, "base64");
      const mime = imageType(data);
      if (!mime) return reply.code(400).send({ error: "invalid_image" });
      if (data.length > MAX_IMAGE_BYTES) return reply.code(400).send({ error: "image_too_large" });
      const [, img] = await prisma.$transaction([
        prisma.guideImage.deleteMany({ where: { guideId: id, step } }),
        prisma.guideImage.create({ data: { guideId: id, step, mime, data }, select: { id: true, step: true } }),
      ]);
      req.log.info({ adminId: admin.id, guideId: id, step, bytes: data.length }, "admin: step picture set");
      return img;
    },
  );

  app.delete<{ Params: { id: string; step: string } }>("/api/admin/guides/:id/images/:step", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    const step = /^\d{1,2}$/.test(req.params.step) ? Number(req.params.step) : -1;
    const { count } = await prisma.guideImage.deleteMany({ where: { guideId: id ?? 0, step } });
    if (!count) return reply.code(404).send({ error: "not_found" });
    req.log.info({ adminId: admin.id, guideId: id, step }, "admin: step picture removed");
    return { ok: true };
  });

  /** Quick show/hide from the list. */
  app.patch<{ Params: { id: string }; Body: Body }>("/api/admin/guides/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    if (typeof req.body?.hidden !== "boolean") return reply.code(400).send({ error: "bad_request" });
    const { count } = await prisma.guide.updateMany({ where: { id: id ?? 0 }, data: { hidden: req.body.hidden } });
    if (!count) return reply.code(404).send({ error: "not_found" });
    req.log.info({ adminId: admin.id, guideId: id, hidden: req.body.hidden }, "admin: guide visibility");
    return { id, hidden: req.body.hidden };
  });

  app.delete<{ Params: { id: string } }>("/api/admin/guides/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    // Saved entries and progress go with it (onDelete: Cascade)
    const { count } = await prisma.guide.deleteMany({ where: { id: id ?? 0 } });
    if (!count) return reply.code(404).send({ error: "not_found" });
    req.log.info({ adminId: admin.id, guideId: id }, "admin: guide deleted");
    return { ok: true };
  });

  // ---- Categories ----

  app.get("/api/admin/categories", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    const cats = await prisma.category.findMany({
      orderBy: { id: "asc" },
      include: { translations: true, _count: { select: { guides: true } } },
    });
    return {
      items: cats.map((c) => ({
        id: c.id,
        slug: c.slug,
        names: Object.fromEntries(c.translations.map((t) => [t.locale, t.name])),
        guides: c._count.guides,
      })),
    };
  });

  app.post<{ Body: Body }>("/api/admin/categories", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const input = parseCategory(req.body ?? {});
    if (isFail(input)) return reply.code(400).send(input);
    if (await prisma.category.findUnique({ where: { slug: input.slug } })) {
      return reply.code(409).send({ error: "slug_taken" });
    }
    const cat = await prisma.category.create({
      data: {
        slug: input.slug,
        translations: { create: Object.entries(input.names).map(([locale, name]) => ({ locale, name: name! })) },
      },
    });
    req.log.info({ adminId: admin.id, categoryId: cat.id }, "admin: category created");
    return reply.code(201).send({ id: cat.id });
  });

  app.put<{ Params: { id: string }; Body: Body }>("/api/admin/categories/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    if (!id || !(await prisma.category.findUnique({ where: { id } }))) return reply.code(404).send({ error: "not_found" });
    const input = parseCategory(req.body ?? {});
    if (isFail(input)) return reply.code(400).send(input);
    const other = await prisma.category.findUnique({ where: { slug: input.slug } });
    if (other && other.id !== id) return reply.code(409).send({ error: "slug_taken" });
    await prisma.$transaction([
      prisma.category.update({ where: { id }, data: { slug: input.slug } }),
      prisma.categoryTranslation.deleteMany({ where: { categoryId: id, locale: { notIn: Object.keys(input.names) } } }),
      ...Object.entries(input.names).map(([locale, name]) =>
        prisma.categoryTranslation.upsert({
          where: { categoryId_locale: { categoryId: id, locale } },
          create: { categoryId: id, locale, name: name! },
          update: { name: name! },
        }),
      ),
    ]);
    req.log.info({ adminId: admin.id, categoryId: id }, "admin: category updated");
    return { id };
  });

  app.delete<{ Params: { id: string } }>("/api/admin/categories/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    const cat = id ? await prisma.category.findUnique({ where: { id }, include: { _count: { select: { guides: true } } } }) : null;
    if (!cat) return reply.code(404).send({ error: "not_found" });
    // Guides must be moved or deleted first, so nothing disappears by accident
    if (cat._count.guides > 0) return reply.code(409).send({ error: "category_not_empty" });
    await prisma.category.delete({ where: { id: cat.id } });
    req.log.info({ adminId: admin.id, categoryId: cat.id }, "admin: category deleted");
    return { ok: true };
  });

  // ---- Users ----

  app.get<{ Querystring: { q?: string; offset?: string } }>("/api/admin/users", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    const q = str(req.query.q).slice(0, 100);
    const where = q
      ? {
          OR: [
            { email: { contains: q.toLowerCase() } },
            { phone: { contains: q.replace(/[^\d+]/g, "") || q } },
            { name: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {};
    const offset = queryInt(req.query.offset, 0, 0, 1_000_000);
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { id: "desc" },
        skip: offset,
        take: 50,
        include: { _count: { select: { saved: true, progress: true } } },
      }),
      prisma.user.count({ where }),
    ]);
    return {
      total,
      items: users.map((u) => ({
        ...publicUser(u),
        blocked: !!u.blockedAt,
        saved: u._count.saved,
        inProgress: u._count.progress,
      })),
    };
  });

  /** Make or unmake an admin, block or unblock. Not on yourself, so nobody locks themselves out. */
  app.patch<{ Params: { id: string }; Body: Body }>("/api/admin/users/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    if (id === admin.id) return reply.code(400).send({ error: "self" });
    const user = id ? await prisma.user.findUnique({ where: { id } }) : null;
    if (!user) return reply.code(404).send({ error: "not_found" });
    const { role, blocked } = req.body ?? {};
    if (role !== undefined && role !== "admin" && role !== "user") return reply.code(400).send({ error: "bad_request" });
    if (blocked !== undefined && typeof blocked !== "boolean") return reply.code(400).send({ error: "bad_request" });

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(role ? { role } : {}),
        ...(blocked === undefined ? {} : { blockedAt: blocked ? (user.blockedAt ?? new Date()) : null }),
      },
    });
    if (blocked) await prisma.session.deleteMany({ where: { userId: user.id } });
    req.log.info({ adminId: admin.id, userId: user.id, role, blocked }, "admin: user changed");
    return { user: { ...publicUser(updated), blocked: !!updated.blockedAt } };
  });

  app.delete<{ Params: { id: string } }>("/api/admin/users/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const id = intId(req.params.id);
    if (id === admin.id) return reply.code(400).send({ error: "self" });
    const { count } = await prisma.user.deleteMany({ where: { id: id ?? 0 } });
    if (!count) return reply.code(404).send({ error: "not_found" });
    req.log.info({ adminId: admin.id, userId: id }, "admin: user deleted");
    return { ok: true };
  });

  // ---- Reader feedback and searches that found nothing ----

  app.get<{ Querystring: { lang?: string; offset?: string } }>("/api/admin/feedback", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    const lang = toLocale(req.query.lang);
    const offset = queryInt(req.query.offset, 0, 0, 100_000);
    const where = { comment: { not: null } };
    const [rows, total] = await Promise.all([
      prisma.feedback.findMany({
        where,
        orderBy: { id: "desc" },
        skip: offset,
        take: 30,
        select: {
          id: true,
          guideId: true,
          helpful: true,
          comment: true,
          locale: true,
          createdAt: true,
          guide: { select: { translations: { where: { locale: { in: [lang, DEFAULT_LOCALE] } }, select: { locale: true, title: true } } } },
        },
      }),
      prisma.feedback.count({ where }),
    ]);
    return {
      total,
      items: rows.map((r) => ({
        id: r.id,
        guideId: r.guideId,
        title: pickText(r.guide.translations, lang)?.title ?? `#${r.guideId}`,
        helpful: r.helpful,
        comment: r.comment,
        locale: r.locale,
        createdAt: r.createdAt,
      })),
    };
  });

  app.delete<{ Params: { id: string } }>("/api/admin/feedback/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const { count } = await prisma.feedback.deleteMany({ where: { id: intId(req.params.id) ?? 0 } });
    if (!count) return reply.code(404).send({ error: "not_found" });
    return { ok: true };
  });

  /** Hides a search from the list, e.g. once a guide for it has been written. */
  app.delete<{ Params: { id: string } }>("/api/admin/search-misses/:id", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const { count } = await prisma.searchMiss.deleteMany({ where: { id: intId(req.params.id) ?? 0 } });
    if (!count) return reply.code(404).send({ error: "not_found" });
    return { ok: true };
  });

  // ---- Statistics ----

  app.get<{ Querystring: { lang?: string } }>("/api/admin/stats", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    const lang = toLocale(req.query.lang);
    const DAY = 24 * 60 * 60 * 1000;
    const since = (days: number) => new Date(Date.now() - days * DAY);

    const [users, verified, admins, blocked, new7, new30, guides, hidden, views, saves, withProgress] =
      await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { OR: [{ emailVerifiedAt: { not: null } }, { phoneVerifiedAt: { not: null } }] } }),
        prisma.user.count({ where: { role: "admin" } }),
        prisma.user.count({ where: { blockedAt: { not: null } } }),
        prisma.user.count({ where: { createdAt: { gte: since(7) } } }),
        prisma.user.count({ where: { createdAt: { gte: since(30) } } }),
        prisma.guide.count(),
        prisma.guide.count({ where: { hidden: true } }),
        prisma.guide.aggregate({ _sum: { views: true } }),
        prisma.savedGuide.count(),
        prisma.stepProgress.count(),
      ]);

    // Sign-ups per day for the last 30 days (oldest first), counted in UTC
    const recent = await prisma.user.findMany({ where: { createdAt: { gte: since(29) } }, select: { createdAt: true } });
    const signups = Array.from({ length: 30 }, (_, i) => {
      const day = new Date(Date.now() - (29 - i) * DAY).toISOString().slice(0, 10);
      return { day, count: recent.filter((u) => u.createdAt.toISOString().slice(0, 10) === day).length };
    });

    const titles = async (ids: number[]) => {
      const rows = await prisma.guideTranslation.findMany({
        where: { guideId: { in: ids }, locale: { in: [lang, DEFAULT_LOCALE] } },
        select: { guideId: true, locale: true, title: true },
      });
      return (id: number) => pickText(rows.filter((r) => r.guideId === id), lang)?.title ?? `#${id}`;
    };

    const topViewedRows = await prisma.guide.findMany({
      orderBy: [{ views: "desc" }, { id: "asc" }],
      take: 10,
      select: { id: true, views: true, hidden: true },
    });
    const topSavedRows = await prisma.savedGuide.groupBy({
      by: ["guideId"],
      _count: { guideId: true },
      orderBy: { _count: { guideId: "desc" } },
      take: 10,
    });
    // Reader votes: overall, and the guides that most often didn't help
    const [helpfulYes, helpfulNo, noByGuide, yesByGuide, misses] = await Promise.all([
      prisma.feedback.count({ where: { helpful: true } }),
      prisma.feedback.count({ where: { helpful: false } }),
      prisma.feedback.groupBy({
        by: ["guideId"],
        where: { helpful: false },
        _count: { guideId: true },
        orderBy: { _count: { guideId: "desc" } },
        take: 10,
      }),
      prisma.feedback.groupBy({ by: ["guideId"], where: { helpful: true }, _count: { guideId: true } }),
      prisma.searchMiss.findMany({ orderBy: [{ count: "desc" }, { lastAt: "desc" }], take: 30 }),
    ]);
    const yes = new Map(yesByGuide.map((r) => [r.guideId, r._count.guideId]));

    const title = await titles([
      ...topViewedRows.map((g) => g.id),
      ...topSavedRows.map((s) => s.guideId),
      ...noByGuide.map((r) => r.guideId),
    ]);

    return {
      users: { total: users, verified, admins, blocked, new7, new30 },
      guides: { total: guides, hidden, views: views._sum.views ?? 0, saves, inProgress: withProgress },
      signups,
      topViewed: topViewedRows.map((g) => ({ id: g.id, title: title(g.id), count: g.views, hidden: g.hidden })),
      topSaved: topSavedRows.map((s) => ({ id: s.guideId, title: title(s.guideId), count: s._count.guideId })),
      feedback: {
        yes: helpfulYes,
        no: helpfulNo,
        worst: noByGuide.map((r) => ({
          id: r.guideId,
          title: title(r.guideId),
          no: r._count.guideId,
          yes: yes.get(r.guideId) ?? 0,
        })),
      },
      searchMisses: misses.map((m) => ({ id: m.id, query: m.query, locale: m.locale, count: m.count, lastAt: m.lastAt })),
    };
  });
}
