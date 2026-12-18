import type { Lang } from "./i18n";
import type { PriceData } from "./prices";
import { SERVER } from "./native";
import { cacheGet, cachePut, cacheScan, noteNetwork } from "./offline";

export type Category = { slug: string; name: string; count: number };

/** What a list row needs. */
export type GuideSummary = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  difficulty: number;
  minutes: number;
  category: { slug: string; name: string };
};

export type Guide = GuideSummary & {
  warning: string | null;
  tools: string[];
  steps: string[];
  /** Pictures of steps: one at most per step */
  images?: { id: number; step: number }[];
};

export const imageUrl = (id: number) => `${SERVER}/api/images/${id}`;

type List = { items: GuideSummary[]; total: number };

/** Thrown when there's no connection and no saved copy to show instead. */
class OfflineError extends Error {}

/**
 * Reads from the API. Guides and sections are kept for offline use (offline.ts); without a
 * connection the saved copy is returned instead, and searches run over the saved guides.
 */
async function get<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  q.sort();
  const key = `${path}?${q}`;
  // Search results and the "search found nothing" note aren't worth keeping
  const keep = !q.has("q");
  let res: Response;
  try {
    res = await fetch(`${SERVER}/api${path}?${q}`);
  } catch {
    noteNetwork(false);
    const saved = keep ? await cacheGet(key) : undefined;
    if (saved) return saved.data as T;
    const fallback = await offlineAnswer(path, q);
    if (fallback) return fallback as T;
    throw new OfflineError("offline");
  }
  noteNetwork(true);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const data = (await res.json()) as T;
  if (keep) void cachePut(key, data);
  return data;
}

const DETAIL = /^\/guides\/(\d+)\?lang=([a-z]+)$/;

/** Saved full guides in one language. */
async function savedGuides(lang: string): Promise<Guide[]> {
  const rows = await cacheScan("/guides/");
  return rows.flatMap(({ key, entry }) => {
    const m = DETAIL.exec(key);
    return m && m[2] === lang ? [entry.data as Guide] : [];
  });
}

const fold = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/ґ/g, "г").replace(/['’ʼ]/g, "");
const toSummary = ({ id, slug, title, summary, difficulty, minutes, category }: Guide): GuideSummary => ({
  id, slug, title, summary, difficulty, minutes, category,
});

/** Lists that can be put together from saved guides: by ids (saved list) or a search. */
async function offlineAnswer(path: string, q: URLSearchParams): Promise<List | null> {
  if (path !== "/guides") return null;
  const guides = await savedGuides(q.get("lang") ?? "ru");
  if (q.has("ids")) {
    const ids = q.get("ids")!.split(",").map(Number);
    const items = ids.flatMap((id) => guides.filter((g) => g.id === id).map(toSummary));
    return { items, total: items.length };
  }
  if (q.has("q")) {
    const words = fold(q.get("q")!).split(/\s+/).filter((w) => w.length > 1);
    if (!words.length) return { items: [], total: 0 };
    const scored = guides.flatMap((g) => {
      const title = fold(g.title);
      const body = fold([g.summary, g.category.name, ...g.tools, ...g.steps].join(" "));
      // Each word, or its first 5 letters to roughly allow other endings, must be somewhere
      const stems = words.map((w) => (w.length > 5 ? w.slice(0, 5) : w));
      if (!stems.every((w) => title.includes(w) || body.includes(w))) return [];
      return [{ g, score: stems.filter((w) => title.includes(w)).length }];
    });
    scored.sort((a, b) => b.score - a.score);
    const items = scored.map((x) => toSummary(x.g));
    return { items, total: items.length };
  }
  if (q.has("category")) {
    const items = guides.filter((g) => g.category.slug === q.get("category")).map(toSummary);
    return items.length ? { items, total: items.length } : null;
  }
  return null;
}

/** An API answer like { error: "wrong_password" }; the key picks a localized message. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public key: string,
    public retryAfter?: number,
    /** For form errors: which field, e.g. "ru.title". */
    public field?: string,
  ) {
    super(key);
  }
}

/**
 * Requests that change something. They are always JSON (the server refuses anything else,
 * which keeps other sites from submitting forms to it) and carry the session cookie.
 */
export async function send<T>(method: "POST" | "PUT" | "PATCH" | "DELETE" | "GET", path: string, body: unknown = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SERVER}/api${path}`, {
      method,
      credentials: "same-origin",
      headers: method === "GET" ? {} : { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body),
    });
  } catch {
    noteNetwork(false);
    throw new ApiError(0, "network");
  }
  noteNetwork(true);
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.error ?? "server_error", json?.retryAfter, json?.field);
  return json as T;
}

export const api = {
  categories: (lang: Lang) => get<Category[]>("/categories", { lang }),
  guides: (lang: Lang, opts: { category?: string; q?: string; sort?: "popular"; limit?: number; log?: boolean } = {}) =>
    get<List>("/guides", { lang, ...opts, log: opts.log ? 1 : undefined }),
  guidesByIds: (lang: Lang, ids: number[]) =>
    ids.length ? get<List>("/guides", { lang, ids: ids.join(","), limit: ids.length }) : Promise.resolve({ items: [], total: 0 }),
  guide: (lang: Lang, id: number) => get<Guide>(`/guides/${id}`, { lang }),
  /** Material prices by region (prices.ts) */
  prices: () => get<PriceData>("/prices", {}),
  /** Counts a view for popularity; failures don't matter to the reader. */
  view: (id: number) => send("POST", `/guides/${id}/view`).catch(() => undefined),
};
