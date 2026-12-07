import { Link } from "react-router";
import type { GuideSummary } from "../api";
import { minutesLabel } from "./ui";

export function GuideList({ items, showCategory = true }: { items: GuideSummary[]; showCategory?: boolean }) {
  return (
    <ul className="border-t border-line">
      {items.map((g) => (
        <li key={g.id} className="border-b border-line">
          <Link to={`/guides/${g.id}`} className="group flex items-baseline gap-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium group-hover:underline group-hover:underline-offset-4">{g.title}</p>
              <p className="mt-1 line-clamp-1 text-sm text-muted">
                {showCategory && <span>{g.category.name} · </span>}
                {g.summary}
              </p>
            </div>
            <span className="shrink-0 text-sm text-muted tabular-nums">{minutesLabel(g.minutes)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
