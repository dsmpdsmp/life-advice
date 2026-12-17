import { useEffect, useId, useState } from "react";
import type { FormEvent, TextareaHTMLAttributes } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useLoad } from "../../hooks";
import { LANGS, LANG_LABELS, useI18n, type Lang } from "../../i18n";
import { useAdminT } from "../../i18n-admin";
import { Button, Field, FormError, Notice } from "../../components/form";
import { ErrorNote, SkeletonRows } from "../../components/ui";
import { admin, categoryName, type AdminGuide } from "./data";
import { StepImages } from "./StepImages";
import { useFeaturesT } from "../../i18n-features";

type Text = { title: string; summary: string; warning: string; tools: string; steps: string };
const emptyText: Text = { title: "", summary: "", warning: "", tools: "", steps: "" };
const emptyTexts = () => Object.fromEntries(LANGS.map((l) => [l, emptyText])) as Record<Lang, Text>;
const countLines = (s: string) => s.split("\n").filter((l) => l.trim()).length;
const isFilled = (t: Text) => Object.values(t).some((v) => v.trim());

function Area({ label, hint, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm">
        {label}
        {hint && <span className="text-muted"> · {hint}</span>}
      </label>
      <textarea
        id={id}
        className="w-full rounded-lg border border-line bg-bg px-3.5 py-2.5 text-base leading-relaxed placeholder:text-muted focus:border-fg focus:outline-none"
        {...props}
      />
    </div>
  );
}

const select = "h-11 w-full rounded-lg border border-line bg-bg px-3 text-base focus:border-fg focus:outline-none";

