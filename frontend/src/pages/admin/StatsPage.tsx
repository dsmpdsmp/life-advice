import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLoad } from "../../hooks";
import { INTL_LOCALES, useI18n, type Lang } from "../../i18n";
import { useAdminT } from "../../i18n-admin";
import { useFeaturesT } from "../../i18n-features";
import { ErrorNote, SkeletonRows } from "../../components/ui";
import { admin, type FeedbackRow, type Stats } from "./data";

const locale = (lang: Lang) => INTL_LOCALES[lang];
const fmtNum = (n: number, lang: Lang) => n.toLocaleString(locale(lang));
const fmtDay = (iso: string, lang: Lang) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString(locale(lang), { day: "numeric", month: "short", timeZone: "UTC" });

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-line pt-3">
      <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

/** One series of daily counts: columns from a shared baseline, a tooltip per day, a table on demand. */
function SignupsChart({ data }: { data: Stats["signups"] }) {
  const { lang } = useI18n();
  const { d } = useAdminT();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((x) => x.count));
  const total = data.reduce((s, x) => s + x.count, 0);
  const H = 120;

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-sm text-muted">{d.signupsTitle}</h2>
        <span className="text-sm text-muted tabular-nums">{d.signupsTotal(total)}</span>
      </div>

      <div className="relative" onMouseLeave={() => setActive(null)}>
        {/* Recessive scale: the top value and the baseline */}
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" aria-hidden />
        <span
          className="pointer-events-none absolute -top-2.5 left-0 bg-bg pr-2 text-xs text-muted tabular-nums"
          aria-hidden
        >
          {max}
        </span>
        <div
          className="flex items-end border-b border-line"
          style={{ height: H }}
          role="img"
          aria-label={`${d.signupsTitle}: ${d.signupsTotal(total)}`}
        >
          {data.map((x, i) => (
            // The whole column is the hover target, wider and taller than the bar itself
            <div
              key={x.day}
              className="flex h-full flex-1 items-end justify-center px-px"
              onMouseEnter={() => setActive(i)}
            >
              <div
                className={`w-full max-w-6 rounded-t-[4px] transition-opacity ${
                  x.count === 0 ? "" : "bg-chart"
                } ${active !== null && active !== i ? "opacity-40" : ""}`}
                style={{ height: x.count ? Math.max(3, (x.count / max) * (H - 4)) : 0 }}
              />
            </div>
          ))}
        </div>
        {active !== null && (
          <div
            className="pointer-events-none absolute -top-9 z-10 -translate-x-1/2 rounded-md border border-line bg-bg px-2 py-1 text-xs whitespace-nowrap shadow-sm tabular-nums"
            style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
            role="status"
          >
            {d.signupsTooltip(fmtDay(data[active].day, lang), data[active].count)}
          </div>
        )}
        <div className="mt-2 flex justify-between text-xs text-muted" aria-hidden>
          <span>{fmtDay(data[0].day, lang)}</span>
          <span>{fmtDay(data[14].day, lang)}</span>
          <span>{fmtDay(data[data.length - 1].day, lang)}</span>
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-muted hover:text-fg">{d.tableView}</summary>
        <table className="mt-3 w-full max-w-xs text-left tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="py-1 font-normal">{d.day}</th>
              <th className="py-1 text-right font-normal">{d.count}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((x) => (
              <tr key={x.day} className="border-t border-line">
                <td className="py-1">{fmtDay(x.day, lang)}</td>
                <td className="py-1 text-right">{x.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

function TopList({
  title,
  items,
}: {
  title: string;
  items: { id: number; title: string; count: number; hidden?: boolean }[];
}) {
  const { lang } = useI18n();
  const { d } = useAdminT();
  return (
    <section>
      <h2 className="mb-3 text-sm text-muted">{title}</h2>
      {items.length === 0 ? (
        <p className="text-muted">{d.nothingYet}</p>
      ) : (
        <ol className="border-t border-line">
          {items.map((g) => (
            <li key={g.id} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5">
              <Link to={`/admin/guides/${g.id}`} className="min-w-0 truncate hover:underline hover:underline-offset-4">
                {g.title}
                {g.hidden && <span className="ml-2 text-sm text-muted">· {d.hiddenMark}</span>}
              </Link>
              <span className="shrink-0 text-sm text-muted tabular-nums">{fmtNum(g.count, lang)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const fmtDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleDateString(locale(lang), { day: "numeric", month: "short", year: "numeric" });

/** A small quiet delete button for list rows. */
function RowButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="shrink-0 text-sm text-muted underline-offset-4 transition-colors duration-300 hover:text-warn hover:underline"
    >
      {children}
    </button>
  );
}

/** Votes on "did this guide help?": the share of yes, and the guides most often found unhelpful. */
function FeedbackSummary({ data }: { data: Stats["feedback"] }) {
  const { lang } = useI18n();
  const f = useFeaturesT().stats;
  const total = data.yes + data.no;
  const share = total ? data.yes / total : 0;
  return (
    <section>
      <h2 className="mb-3 text-sm text-muted">{f.feedbackTitle}</h2>
      {total === 0 ? (
        <p className="text-muted">{f.noVotes}</p>
      ) : (
        <>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">{Math.round(share * 100)}%</p>
          <p className="mt-1 text-sm text-muted">{f.helpfulShare(data.yes, total)}</p>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-subtle"
            role="img"
            aria-label={f.helpfulShare(data.yes, total)}
          >
            <div className="h-full rounded-full bg-chart" style={{ width: `${share * 100}%` }} />
          </div>
        </>
      )}
      {data.worst.length > 0 && (
        <>
          <h3 className="mt-8 mb-3 text-sm text-muted">{f.worstTitle}</h3>
          <ol className="border-t border-line">
            {data.worst.map((g) => (
              <li key={g.id} className="flex items-baseline justify-between gap-4 border-b border-line py-2.5">
                <Link to={`/guides/${g.id}`} className="min-w-0 truncate hover:underline hover:underline-offset-4">
                  {g.title}
                </Link>
                <span className="shrink-0 text-sm text-muted tabular-nums">
                  {f.worstRow(g.no, g.yes)}
                  <span className="sr-only"> ({fmtNum(g.no + g.yes, lang)})</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

/** Readers' comments left after a vote, newest first. */
function FeedbackComments() {
  const { lang } = useI18n();
  const f = useFeaturesT().stats;
  const [items, setItems] = useState<FeedbackRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);

  function load(offset: number) {
    admin
      .feedback(lang, offset)
      .then((r) => {
        setItems((cur) => (offset ? [...(cur ?? []), ...r.items] : r.items));
        setTotal(r.total);
      })
      .catch(() => setFailed(true));
  }

  useEffect(() => {
    setItems(null);
    load(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  async function remove(id: number) {
    await admin.deleteFeedback(id).catch(() => undefined);
    setItems((cur) => cur?.filter((x) => x.id !== id) ?? null);
    setTotal((n) => n - 1);
  }

  return (
    <section className="mt-12">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-sm text-muted">{f.commentsTitle}</h2>
        {total > 0 && <span className="text-sm text-muted tabular-nums">{fmtNum(total, lang)}</span>}
      </div>
      {failed ? (
        <ErrorNote />
      ) : !items ? (
        <SkeletonRows rows={3} />
      ) : items.length === 0 ? (
        <p className="text-muted">{f.commentsEmpty}</p>
      ) : (
        <>
          <ul className="border-t border-line">
            {items.map((c) => (
              <li key={c.id} className="border-b border-line py-3.5">
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="min-w-0 truncate">
                    <span className={c.helpful ? "text-accent" : "text-warn"}>
                      {c.helpful ? f.helpful : f.notHelpful}
                    </span>
                    <span className="text-muted"> · </span>
                    <Link to={`/guides/${c.guideId}`} className="hover:underline hover:underline-offset-4">
                      {c.title}
                    </Link>
                  </span>
                  <RowButton onClick={() => remove(c.id)}>{f.delete}</RowButton>
                </div>
                <p className="mt-1.5 leading-relaxed break-words">{c.comment}</p>
                <p className="mt-1 text-xs text-muted">
                  {fmtDate(c.createdAt, lang)} · {c.locale.toUpperCase()}
                </p>
              </li>
            ))}
          </ul>
          {items.length < total && (
            <button
              type="button"
              onClick={() => load(items.length)}
              className="mt-4 text-sm underline underline-offset-4 hover:text-fg"
            >
              {f.more}
            </button>
          )}
        </>
      )}
    </section>
  );
}

/** What people searched for and didn't find: ideas for new guides. */
function SearchMisses({ initial }: { initial: Stats["searchMisses"] }) {
  const { lang } = useI18n();
  const f = useFeaturesT().stats;
  const [items, setItems] = useState(initial);
  useEffect(() => setItems(initial), [initial]);

  async function dismiss(id: number) {
    await admin.deleteSearchMiss(id).catch(() => undefined);
    setItems((cur) => cur.filter((x) => x.id !== id));
  }

  return (
    <section>
      <h2 className="text-sm text-muted">{f.missesTitle}</h2>
      <p className="mt-1 mb-3 text-sm text-muted">{f.missesNote}</p>
      {items.length === 0 ? (
        <p className="text-muted">{f.missesEmpty}</p>
      ) : (
        <ol className="border-t border-line">
          {items.map((m) => (
            <li key={m.id} className="flex items-baseline gap-4 border-b border-line py-2.5">
              <span className="min-w-0 flex-1 truncate">
                «{m.query}»<span className="ml-2 text-xs text-muted">{m.locale.toUpperCase()}</span>
              </span>
              <span className="shrink-0 text-sm text-muted tabular-nums" title={fmtDate(m.lastAt, lang)}>
                {f.times(m.count)}
              </span>
              <RowButton onClick={() => dismiss(m.id)}>{f.dismiss}</RowButton>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function StatsPage() {
  const { lang } = useI18n();
  const { d } = useAdminT();
  const stats = useLoad(() => admin.stats(lang), [lang]);

  if (stats.error) return <ErrorNote />;
  if (!stats.data) return <SkeletonRows />;
  const s = stats.data;
  const n = (x: number) => fmtNum(x, lang);

  return (
    <div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
        <Tile label={d.users} value={n(s.users.total)} />
        <Tile label={d.verifiedUsers} value={n(s.users.verified)} />
        <Tile label={d.newUsers7} value={n(s.users.new7)} />
        <Tile label={d.newUsers30} value={n(s.users.new30)} />
        <Tile label={d.guides} value={n(s.guides.total)} />
        <Tile label={d.views} value={n(s.guides.views)} />
        <Tile label={d.saves} value={n(s.guides.saves)} />
        <Tile label={d.inProgress} value={n(s.guides.inProgress)} />
      </div>

      <SignupsChart data={s.signups} />

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <TopList title={d.topViewed} items={s.topViewed} />
        <TopList title={d.topSaved} items={s.topSaved} />
      </div>

      <div className="mt-12 grid gap-10 md:grid-cols-2">
        <FeedbackSummary data={s.feedback} />
        <SearchMisses initial={s.searchMisses} />
      </div>

      <FeedbackComments />
    </div>
  );
}
