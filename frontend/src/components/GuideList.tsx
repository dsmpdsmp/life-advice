import { Link } from "react-router";
import type { GuideSummary } from "../api";
import { useI18n } from "../i18n";

export function GuideList({ items, showCategory = true }: { items: GuideSummary[]; showCategory?: boolean }) {
  const { duration } = useI18n();

  return (
    <ul className="border-t border-line">
      {items.map((g, i) => (
        <li key={g.id} className="animate-rise border-b border-line" style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
          <Link to={`/guides/${g.id}`} className="group flex items-baseline gap-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="soft-underline font-medium">{g.title}</p>
              <p className="mt-1 line-clamp-1 text-sm text-muted">
                {showCategory && <span>{g.category.name} · </span>}
                {g.summary}
              </p>
            </div>
            <span className="shrink-0 text-sm whitespace-nowrap text-muted tabular-nums transition-colors duration-300 group-hover:text-fg">{duration(g.minutes)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
