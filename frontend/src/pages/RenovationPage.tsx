import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { api, type GuideSummary } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { useAuth } from "../auth";
import { useFeaturesT } from "../i18n-features";
import { useMaterialsT } from "../i18n-materials";
import { usePlannerT } from "../i18n-planner";
import { useRenovationT } from "../i18n-renovation";
import {
  PHASES,
  RENOVATION,
  STAGES,
  markDone,
  markUndone,
  nextStages,
  useRenovationProgress,
  type Phase,
} from "../renovation";
import { CategoryTile } from "../components/CategoryIcon";
import { GuideList } from "../components/GuideList";
import { Button, TextButton } from "../components/form";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "../components/icons";
import { ErrorNote, Label, SkeletonRows } from "../components/ui";

export type Stage = { slug: string; phase: Phase; n: number; guide: GuideSummary };

/** The renovation guides the site has, in plan order and numbered without gaps. */
export function useRenovationStages() {
  const { lang } = useI18n();
  const list = useLoad(() => api.guides(lang, { category: RENOVATION, limit: 100 }), [lang]);
  const items = list.data?.items ?? [];
  const bySlug = new Map(items.map((g) => [g.slug, g]));
  const stages: Stage[] = STAGES.filter((s) => bySlug.has(s.slug)).map((s, i) => ({
    slug: s.slug,
    phase: s.phase,
    n: i + 1,
    guide: bySlug.get(s.slug)!,
  }));
  // Guides an admin added to the section on top of the plan
  const extra = items.filter((g) => !STAGES.some((s) => s.slug === g.slug));
  return { list, stages, extra };
}

/**
 * The flat renovation section: the whole plan in order, plus a planner. Starting from
 * scratch shows the first stage; ticking what's done leads straight to what comes next.
 * Views live in the address (?view=mark / ?view=plan), so Back works as expected.
 */
export function RenovationPage() {
  const { t } = useI18n();
  const r = useRenovationT();
  const [params, setParams] = useSearchParams();
  const view = params.get("view");
  const { list, stages, extra } = useRenovationStages();
  const { done, setDone } = useRenovationProgress();

  function go(next: "mark" | "plan" | null) {
    setParams(next ? { view: next } : {});
    window.scrollTo({ top: 0 });
  }

  const doneCount = stages.filter((s) => done.has(s.slug)).length;

  let body: ReactNode;
  if (list.error) body = <ErrorNote />;
  else if (!list.data || list.loading) body = <SkeletonRows rows={5} />;
  else if (view === "mark")
    body = (
      <MarkView
        stages={stages}
        initial={done}
        onBack={() => go(null)}
        onDone={(next) => {
          setDone(next);
          go("plan");
        }}
      />
    );
  else if (view === "plan")
    body = (
      <PlanView
        stages={stages}
        done={done}
        onBack={() => go(null)}
        onEdit={() => go("mark")}
        onRestart={() => {
          setDone(new Set());
          go(null);
        }}
      />
    );
  else
    body = (
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{r.startTitle}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {doneCount > 0 && (
            <Choice
              accent
              className="sm:col-span-2"
              title={r.resume(doneCount, stages.length)}
              note={r.resumeNote}
              onClick={() => go("plan")}
            />
          )}
          <Choice
            title={r.fromScratch}
            note={r.fromScratchNote}
            onClick={() => {
              setDone(new Set());
              go("plan");
            }}
          />
          <Choice title={r.hasProgress} note={r.hasProgressNote} onClick={() => go("mark")} />
        </div>
        <CalcLink />

        <div className="mt-14">
          <Label>{r.fullPlan}</Label>
          <Roadmap stages={stages} done={done} />
        </div>

        {extra.length > 0 && (
          <div className="mt-14">
            <Label>{r.moreInSection}</Label>
            <GuideList items={extra} showCategory={false} />
          </div>
        )}
      </div>
    );

  return (
    <div>
      <Link to="/topics" className="text-sm text-muted hover:text-fg">
        {t.navTopics}
      </Link>
      <div className="mt-3 flex items-center gap-4">
        <CategoryTile slug={RENOVATION} size="lg" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{r.title}</h1>
          {stages.length > 0 && <p className="mt-1 text-muted">{t.guidesCount(stages.length + extra.length)}</p>}
        </div>
      </div>
      <p className="mt-5 leading-relaxed text-muted">{r.intro}</p>

      {/* key: each view settles in gently, like a new page */}
      <div key={view ?? "start"} className="mt-10 animate-page">
        {body}
      </div>
    </div>
  );
}

