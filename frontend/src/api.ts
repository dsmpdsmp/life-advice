export type Category = { slug: string; name: string; count: number };

/** What a list row needs. */
export type GuideSummary = {
  id: number;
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

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  categories: () => get<Category[]>("/categories"),
  guides: (opts: { category?: string; q?: string; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (opts.category) q.set("category", opts.category);
    if (opts.q) q.set("q", opts.q);
    if (opts.limit) q.set("limit", String(opts.limit));
    return get<{ items: GuideSummary[]; total: number }>(`/guides?${q}`);
  },
  guide: (id: number) => get<Guide>(`/guides/${id}`),
};
