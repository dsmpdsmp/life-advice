import { Link } from "react-router";
import type { Advice } from "../api";
import { useSaved } from "../saved";
import { BookmarkIcon } from "./icons";

export function AdviceList({ items, showCategory = true }: { items: Advice[]; showCategory?: boolean }) {
  const { isSaved, toggle } = useSaved();

  return (
    <ul className="divide-y divide-forest-700 overflow-hidden rounded-2xl border border-forest-700">
      {items.map((a) => {
        const saved = isSaved(a.id);
        return (
          <li key={a.id} className="flex items-start gap-4 bg-forest-850/60 px-5 py-4 transition-colors hover:bg-forest-850">
            <div className="min-w-0 flex-1">
              <Link to={`/advice/${a.id}`} className="font-medium text-sage-50 hover:text-mint-300">
                {a.text}
              </Link>
              {showCategory && (
                <p className="mt-1 text-sm">
                  <Link to={`/topics/${a.category.slug}`} className="text-sage-400 hover:text-sage-200">
                    {a.category.name}
                  </Link>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => toggle(a)}
              aria-pressed={saved}
              aria-label={saved ? "Убрать из сохранённых" : "Сохранить"}
              title={saved ? "Убрать из сохранённых" : "Сохранить"}
              className={`shrink-0 rounded-lg p-2 transition-colors hover:bg-forest-700 ${saved ? "text-mint-400" : "text-sage-400"}`}
            >
              <BookmarkIcon className="size-5" filled={saved} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