function Choice({
  title,
  note,
  onClick,
  accent = false,
  className = "",
}: {
  title: string;
  note: string;
  onClick: () => void;
  accent?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center gap-4 rounded-2xl border p-5 text-left transition-[border-color,background-color,transform] duration-300 active:scale-[0.99] ${
        accent ? "border-accent/40 bg-accent/5 hover:border-accent" : "border-line hover:border-fg"
      } ${className}`}
    >
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-muted">{note}</span>
      </span>
      <ChevronRightIcon className="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
    </button>
  );
}

/** Quiet links to the materials calculator and the materials reference. */
function CalcLink() {
  const f = useFeaturesT();
  const m = useMaterialsT();
  const pl = usePlannerT();
  const links = [
    { to: "/calculator", title: f.calc.linkTitle, note: f.calc.linkNote },
    { to: "/materials", title: m.homeTitle, note: m.homeNote },
    { to: "/planner", title: pl.homeTitle, note: pl.homeNote },
  ];
  return (
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          className="group flex items-center gap-4 rounded-2xl bg-subtle p-5 transition-transform duration-300 active:scale-[0.99]"
        >
          <span className="min-w-0 flex-1">
            <span className="soft-underline block font-medium">{l.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">{l.note}</span>
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
        </Link>
      ))}
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  const r = useRenovationT();
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-1 mb-6 inline-flex items-center gap-1 rounded-lg py-1 pr-2 text-sm text-muted transition-colors hover:text-fg"
    >
      <ChevronLeftIcon className="size-4" />
      {r.back}
    </button>
  );
}

/** Stages split under their phase headings. */
function byPhase(stages: Stage[]) {
  return PHASES.map((phase) => ({ phase, items: stages.filter((s) => s.phase === phase) })).filter(
    (g) => g.items.length > 0,
  );
}

/** "What's done already?": tick finished stages; earlier ones they need are ticked along. */
function MarkView({
  stages,
  initial,
  onBack,
  onDone,
}: {
  stages: Stage[];
  initial: Set<string>;
  onBack: () => void;
  onDone: (done: Set<string>) => void;
}) {
  const r = useRenovationT();
  const [draft, setDraft] = useState(() => new Set(initial));
  const count = stages.filter((s) => draft.has(s.slug)).length;

  return (
    <div>
      <BackButton onClick={onBack} />
      <h2 className="text-xl font-semibold tracking-tight">{r.markTitle}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{r.markHint}</p>

      {byPhase(stages).map(({ phase, items }) => (
        <section key={phase} className="mt-8">
          <h3 className="mb-2 text-sm text-muted">{r.phases[phase]}</h3>
          <ul className="border-t border-line">
            {items.map((s) => {
              const on = draft.has(s.slug);
              return (
                <li key={s.slug} className="border-b border-line">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setDraft(on ? markUndone(draft, s.slug) : markDone(draft, s.slug))}
                    className="group flex w-full items-center gap-4 py-3.5 text-left"
                  >
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-300 ${
                        on ? "border-accent bg-accent text-bg" : "border-line group-hover:border-muted"
                      }`}
                    >
                      {on && <CheckIcon key="on" className="size-4 animate-tick" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted tabular-nums">{r.stage(s.n)}</span>
                      <span className="block leading-snug">{s.guide.title}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {/* Stays in reach at the bottom of the screen while the list scrolls */}
      <div className="sticky bottom-0 z-10 -mx-5 mt-8 border-t border-line bg-bg/95 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-muted tabular-nums">{r.marked(count, stages.length)}</span>
          <Button type="button" disabled={count === 0} onClick={() => onDone(draft)}>
            {r.showNext}
            <ChevronRightIcon className="-mr-1 ml-1 size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The plan for where the renovation stands: what to do now, then the whole road ahead. */
function PlanView({
  stages,
  done,
  onBack,
  onEdit,
  onRestart,
}: {
  stages: Stage[];
  done: Set<string>;
  onBack: () => void;
  onEdit: () => void;
  onRestart: () => void;
}) {
  const r = useRenovationT();
  const { user } = useAuth();
  const { t, duration } = useI18n();
  const present = new Set(stages.map((s) => s.slug));
  const next = nextStages(done, present).map((slug) => stages.find((s) => s.slug === slug)!);
  const doneCount = stages.filter((s) => done.has(s.slug)).length;
  const share = stages.length ? Math.round((doneCount / stages.length) * 100) : 0;
  const [first, ...parallel] = next;

  return (
    <div>
      <BackButton onClick={onBack} />
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">{r.planTitle}</h2>
        <span className="text-sm text-muted tabular-nums">{r.doneOf(doneCount, stages.length)}</span>
      </div>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-subtle"
        role="progressbar"
        aria-valuenow={share}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={r.doneOf(doneCount, stages.length)}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out"
          style={{ width: `${share}%` }}
        />
      </div>

      {!first ? (
        <div className="mt-8 rounded-2xl border border-accent/40 bg-accent/5 p-6">
          <p className="text-lg font-semibold">{r.allDone}</p>
          <p className="mt-1 leading-relaxed text-muted">{r.allDoneNote}</p>
        </div>
      ) : (
        <>
          <p className="mt-8 mb-3 text-sm text-muted">{r.nextStage}</p>
          <Link
            to={`/guides/${first.guide.id}`}
            className="group block rounded-2xl border border-line p-5 transition-[border-color,transform] duration-300 hover:border-fg active:scale-[0.99] sm:p-6"
          >
            <p className="text-sm text-muted">
              {r.stage(first.n)} · {r.phases[first.phase]}
            </p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight text-balance">{first.guide.title}</p>
            <p className="mt-2 leading-relaxed text-muted">{first.guide.summary}</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-muted">
                {t.difficulty[first.guide.difficulty - 1] ?? t.difficulty[0]} · {duration(first.guide.minutes)}
              </span>
              <span className="inline-flex h-10 items-center gap-1 rounded-lg bg-fg px-4 text-sm font-medium text-bg transition-opacity group-hover:opacity-90">
                {r.openGuide}
                <ChevronRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>

          {parallel.length > 0 && (
            <div className="mt-8">
              <p className="text-sm text-muted">{r.parallel}</p>
              <p className="mt-1 mb-3 text-sm text-muted">{r.parallelNote}</p>
              <ul className="border-t border-line">
                {parallel.map((s) => (
                  <li key={s.slug} className="border-b border-line">
                    <Link to={`/guides/${s.guide.id}`} className="group flex items-center gap-4 py-3.5">
                      <span className="w-14 shrink-0 text-xs text-muted tabular-nums">{r.stage(s.n)}</span>
                      <span className="soft-underline min-w-0 flex-1">{s.guide.title}</span>
                      <ChevronRightIcon className="size-4 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <div className="mt-14">
        <Label>{r.fullPlan}</Label>
        <Roadmap stages={stages} done={done} now={new Set(next.map((s) => s.slug))} />
      </div>

      <CalcLink />

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-muted">
        <TextButton onClick={onEdit}>{r.editMarks}</TextButton>
        {doneCount > 0 && <TextButton onClick={onRestart}>{r.restart}</TextButton>}
      </div>
      <p className="mt-4 text-sm text-muted">{user ? r.storedNoteAccount : r.storedNote}</p>
    </div>
  );
}

/** Every stage under its phase; done ones ticked, the ones to do now marked. */
function Roadmap({ stages, done, now = new Set() }: { stages: Stage[]; done: Set<string>; now?: Set<string> }) {
  const r = useRenovationT();
  const { duration } = useI18n();
  return (
    <div className="space-y-8">
      {byPhase(stages).map(({ phase, items }) => (
        <section key={phase}>
          <h3 className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">{r.phases[phase]}</h3>
          <ol className="border-t border-line">
            {items.map((s, i) => {
              const isDone = done.has(s.slug);
              const isNow = now.has(s.slug);
              return (
                <li
                  key={s.slug}
                  className="animate-rise border-b border-line"
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                >
                  <Link to={`/guides/${s.guide.id}`} className="group flex items-center gap-4 py-3">
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums transition-colors duration-300 ${
                        isDone
                          ? "border-accent bg-accent text-bg"
                          : isNow
                            ? "border-fg text-fg"
                            : "border-line text-muted group-hover:border-muted"
                      }`}
                    >
                      {isDone ? <CheckIcon className="size-4" /> : s.n}
                    </span>
                    <span className={`soft-underline min-w-0 flex-1 ${isDone ? "text-muted" : ""}`}>
                      {s.guide.title}
                    </span>
                    {isDone ? (
                      <span className="shrink-0 text-sm text-accent">{r.statusDone}</span>
                    ) : isNow ? (
                      <span className="shrink-0 rounded-full bg-fg px-2 py-0.5 text-xs font-medium text-bg">
                        {r.statusNow}
                      </span>
                    ) : (
                      <span className="shrink-0 text-sm whitespace-nowrap text-muted tabular-nums">
                        {duration(s.guide.minutes)}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