export function GuideEditPage() {
  const params = useParams();
  const id = params.id === "new" ? null : Number(params.id);
  const { lang, t } = useI18n();
  const { d, errorText } = useAdminT();
  const fi = useFeaturesT().images;
  const navigate = useNavigate();
  const cats = useLoad(() => admin.categories(), []);
  const existing = useLoad<AdminGuide | null>(() => (id ? admin.guide(id) : Promise.resolve(null)), [id]);

  const [categoryId, setCategoryId] = useState("");
  const [difficulty, setDifficulty] = useState("1");
  const [minutes, setMinutes] = useState("15");
  const [hidden, setHidden] = useState(true);
  const [texts, setTexts] = useState<Record<Lang, Text>>(emptyTexts);
  const [tab, setTab] = useState<Lang>("ru");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  /** The saved Russian steps: pictures are attached to them */
  const [savedSteps, setSavedSteps] = useState<string[] | null>(null);

  // Fill the form once the guide (or, for a new one, the sections) has loaded
  useEffect(() => {
    const g = existing.data;
    if (g) {
      setCategoryId(String(g.categoryId));
      setDifficulty(String(g.difficulty));
      setMinutes(String(g.minutes));
      setHidden(g.hidden);
      const next = emptyTexts();
      for (const l of LANGS) {
        const x = g.translations[l];
        if (x) next[l] = { title: x.title, summary: x.summary, warning: x.warning ?? "", tools: x.tools.join("\n"), steps: x.steps.join("\n") };
      }
      setTexts(next);
      setSavedSteps(g.translations.ru?.steps ?? null);
    } else if (!id && cats.data?.items[0]) {
      setCategoryId((c) => c || String(cats.data!.items[0].id));
    }
  }, [existing.data, cats.data, id]);

  if (existing.error || cats.error) return <ErrorNote />;
  if ((id && !existing.data) || !cats.data) return <SkeletonRows />;

  const stepCounts = LANGS.filter((l) => isFilled(texts[l])).map((l) => countLines(texts[l].steps));
  const mismatch = new Set(stepCounts).size > 1;
  const cur = texts[tab];
  const set = (field: keyof Text, value: string) => {
    setTexts((all) => ({ ...all, [tab]: { ...all[tab], [field]: value } }));
    setNotice("");
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const body = {
      categoryId: Number(categoryId),
      difficulty: Number(difficulty),
      minutes: Number(minutes),
      hidden,
      translations: Object.fromEntries(
        LANGS.filter((l) => isFilled(texts[l])).map((l) => [
          l,
          {
            title: texts[l].title,
            summary: texts[l].summary,
            warning: texts[l].warning || null,
            tools: texts[l].tools.split("\n"),
            steps: texts[l].steps.split("\n"),
          },
        ]),
      ),
    };
    try {
      if (id) {
        await admin.updateGuide(id, body);
        setNotice(d.saved);
        // The server keeps non-empty lines, as countLines does
        setSavedSteps(texts.ru.steps.split("\n").map((l) => l.trim()).filter(Boolean));
      } else {
        const r = await admin.createGuide(body);
        navigate(`/admin/guides/${r.id}`, { replace: true });
      }
    } catch (err) {
      setError(errorText(err, String(err)));
    }
    setBusy(false);
  }

  return (
    <>
      <form onSubmit={submit} className="max-w-2xl">
      <Link to="/admin/guides" className="text-sm text-muted hover:text-fg">
        {d.back}
      </Link>
      <h2 className="mt-3 text-xl font-semibold tracking-tight">{id ? d.editGuide : d.createGuide}</h2>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label className="mb-1.5 block text-sm" htmlFor="g-cat">
            {d.category}
          </label>
          <select id="g-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={select} required>
            {cats.data.items.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c, lang)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-sm" htmlFor="g-diff">
            {d.difficulty}
          </label>
          <select id="g-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className={select}>
            {t.difficulty.map((label, i) => (
              <option key={label} value={i + 1}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <Field
          label={d.minutes}
          type="number"
          min={1}
          max={1440}
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
          required
        />
        <label className="flex items-center gap-2.5 self-end pb-3 text-sm">
          <input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="size-4 accent-fg" />
          {d.hiddenCheckbox}
        </label>
      </div>
      <p className="mt-2 text-sm text-muted">{d.hiddenHint}</p>

      {/* One set of texts per language */}
      <div className="mt-10">
        <p className="mb-2 text-sm text-muted">{d.language}</p>
        <div role="tablist" className="flex gap-6 border-b border-line">
          {LANGS.map((l) => {
            const filled = isFilled(texts[l]);
            return (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={tab === l}
                onClick={() => setTab(l)}
                className={`-mb-px border-b-2 pb-2.5 text-sm transition-colors ${
                  tab === l ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg"
                }`}
              >
                {LANG_LABELS[l].short}
                <span className="ml-1.5 text-xs text-muted tabular-nums">
                  {filled ? d.stepsCount(countLines(texts[l].steps)) : d.langEmpty}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-muted">
          {LANG_LABELS[tab].name} · {tab === "ru" ? d.langRequired : d.langOptional}
        </p>

        <div className="mt-5 space-y-5" role="tabpanel">
          <Field label={d.fTitle} value={cur.title} onChange={(e) => set("title", e.target.value)} maxLength={200} lang={tab} />
          <Area label={d.fSummary} value={cur.summary} onChange={(e) => set("summary", e.target.value)} rows={2} maxLength={1000} lang={tab} />
          <Area label={d.fWarning} value={cur.warning} onChange={(e) => set("warning", e.target.value)} rows={2} maxLength={1000} lang={tab} />
          <Area label={d.fTools} hint={d.oneLine} value={cur.tools} onChange={(e) => set("tools", e.target.value)} rows={4} lang={tab} />
          <Area
            label={d.fSteps}
            hint={`${d.oneLine} · ${d.stepsCount(countLines(cur.steps))}`}
            value={cur.steps}
            onChange={(e) => set("steps", e.target.value)}
            rows={10}
            lang={tab}
          />
        </div>
      </div>

      {mismatch && <p className="mt-6 border-l-2 border-warn pl-4 text-sm leading-relaxed">{d.stepsMismatch}</p>}

      <div className="mt-8 space-y-3">
        <FormError>{error}</FormError>
        <Notice>{notice}</Notice>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button busy={busy} disabled={mismatch}>
            {d.save}
          </Button>
          {id && !hidden && (
            <Link to={`/guides/${id}`} className="text-sm text-muted hover:text-fg">
              {d.view}
            </Link>
          )}
        </div>
      </div>
      </form>

      {existing.data && savedSteps ? (
        <StepImages
          // Saving fewer steps drops the pictures of the removed ones, so the list starts over
          key={savedSteps.length}
          guideId={existing.data.id}
          steps={savedSteps}
          initial={(existing.data.images ?? []).filter((img) => img.step < savedSteps.length)}
        />
      ) : (
        <p className="mt-14 max-w-2xl text-sm text-muted">{fi.saveFirst}</p>
      )}
    </>
  );
}
