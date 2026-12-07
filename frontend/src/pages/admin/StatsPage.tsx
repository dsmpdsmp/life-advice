import { useState } from "react";
import { Link } from "react-router";
import { useLoad } from "../../hooks";
import { useI18n, type Lang } from "../../i18n";
import { useAdminT } from "../../i18n-admin";
import { ErrorNote, SkeletonRows } from "../../components/ui";
import { admin, type Stats } from "./data";

const locale = (lang: Lang) => (lang === "kk" ? "kk-KZ" : lang === "en" ? "en-GB" : "ru-RU");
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
        <span className="pointer-events-none absolute -top-2.5 left-0 bg-bg pr-2 text-xs text-muted tabular-nums" aria-hidden>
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

function TopList({ title, items }: { title: string; items: { id: number; title: string; count: number; hidden?: boolean }[] }) {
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
    </div>
  );
}
