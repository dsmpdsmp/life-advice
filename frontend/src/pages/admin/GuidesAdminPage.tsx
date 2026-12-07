import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useLoad } from "../../hooks";
import { LANGS, LANG_LABELS, useI18n } from "../../i18n";
import { useAdminT } from "../../i18n-admin";
import { ErrorNote, SkeletonRows } from "../../components/ui";
import { FormError, TextButton } from "../../components/form";
import { admin, categoryName, type AdminGuideRow } from "./data";

const control =
  "h-10 rounded-lg border border-line bg-bg px-3 text-sm focus:border-fg focus:outline-none";

export function GuidesAdminPage() {
  const { lang } = useI18n();
  const { d, errorText } = useAdminT();
  const [reload, setReload] = useState(0);
  const guides = useLoad(() => admin.guides(lang), [lang, reload]);
  const cats = useLoad(() => admin.categories(), []);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState<"" | "visible" | "hidden">("");
  const [error, setError] = useState("");
  // Rows changed here before the list reloads
  const [patched, setPatched] = useState<Record<number, Partial<AdminGuideRow> | null>>({});

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (guides.data?.items ?? [])
      .filter((g) => patched[g.id] !== null)
      .map((g) => ({ ...g, ...patched[g.id] }))
      .filter((g) => !needle || g.title.toLowerCase().includes(needle))
      .filter((g) => !cat || g.categoryId === Number(cat))
      .filter((g) => !status || (status === "hidden") === g.hidden);
  }, [guides.data, patched, q, cat, status]);

  async function toggleHidden(g: AdminGuideRow) {
    setError("");
    try {
      await admin.setHidden(g.id, !g.hidden);
      setPatched((p) => ({ ...p, [g.id]: { ...p[g.id], hidden: !g.hidden } }));
    } catch (err) {
      setError(errorText(err, String(err)));
    }
  }

  async function remove(g: AdminGuideRow) {
    if (!window.confirm(d.confirmDeleteGuide(g.title))) return;
    setError("");
    try {
      await admin.deleteGuide(g.id);
      setPatched((p) => ({ ...p, [g.id]: null }));
    } catch (err) {
      setError(errorText(err, String(err)));
      setReload((n) => n + 1);
    }
  }

  if (guides.error || cats.error) return <ErrorNote />;
  const categories = cats.data?.items ?? [];

  return (
    <div>
      {/* Filters in one row above the list */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={d.search}
          aria-label={d.search}
          className={`${control} min-w-0 flex-1 basis-48`}
        />
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={d.colCategory} className={control}>
          <option value="">{d.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {categoryName(c, lang)}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          aria-label={d.hidden}
          className={control}
        >
          <option value="">{d.allStatuses}</option>
          <option value="visible">{d.visible}</option>
          <option value="hidden">{d.hidden}</option>
        </select>
        <Link
          to="/admin/guides/new"
          className="inline-flex h-10 items-center rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90"
        >
          {d.newGuide}
        </Link>
      </div>

      <div className="mt-4">
        <FormError>{error}</FormError>
      </div>

      {!guides.data ? (
        <div className="mt-6">
          <SkeletonRows />
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-6 text-muted">{d.noGuides}</p>
      ) : (
        <ul className="mt-4 border-t border-line">
          <li className="hidden gap-4 py-2 text-xs text-muted md:flex" aria-hidden>
            <span className="flex-1">{d.colTitle}</span>
            <span className="w-28">{d.colLanguages}</span>
            <span className="w-20 text-right">{d.colViews}</span>
            <span className="w-14 text-right">{d.colSaves}</span>
            <span className="w-44" />
          </li>
          {rows.map((g) => {
            const c = categories.find((x) => x.id === g.categoryId);
            return (
              <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line py-3 md:flex-nowrap">
                <div className="min-w-0 flex-1 basis-full md:basis-auto">
                  <Link
                    to={`/admin/guides/${g.id}`}
                    className={`hover:underline hover:underline-offset-4 ${g.hidden ? "text-muted" : ""}`}
                  >
                    {g.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {categoryName(c, lang)}
                    {g.hidden && <span className="text-warn"> · {d.hiddenMark}</span>}
                  </p>
                </div>
                <span className="flex w-28 gap-1.5 text-xs" aria-label={d.colLanguages}>
                  {LANGS.map((l) => (
                    <span key={l} className={g.locales.includes(l) ? "text-fg" : "text-line line-through"}>
                      {LANG_LABELS[l].short}
                    </span>
                  ))}
                </span>
                <span className="w-20 text-right text-sm text-muted tabular-nums md:text-fg">{g.views}</span>
                <span className="w-14 text-right text-sm text-muted tabular-nums md:text-fg">{g.saves}</span>
                <span className="flex w-44 justify-end gap-4 text-muted">
                  <TextButton onClick={() => toggleHidden(g)}>{g.hidden ? d.show : d.hide}</TextButton>
                  <TextButton onClick={() => remove(g)}>{d.delete}</TextButton>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
