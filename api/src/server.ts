import Fastify from "fastify";
import cors from "@fastify/cors";
import { prisma } from "./db.js";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.CORS_ORIGIN?.split(",") ?? false,
});

const category = { select: { slug: true, name: true } } as const;

/** Fields for lists: enough to show a row, without steps. */
const listSelect = {
  id: true,
  title: true,
  summary: true,
  difficulty: true,
  minutes: true,
  category,
} as const;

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

app.get("/api/health", async () => ({ ok: true }));

app.get("/api/categories", async () => {
  const categories = await prisma.category.findMany({
    orderBy: { id: "asc" },
    select: { slug: true, name: true, _count: { select: { guides: true } } },
  });
  return categories.map((c) => ({ slug: c.slug, name: c.name, count: c._count.guides }));
});

app.get<{ Querystring: { category?: string; q?: string; limit?: string; offset?: string } }>(
  "/api/guides",
  async (req, reply) => {
    const { category: slug } = req.query;
    let categoryId: number | undefined;
    if (slug) {
      const found = await prisma.category.findUnique({ where: { slug } });
      if (!found) return reply.code(404).send({ error: "Category not found" });
      categoryId = found.id;
    }

    const terms = searchTerms(req.query.q);
    const matches = (variants: string[]) => ({
      OR: variants.flatMap((w) => [
        { title: { contains: w, mode: "insensitive" as const } },
        { summary: { contains: w, mode: "insensitive" as const } },
      ]),
    });
    const scope = categoryId ? { categoryId } : {};

    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const find = (where: object) =>
      Promise.all([
        prisma.guide.findMany({ where, orderBy: { id: "desc" }, skip: offset, take: limit, select: listSelect }),
        prisma.guide.count({ where }),
      ]);

    // Best: every word matches. If nothing does, show guides matching any word.
    let [items, total] = await find({ ...scope, AND: terms.map(matches) });
    if (total === 0 && terms.length > 1) {
      [items, total] = await find({ ...scope, OR: terms.map(matches) });
    }
    return { items, total };
  },
);

app.get<{ Params: { id: string } }>("/api/guides/:id", async (req, reply) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return reply.code(400).send({ error: "Bad id" });
  const guide = await prisma.guide.findUnique({
    where: { id },
    select: { ...listSelect, warning: true, tools: true, steps: true },
  });
  if (!guide) return reply.code(404).send({ error: "Guide not found" });
  return guide;
});

const port = Number(process.env.PORT) || 3000;
await app.listen({ port, host: "0.0.0.0" });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}
