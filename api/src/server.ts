import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import { prisma } from "./db.js";
import { guideRoutes } from "./routes/guides.js";
import { authRoutes } from "./routes/auth.js";
import { accountRoutes } from "./routes/account.js";
import { adminRoutes } from "./routes/admin.js";
import { priceRoutes } from "./routes/prices.js";
import { planRoutes } from "./routes/plan.js";
import { ogRoutes } from "./routes/og.js";
import { deliveryStatus } from "./notify/deliver.js";

// Requests arrive through proxies, so the client IP (used for rate limits) is taken from
// X-Forwarded-For, trusting only as many hops as there really are proxies: 1 for nginx,
// 2 with Cloudflare Tunnel in front. Trusting the whole header would let anyone fake their IP.
const trustedHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
const app = Fastify({
  logger: true,
  trustProxy: (_address: string, hop: number) => hop < trustedHops,
  bodyLimit: 64 * 1024,
  // JSON with "__proto__" or "constructor.prototype" keys is rejected (prototype pollution)
  onProtoPoisoning: "error",
  onConstructorPoisoning: "error",
});

await app.register(cors, {
  origin: process.env.CORS_ORIGIN?.split(",") ?? false,
  credentials: true,
});
await app.register(cookie);
// Limits are set per route (login, register, codes); browsing guides is unlimited.
await app.register(rateLimit, {
  global: false,
  errorResponseBuilder: (_req, ctx) => ({
    statusCode: ctx.statusCode,
    error: "rate_limited",
    retryAfter: Math.ceil(ctx.ttl / 1000),
  }),
});

// CSRF protection: a form on another site can only send form or text bodies without a
// CORS preflight, so every state-changing API request must be JSON.
app.addHook("onRequest", async (req, reply) => {
  if (!req.url.startsWith("/api/") || ["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  if (!req.headers["content-type"]?.startsWith("application/json")) {
    return reply.code(415).send({ error: "json_required" });
  }
});

// Every API response: no MIME sniffing, never framed, nothing cached by shared proxies.
app.addHook("onSend", async (req, reply) => {
  if (!req.url.startsWith("/api/")) return;
  reply.header("X-Content-Type-Options", "nosniff");
  reply.header("X-Frame-Options", "DENY");
  reply.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  if (!reply.hasHeader("Cache-Control")) reply.header("Cache-Control", "no-store");
});

// Input shape, before any route runs:
// - a repeated query parameter (?q=a&q=b) arrives as an array; only the first value is kept,
//   so every route sees plain strings;
// - a JSON body must be an object, not an array, string or null.
app.addHook("preValidation", async (req, reply) => {
  const query = req.query as Record<string, unknown> | undefined;
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (Array.isArray(value)) query[key] = value[0];
    }
  }
  if (req.body !== undefined && (typeof req.body !== "object" || req.body === null || Array.isArray(req.body))) {
    return reply.code(400).send({ error: "bad_request" });
  }
});

// Errors always look like { error: "key" } so the site can show them in the right language.
app.setErrorHandler((err: { statusCode?: number; error?: string; retryAfter?: number; validation?: unknown }, req, reply) => {
  const status = err.statusCode ?? 500;
  if (status >= 500) req.log.error(err);
  const key = err.error === "rate_limited" ? "rate_limited" : status >= 500 ? "server_error" : "bad_request";
  return reply.code(status).send({ error: key, ...(err.retryAfter ? { retryAfter: err.retryAfter } : {}) });
});

await app.register(guideRoutes);
await app.register(authRoutes);
await app.register(accountRoutes);
await app.register(adminRoutes);
await app.register(priceRoutes);
await app.register(planRoutes);
await app.register(ogRoutes);

if (!deliveryStatus.email) app.log.warn("SMTP_HOST is not set: email codes are written to this log");
if (!deliveryStatus.sms) app.log.warn("SMS provider is not set: SMS codes are written to this log");

const port = Number(process.env.PORT) || 3000;
await app.listen({ port, host: "0.0.0.0" });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, async () => {
    await app.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}
