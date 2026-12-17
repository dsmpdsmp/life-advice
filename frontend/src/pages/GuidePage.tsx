import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { api, send } from "../api";
import { pageUrl } from "../native";
import { useAuth } from "../auth";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { useDisclaimer } from "../i18n-disclaimer";
import { useSaved } from "../saved";
import { BookmarkIcon } from "../components/icons";
import { RenovationStageBar } from "../components/RenovationStageBar";
import { RENOVATION } from "../renovation";
import { Skeleton, SkeletonRows } from "../components/ui";
import { NotFoundPage } from "./NotFoundPage";

export function GuidePage() {
  const id = Number(useParams().id);
  const { lang, t, duration } = useI18n();
  const dc = useDisclaimer();
  const guide = useLoad(() => api.guide(lang, id), [id, lang]);
  const { isSaved, toggle } = useSaved();
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [done, setDone] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);
  /** Saves run one after another, so quick taps reach the server in order. */
  const saving = useRef<Promise<unknown>>(Promise.resolve());

  // Moving to another guide: signed in, load the ticked steps from the account;
  // otherwise start clean. Switching the language keeps them.
  useEffect(() => {
    setDone(new Set());
    if (userId === null) return;
    let active = true;
    send<{ done: number[] }>("GET", `/me/progress/${id}`)
      .then((r) => active && setDone(new Set(r.done)))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id, userId]);

  // Count one view per guide per browser session, so reloads don't inflate popularity
  useEffect(() => {
    if (!guide.data || guide.data.id !== id) return;
    const key = `life-advice:viewed:${id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    api.view(id);
  }, [guide.data, id]);

  if (guide.error) return <NotFoundPage />;
  if (!guide.data || guide.loading) {
    return (
      <div>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-4 h-9 w-3/4" />
        <div className="mt-10">
          <SkeletonRows />
        </div>
      </div>
    );
  }

  const g = guide.data;
  const saved = isSaved(g.id);

  function toggleStep(i: number) {
    const next = new Set(done);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setDone(next);
    if (userId !== null) {
      const body = { done: [...next] };
      saving.current = saving.current.then(() => send("PUT", `/me/progress/${id}`, body).catch(() => undefined));
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt(t.linkPrompt, pageUrl());
    }
  }

  return (
    <article>
      <Link to={`/topics/${g.category.slug}`} className="text-sm text-muted hover:text-fg">
        {g.category.name}
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{g.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{g.summary}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <span className="text-muted">
          {t.difficulty[g.difficulty - 1] ?? t.difficulty[0]} · {duration(g.minutes)}
        </span>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => toggle(g.id)}
            aria-pressed={saved}
            className="inline-flex items-center gap-1.5 hover:underline hover:underline-offset-4"
          >
            {/* key replays the little pop each time the bookmark is toggled */}
            <BookmarkIcon key={String(saved)} className={`size-4 ${saved ? "animate-tick" : ""}`} filled={saved} />
            {saved ? t.saved : t.save}
          </button>
          <button type="button" onClick={copyLink} className="hover:underline hover:underline-offset-4">
            {copied ? t.linkCopied : t.copyLink}
          </button>
        </div>
      </div>

      {g.warning && (
        <aside className="mt-10 border-l-2 border-warn pl-4">
          <p className="text-sm font-medium text-warn">{t.important}</p>
          <p className="mt-1 leading-relaxed">{g.warning}</p>
        </aside>
      )}

      {g.tools.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-sm text-muted">{t.tools}</h2>
          <ul className="space-y-1.5">
            {g.tools.map((t) => (
              <li key={t} className="flex gap-3">
                <span className="text-muted" aria-hidden>
                  —
                </span>
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm text-muted">{t.steps}</h2>
          {done.size > 0 && (
            <span className="text-sm text-muted tabular-nums">
              {done.size} / {g.steps.length}
            </span>
          )}
        </div>
        <ol className="border-t border-line">
          {g.steps.map((step, i) => {
            const isDone = done.has(i);
            return (
              <li key={i} className="border-b border-line">
                <button
                  type="button"
                  onClick={() => toggleStep(i)}
                  aria-pressed={isDone}
                  className="group flex w-full gap-4 py-4 text-left"
                >
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums transition-colors duration-300 ${
                      isDone ? "border-accent bg-accent text-bg" : "border-line text-muted group-hover:border-muted"
                    }`}
                  >
                    {isDone ? (
                      <span key="done" className="animate-tick">
                        ✓
                      </span>
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className={`leading-relaxed transition-colors duration-500 ${isDone ? "text-muted line-through" : ""}`}>
                    {step}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-sm text-muted">{t.stepsHint}</p>
      </section>

      {g.category.slug === RENOVATION && <RenovationStageBar slug={g.slug} />}

      <aside className="mt-12 rounded-xl bg-subtle px-4 py-3.5 text-sm leading-relaxed text-muted">
        {dc.guideNote}{" "}
        <Link to="/disclaimer" className="soft-underline text-fg">
          {dc.guideLink}
        </Link>
      </aside>
    </article>
  );
}
