import { Link, useSearchParams } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { GuideList } from "../components/GuideList";
import { SearchBox } from "../components/SearchBox";
import { Empty, ErrorNote, SkeletonRows, plural } from "../components/ui";

export function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get("q")?.trim() ?? "";
  const results = useLoad(() => (q ? api.guides({ q, limit: 50 }) : Promise.resolve(null)), [q]);

  return (
    <div>
      {/* key resets the input when the query in the URL changes */}
      <SearchBox key={q} initial={q} autoFocus={!q} />

      <div className="mt-10">
        {!q ? null : results.error ? (
          <ErrorNote />
        ) : !results.data || results.loading ? (
          <SkeletonRows />
        ) : results.data.total === 0 ? (
          <Empty title={`По запросу «${q}» ничего нет`}>
            Попробуйте другие слова, например «унитаз», «розетка» или «окно», или посмотрите{" "}
            <Link to="/topics" className="text-fg underline underline-offset-4">
              все разделы
            </Link>
            .
          </Empty>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">
              {plural(results.data.total, ["результат", "результата", "результатов"])}
            </p>
            <GuideList items={results.data.items} />
          </>
        )}
      </div>
    </div>
  );
}
