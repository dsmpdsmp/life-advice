import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { requireAdmin } from "../auth/session.js";
import { cleanLine, isPlainObject } from "../validate.js";
import { PRICE_KEYS, isRegion } from "../content/prices.js";

/*
 * Material prices: one public list for the materials reference and the calculator, and
 * admin routes to edit a price, clear it, or change a region's exchange rate.
 */

const MAX_PRICE = 100_000_000;
const MAX_RATE = 1_000_000;

/** A positive number up to `max`, rounded to cents; null when it isn't one. */
function amount(v: unknown, max: number): number | null {
  const n =
    typeof v === "number"
      ? v
      : typeof v === "string" && /^\d{1,9}([.,]\d{1,4})?$/.test(v.trim())
        ? Number(v.trim().replace(",", "."))
        : NaN;
  if (!Number.isFinite(n) || n <= 0 || n > max) return null;
  return Math.round(n * 100) / 100;
}

async function listPrices() {
  const [regions, items] = await Promise.all([
    prisma.priceRegion.findMany({ orderBy: { code: "asc" } }),
    prisma.materialPrice.findMany({ orderBy: [{ key: "asc" }, { region: "asc" }] }),
  ]);
  return {
    regions: regions
      .filter((r) => isRegion(r.code))
      .map((r) => ({ code: r.code, perUsd: r.perUsd, updatedAt: r.updatedAt.toISOString() })),
    items: items
      .filter((i) => PRICE_KEYS.has(i.key) && isRegion(i.region))
      .map((i) => ({
        key: i.key,
        region: i.region,
        min: i.min,
        max: i.max,
        source: i.source,
        checkedAt: i.checkedAt.toISOString(),
      })),
  };
}

export async function priceRoutes(app: FastifyInstance) {
  app.get("/api/prices", async () => listPrices());

  app.get("/api/admin/prices", async (req, reply) => {
    if (!(await requireAdmin(req, reply))) return reply;
    return listPrices();
  });

  app.put<{ Params: { key: string; region: string }; Body: Record<string, unknown> }>(
    "/api/admin/prices/:key/:region",
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      if (!admin) return reply;
      const { key, region } = req.params;
      if (!PRICE_KEYS.has(key) || !isRegion(region)) return reply.code(404).send({ error: "not_found" });
      const b = isPlainObject(req.body) ? req.body : {};
      const min = amount(b.min, MAX_PRICE);
      const max = amount(b.max ?? b.min, MAX_PRICE);
      const source = cleanLine(b.source).slice(0, 100);
      if (min === null) return reply.code(400).send({ error: "invalid_price", field: "min" });
      if (max === null || max < min) return reply.code(400).send({ error: "invalid_price", field: "max" });
      if (!source) return reply.code(400).send({ error: "invalid_price", field: "source" });
      const data = { min, max, source, checkedAt: new Date() };
      await prisma.materialPrice.upsert({
        where: { key_region: { key, region } },
        create: { key, region, ...data },
        update: data,
      });
      req.log.info({ adminId: admin.id, key, region, min, max }, "admin: price updated");
      return { key, region, ...data, checkedAt: data.checkedAt.toISOString() };
    },
  );

  // Clearing a price makes the site convert it from another region again
  app.delete<{ Params: { key: string; region: string } }>("/api/admin/prices/:key/:region", async (req, reply) => {
    const admin = await requireAdmin(req, reply);
    if (!admin) return reply;
    const { key, region } = req.params;
    if (!PRICE_KEYS.has(key) || !isRegion(region)) return reply.code(404).send({ error: "not_found" });
    await prisma.materialPrice.deleteMany({ where: { key, region } });
    req.log.info({ adminId: admin.id, key, region }, "admin: price cleared");
    return { ok: true };
  });

  app.put<{ Params: { code: string }; Body: Record<string, unknown> }>(
    "/api/admin/price-regions/:code",
    async (req, reply) => {
      const admin = await requireAdmin(req, reply);
      if (!admin) return reply;
      const { code } = req.params;
      if (!isRegion(code)) return reply.code(404).send({ error: "not_found" });
      const perUsd = amount(isPlainObject(req.body) ? req.body.perUsd : null, MAX_RATE);
      if (perUsd === null) return reply.code(400).send({ error: "invalid_rate" });
      const r = await prisma.priceRegion.upsert({ where: { code }, create: { code, perUsd }, update: { perUsd } });
      req.log.info({ adminId: admin.id, code, perUsd }, "admin: exchange rate updated");
      return { code, perUsd: r.perUsd, updatedAt: r.updatedAt.toISOString() };
    },
  );
}
