import Fastify from "fastify";
import cors from "@fastify/cors";
import { prisma } from "./db.js";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: process.env.CORS_ORIGIN?.split(",") ?? false,
});

const adviceSelect = {
  id: true,
  text: true,
  details: true,
  createdAt: true,
  category: { select: { slug: true, name: true } },
} as const;

async function categoryIdFromSlug(slug?: string) {
  if (!slug) return undefined;
  const category = await prisma.category.findUnique({ where: { slug } });
  return category?.id ?? null;
}

app.get("/api/health", async () => ({ ok: true }));

app.get("/api/categories", async () => {
  const categories = await prisma.category.findMany({
    orderBy: { id: "asc" },
    select: { slug: true, name: true, _count: { select: { advice: true } } },
  });
  return categories.map((c) => ({ slug: c.slug, name: c.name, count: c._count.advice }));
});

// Same advice for everyone during one day (UTC), changes at midnight.
app.get("/api/advice/today", async (_req, reply) => {
  const total = await prisma.advice.count();
  if (total === 0) return reply.code(404).send({ error: "No advice yet" });
  const day = Math.floor(Date.now() / 86_400_000);
  const [advice] = await prisma.advice.findMany({
    orderBy: { id: "asc" },
    skip: day % total,
    take: 1,
    select: adviceSelect,
  });
  return advice;
});

app.get<{ Querystring: { category?: string; exclude?: string } }>(
  "/api/advice/random",
  async (req, reply) => {
    const categoryId = await categoryIdFromSlug(req.query.category);
    if (categoryId === null) return reply.code(404).send({ error: "Category not found" });
    const exclude = Number(req.query.exclude);
    const where = {
      ...(categoryId ? { categoryId } : {}),
      ...(Number.isInteger(exclude) && exclude > 0 ? { id: { not: exclude } } : {}),
    };
    const total = await prisma.advice.count({ where });
    if (total === 0) return reply.code(404).send({ error: "No advice found" });
    const [advice] = await prisma.advice.findMany({
      where,
      orderBy: { id: "asc" },
      skip: Math.floor(Math.random() * total),
      take: 1,
      select: adviceSelect,
    });
    return advice;
  },
);

app.get<{ Querystring: { category?: string; limit?: string; offset?: string } }>(
  "/api/advice",
  async (req, reply) => {
    const categoryId = await categoryIdFromSlug(req.query.category);
    if (categoryId === null) return reply.code(404).send({ error: "Category not found" });
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const where = categoryId ? { categoryId } : {};
    const [items, total] = await Promise.all([
      prisma.advice.findMany({
        where,
        orderBy: { id: "desc" },
        skip: offset,
        take: limit,
        select: adviceSelect,
      }),
      prisma.advice.count({ where }),
    ]);
    return { items, total };
  },
);

app.get<{ Params: { id: string } }>("/api/advice/:id", async (req, reply) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return reply.code(400).send({ error: "Bad id" });
  const advice = await prisma.advice.findUnique({ where: { id }, select: adviceSelect });
  if (!advice) return reply.code(404).send({ error: "Advice not found" });
  return advice;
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
