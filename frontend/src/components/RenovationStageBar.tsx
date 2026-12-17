import { Link, useNavigate } from "react-router";
import { useRenovationT } from "../i18n-renovation";
import { useFeaturesT } from "../i18n-features";
import { useRenovationStages } from "../pages/RenovationPage";
import { markDone, markUndone, useRenovationProgress } from "../renovation";
import { Button, TextButton } from "./form";
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "./icons";

/**
 * Under a renovation stage's steps: where it sits in the plan, a button that ticks it off
 * and goes straight to what comes next, and links to the stages before and after.
 */
export function RenovationStageBar({ slug }: { slug: string }) {
  const r = useRenovationT();
  const f = useFeaturesT();
  const navigate = useNavigate();
  const { stages } = useRenovationStages();
  const { done, setDone } = useRenovationProgress();
  const i = stages.findIndex((s) => s.slug === slug);
  if (i < 0) return null;
  const stage = stages[i];
  const prev = stages[i - 1];
  const next = stages[i + 1];
  const isDone = done.has(slug);

  return (
    <aside className="mt-12 animate-rise rounded-2xl border border-line p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-muted">
          {r.stageOf(stage.n, stages.length)} · {r.phases[stage.phase]}
        </p>
        <span className="flex gap-4">
          <Link to="/calculator" className="soft-underline text-sm text-muted hover:text-fg">
            {f.calc.title}
          </Link>
          <Link to="/topics/renovation" className="soft-underline text-sm">
            {r.planLink}
          </Link>
        </span>
      </div>

      <div className="mt-4">
        {isDone ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="inline-flex items-center gap-2 text-accent">
              <CheckIcon className="size-5 animate-tick" />
              {r.stageMarked}
            </span>
            <Link to="/topics/renovation?view=plan" className="text-sm font-medium underline underline-offset-4">
              {r.whatNext} →
            </Link>
            <TextButton onClick={() => setDone(markUndone(done, slug))} className="text-muted">
              {r.unmark}
            </TextButton>
          </div>
        ) : (
          <Button
            type="button"
            onClick={() => {
              setDone(markDone(done, slug));
              navigate("/topics/renovation?view=plan");
            }}
          >
            {r.stageDone}
          </Button>
        )}
      </div>

      {(prev || next) && (
        <nav className="mt-5 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-2">
          {prev ? (
            <Link to={`/guides/${prev.guide.id}`} className="group flex items-start gap-2 text-muted hover:text-fg">
              <ChevronLeftIcon className="mt-0.5 size-4 shrink-0 transition-transform duration-300 group-hover:-translate-x-0.5" />
              <span>
                <span className="block text-xs">{r.prevStage}</span>
                <span className="text-fg">{prev.guide.title}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              to={`/guides/${next.guide.id}`}
              className="group flex items-start justify-end gap-2 text-right text-muted hover:text-fg"
            >
              <span>
                <span className="block text-xs">{r.nextStageLink}</span>
                <span className="text-fg">{next.guide.title}</span>
              </span>
              <ChevronRightIcon className="mt-0.5 size-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          )}
        </nav>
      )}
    </aside>
  );
}
