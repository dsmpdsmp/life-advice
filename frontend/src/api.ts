import type { Lang } from "./i18n";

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
  const res = await fetch(`/api${path}?${q}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

type List = { items: GuideSummary[]; total: number };

export const api = {
  categories: (lang: Lang) => get<Category[]>("/categories", { lang }),
  guides: (lang: Lang, opts: { category?: string; q?: string; sort?: "popular"; limit?: number } = {}) =>
    get<List>("/guides", { lang, ...opts }),
  guidesByIds: (lang: Lang, ids: number[]) =>
    ids.length ? get<List>("/guides", { lang, ids: ids.join(","), limit: ids.length }) : Promise.resolve({ items: [], total: 0 }),
  guide: (lang: Lang, id: number) => get<Guide>(`/guides/${id}`, { lang }),
  /** Counts a view for popularity; failures don't matter to the reader. */
  view: (id: number) => fetch(`/api/guides/${id}/view`, { method: "POST" }).catch(() => undefined),
};
