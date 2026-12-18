import type { FastifyInstance } from "fastify";
import { prisma } from "../db.js";
import { requireUser } from "../auth/session.js";
import { cleanPlan } from "../plan.js";
import { imageType } from "../validate.js";

/*
 * The furniture planner's flat, kept in the account: one plan per user, and the drawing of
 * the flat it was traced from. The site keeps a copy in the browser and sends changes here.
 */

/** The site shrinks drawings to 2000 px before sending; this leaves room for a detailed PNG. */
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export async function planRoutes(app: FastifyInstance) {
  app.get("/api/me/plan", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const plan = await prisma.floorPlan.findUnique({
      where: { userId: user.id },
      select: { data: true, imageMime: true, updatedAt: true },
    });
    if (!plan) return { plan: null, hasImage: false };
    return { plan: plan.data, hasImage: !!plan.imageMime, updatedAt: plan.updatedAt.toISOString() };
  });

  app.put<{ Body: Record<string, unknown> }>("/api/me/plan", { bodyLimit: 512 * 1024 }, async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const data = cleanPlan(req.body?.plan);
    if (!data) return reply.code(400).send({ error: "bad_request" });
    await prisma.floorPlan.upsert({
      where: { userId: user.id },
      create: { userId: user.id, data },
      update: { data },
    });
    return { ok: true };
  });

  app.delete("/api/me/plan", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    await prisma.floorPlan.deleteMany({ where: { userId: user.id } });
    return { ok: true };
  });

  app.get("/api/me/plan/image", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    const plan = await prisma.floorPlan.findUnique({
      where: { userId: user.id },
      select: { image: true, imageMime: true },
    });
    if (!plan?.image || !plan.imageMime) return reply.code(404).send({ error: "not_found" });
    reply.header("Cache-Control", "private, no-cache");
    return reply.type(plan.imageMime).send(Buffer.from(plan.image));
  });

  /** { data: base64 } of a JPEG, PNG or WebP drawing. The plan itself must be saved first. */
  app.put<{ Body: Record<string, unknown> }>(
    "/api/me/plan/image",
    { bodyLimit: 5 * 1024 * 1024 },
    async (req, reply) => {
      const user = await requireUser(req, reply);
      if (!user) return reply;
      const raw = req.body?.data;
      if (typeof raw !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) {
        return reply.code(400).send({ error: "invalid_image" });
      }
      const image = Buffer.from(raw, "base64");
      const imageMime = imageType(image);
      if (!imageMime) return reply.code(400).send({ error: "invalid_image" });
      if (image.length > MAX_IMAGE_BYTES) return reply.code(400).send({ error: "image_too_large" });
      const { count } = await prisma.floorPlan.updateMany({ where: { userId: user.id }, data: { image, imageMime } });
      if (!count) return reply.code(404).send({ error: "not_found" });
      return { ok: true };
    },
  );

  app.delete("/api/me/plan/image", async (req, reply) => {
    const user = await requireUser(req, reply);
    if (!user) return reply;
    await prisma.floorPlan.updateMany({ where: { userId: user.id }, data: { image: null, imageMime: null } });
    return { ok: true };
  });
}
