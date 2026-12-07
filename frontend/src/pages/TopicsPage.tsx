import { Link } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { ArrowIcon } from "../components/icons";
import { ErrorNote, Skeleton } from "../components/ui";

export function TopicsPage() {
  const categories = useLoad(api.categories, []);

  return (
    <div>
      <h1 className="text-3xl font-semibold">Рубрики</h1>
      <p className="mt-2 text-sage-400">Выберите тему, которая сейчас важнее всего.</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {categories.error && <ErrorNote />}
        {!categories.data && !categories.error &&
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        {categories.data?.map((c) => (
          <Link
            key={c.slug}
            to={`/topics/${c.slug}`}
            className="group flex items-center justify-between rounded-2xl border border-forest-700 bg-forest-850 px-6 py-5 transition-colors hover:border-forest-600 hover:bg-forest-800"
          >
            <div>
              <p className="text-lg font-semibold">{c.name}</p>
              <p className="mt-1 text-sm text-sage-400">{adviceCount(c.count)}</p>
            </div>
            <ArrowIcon className="size-5 text-sage-400 transition-transform group-hover:translate-x-1 group-hover:text-mint-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function adviceCount(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? "совет"
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? "совета"
        : "советов";
  return `${n} ${word}`;
}
