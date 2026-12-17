import { useState } from "react";
import type { FormEvent } from "react";
import { useLoad } from "../../hooks";
import { LANGS, LANG_LABELS, useI18n, type Lang } from "../../i18n";
import { useAdminT } from "../../i18n-admin";
import { Button, Field, FormError, TextButton } from "../../components/form";
import { ErrorNote, SkeletonRows } from "../../components/ui";
import { admin, categoryName, type AdminCategory } from "./data";

type Draft = { slug: string; names: Record<Lang, string> };
const toDraft = (c?: AdminCategory): Draft => ({
  slug: c?.slug ?? "",
  names: Object.fromEntries(LANGS.map((l) => [l, c?.names[l] ?? ""])) as Record<Lang, string>,
});

function CategoryForm({ initial, onSave, onCancel }: { initial?: AdminCategory; onSave: (d: Draft) => Promise<void>; onCancel: () => void }) {
  const { d, errorText } = useAdminT();
  const [draft, setDraft] = useState(toDraft(initial));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave(draft);
    } catch (err) {
      setError(errorText(err, String(err)));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 py-4">
      <Field
        label={d.slug}
        hint={d.slugHint}
        value={draft.slug}
        onChange={(e) => setDraft({ ...draft, slug: e.target.value.toLowerCase() })}
        pattern="[a-z0-9]+(-[a-z0-9]+)*"
        maxLength={60}
        required
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {LANGS.map((l) => (
          <Field
            key={l}
            label={d.nameIn(LANG_LABELS[l].short)}
            value={draft.names[l]}
            onChange={(e) => setDraft({ ...draft, names: { ...draft.names, [l]: e.target.value } })}
            required={l === "ru"}
            maxLength={100}
            lang={l}
          />
        ))}
      </div>
      <FormError>{error}</FormError>
      <div className="flex items-center gap-5">
        <Button busy={busy}>{initial ? d.save : d.add}</Button>
        <TextButton onClick={onCancel} className="text-muted">
          {d.cancel}
        </TextButton>
      </div>
    </form>
  );
}

export function CategoriesAdminPage() {
  const { lang } = useI18n();
  const { d, errorText } = useAdminT();
  const [reload, setReload] = useState(0);
  const cats = useLoad(() => admin.categories(), [reload]);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [error, setError] = useState("");
  const refresh = () => {
    setEditing(null);
    setReload((n) => n + 1);
  };

  async function remove(c: AdminCategory) {
    if (!window.confirm(d.confirmDeleteCategory(categoryName(c, lang)))) return;
    setError("");
    try {
      await admin.deleteCategory(c.id);
      refresh();
    } catch (err) {
      setError(errorText(err, String(err)));
    }
  }

  if (cats.error) return <ErrorNote />;
  if (!cats.data) return <SkeletonRows />;

  return (
    <div className="max-w-2xl">
      {editing === "new" ? (
        <div className="border-b border-line">
          <h2 className="text-sm text-muted">{d.newCategory}</h2>
          <CategoryForm onSave={async (x) => { await admin.createCategory(x); refresh(); }} onCancel={() => setEditing(null)} />
        </div>
      ) : (
        <Button type="button" onClick={() => setEditing("new")}>
          {d.newCategory}
        </Button>
      )}
      <div className="mt-4">
        <FormError>{error}</FormError>
      </div>

      <ul className="mt-4 border-t border-line">
        {cats.data.items.map((c) => (
          <li key={c.id} className="border-b border-line">
            {editing === c.id ? (
              <CategoryForm
                initial={c}
                onSave={async (x) => { await admin.updateCategory(c.id, x); refresh(); }}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-4">
                <div className="min-w-0">
                  <p>{categoryName(c, lang)}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    /topics/{c.slug} · {d.guidesIn(c.guides)} ·{" "}
                    {LANGS.map((l) => (
                      <span key={l} className={c.names[l] ? "" : "text-line line-through"}>
                        {LANG_LABELS[l].short}{" "}
                      </span>
                    ))}
                  </p>
                </div>
                <div className="flex gap-4 text-muted">
                  <TextButton onClick={() => setEditing(c.id)}>{d.edit}</TextButton>
                  <TextButton onClick={() => remove(c)}>{d.delete}</TextButton>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
