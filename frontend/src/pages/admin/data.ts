import { send } from "../../api";
import type { Lang } from "../../i18n";
import type { User } from "../../auth";

export type AdminGuideRow = {
  id: number;
  title: string;
  categoryId: number;
  difficulty: number;
  minutes: number;
  views: number;
  saves: number;
  hidden: boolean;
  locales: string[];
  updatedAt: string;
};

export type GuideText = { title: string; summary: string; warning: string | null; tools: string[]; steps: string[] };

export type AdminGuide = {
  id: number;
  categoryId: number;
  difficulty: number;
  minutes: number;
  hidden: boolean;
  views: number;
  translations: Partial<Record<Lang, GuideText>>;
  /** Step pictures: one at most per step */
  images?: GuideImage[];
};

export type GuideImage = { id: number; step: number };

export type FeedbackRow = {
  id: number;
  guideId: number;
  title: string;
  helpful: boolean;
  comment: string;
  locale: string;
  createdAt: string;
};

export type AdminCategory = { id: number; slug: string; names: Partial<Record<Lang, string>>; guides: number };

export type AdminUser = User & { blocked: boolean; saved: number; inProgress: number };

export type Stats = {
  users: { total: number; verified: number; admins: number; blocked: number; new7: number; new30: number };
  guides: { total: number; hidden: number; views: number; saves: number; inProgress: number };
  signups: { day: string; count: number }[];
  topViewed: { id: number; title: string; count: number; hidden?: boolean }[];
  topSaved: { id: number; title: string; count: number }[];
  feedback: { yes: number; no: number; worst: { id: number; title: string; no: number; yes: number }[] };
  searchMisses: { id: number; query: string; locale: string; count: number; lastAt: string }[];
};

export const admin = {
  stats: (lang: Lang) => send<Stats>("GET", `/admin/stats?lang=${lang}`),
  guides: (lang: Lang) => send<{ items: AdminGuideRow[] }>("GET", `/admin/guides?lang=${lang}`),
  guide: (id: number) => send<AdminGuide>("GET", `/admin/guides/${id}`),
  createGuide: (g: Omit<AdminGuide, "id" | "views">) => send<{ id: number }>("POST", "/admin/guides", g),
  updateGuide: (id: number, g: Omit<AdminGuide, "id" | "views">) => send<{ id: number }>("PUT", `/admin/guides/${id}`, g),
  /** data: the picture as base64, without the "data:" prefix */
  uploadImage: (id: number, step: number, data: string) =>
    send<GuideImage>("PUT", `/admin/guides/${id}/images/${step}`, { data }),
  deleteImage: (id: number, step: number) => send("DELETE", `/admin/guides/${id}/images/${step}`),
  feedback: (lang: Lang, offset: number) =>
    send<{ items: FeedbackRow[]; total: number }>("GET", `/admin/feedback?lang=${lang}&offset=${offset}`),
  deleteFeedback: (id: number) => send("DELETE", `/admin/feedback/${id}`),
  deleteSearchMiss: (id: number) => send("DELETE", `/admin/search-misses/${id}`),
  setHidden: (id: number, hidden: boolean) => send("PATCH", `/admin/guides/${id}`, { hidden }),
  deleteGuide: (id: number) => send("DELETE", `/admin/guides/${id}`),
  categories: () => send<{ items: AdminCategory[] }>("GET", "/admin/categories"),
  createCategory: (c: { slug: string; names: Partial<Record<Lang, string>> }) =>
    send<{ id: number }>("POST", "/admin/categories", c),
  updateCategory: (id: number, c: { slug: string; names: Partial<Record<Lang, string>> }) =>
    send("PUT", `/admin/categories/${id}`, c),
  deleteCategory: (id: number) => send("DELETE", `/admin/categories/${id}`),
  users: (q: string, offset: number) =>
    send<{ items: AdminUser[]; total: number }>("GET", `/admin/users?q=${encodeURIComponent(q)}&offset=${offset}`),
  updateUser: (id: number, data: { role?: "admin" | "user"; blocked?: boolean }) =>
    send<{ user: AdminUser }>("PATCH", `/admin/users/${id}`, data),
  deleteUser: (id: number) => send("DELETE", `/admin/users/${id}`),
};

/** Category name in the site's language, falling back to Russian, then the address. */
export const categoryName = (c: AdminCategory | undefined, lang: Lang) => (c ? (c.names[lang] ?? c.names.ru ?? c.slug) : "—");
