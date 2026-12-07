import { Link } from "react-router";
import type { Category } from "../api";

export function CategoryList({ categories }: { categories: Category[] }) {
  return (
    <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
      {categories.map((c, i) => (
        <li key={c.slug} className="animate-rise border-b border-line" style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
          <Link to={`/topics/${c.slug}`} className="group flex items-baseline justify-between py-3.5">
            <span className="soft-underline">{c.name}</span>
            <span className="text-sm text-muted tabular-nums transition-colors duration-300 group-hover:text-fg">{c.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
