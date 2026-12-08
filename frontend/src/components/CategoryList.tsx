import { Link } from "react-router";
import type { Category } from "../api";
import { CategoryTile } from "./CategoryIcon";

export function CategoryList({ categories }: { categories: Category[] }) {
  return (
    <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
      {categories.map((c, i) => (
        <li key={c.slug} className="animate-rise border-b border-line" style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
          <Link to={`/topics/${c.slug}`} className="group flex items-center gap-3 py-2.5">
            <CategoryTile slug={c.slug} />
            <span className="soft-underline min-w-0 flex-1">{c.name}</span>
            <span className="text-sm text-muted tabular-nums transition-colors duration-300 group-hover:text-fg">{c.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
