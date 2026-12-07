import { Link } from "react-router";
import type { Category } from "../api";

export function CategoryList({ categories }: { categories: Category[] }) {
  return (
    <ul className="grid border-t border-line sm:grid-cols-2 sm:gap-x-10">
      {categories.map((c) => (
        <li key={c.slug} className="border-b border-line">
          <Link to={`/topics/${c.slug}`} className="group flex items-baseline justify-between py-3.5">
            <span className="group-hover:underline group-hover:underline-offset-4">{c.name}</span>
            <span className="text-sm text-muted tabular-nums">{c.count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
