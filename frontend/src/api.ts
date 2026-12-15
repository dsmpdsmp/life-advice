import type { Lang } from "./i18n";
import { SERVER } from "./native";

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
};

async function get<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") q.set(k, String(v));
  const res = await fetch(`${SERVER}/api${path}?${q}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

type List = { items: GuideSummary[]; total: number };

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
    throw new ApiError(0, "network");
  }
  const json = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.error ?? "server_error", json?.retryAfter, json?.field);
  return json as T;
}

export const api = {
  categories: (lang: Lang) => get<Category[]>("/categories", { lang }),
  guides: (lang: Lang, opts: { category?: string; q?: string; sort?: "popular"; limit?: number } = {}) =>
    get<List>("/guides", { lang, ...opts }),
  guidesByIds: (lang: Lang, ids: number[]) =>
    ids.length ? get<List>("/guides", { lang, ids: ids.join(","), limit: ids.length }) : Promise.resolve({ items: [], total: 0 }),
  guide: (lang: Lang, id: number) => get<Guide>(`/guides/${id}`, { lang }),
  /** Counts a view for popularity; failures don't matter to the reader. */
  view: (id: number) => send("POST", `/guides/${id}/view`).catch(() => undefined),
};
