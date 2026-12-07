export type Category = { slug: string; name: string; count: number };

export type Advice = {
  id: number;
  text: string;
  details: string | null;
  createdAt: string;
  category: { slug: string; name: string };
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  categories: () => get<Category[]>("/categories"),
  today: () => get<Advice>("/advice/today"),
  random: (opts: { category?: string; exclude?: number } = {}) => {
    const q = new URLSearchParams();
    if (opts.category) q.set("category", opts.category);
    if (opts.exclude) q.set("exclude", String(opts.exclude));
    return get<Advice>(`/advice/random?${q}`);
  },
  list: (opts: { category?: string; limit?: number } = {}) => {
    const q = new URLSearchParams();
    if (opts.category) q.set("category", opts.category);
    if (opts.limit) q.set("limit", String(opts.limit));
    return get<{ items: Advice[]; total: number }>(`/advice?${q}`);
  },
  byId: (id: number) => get<Advice>(`/advice/${id}`),
};
