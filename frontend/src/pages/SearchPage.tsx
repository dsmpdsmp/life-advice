import { Link, useSearchParams } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { GuideList } from "../components/GuideList";
import { SearchBox } from "../components/SearchBox";
import { Empty, ErrorNote, SkeletonRows } from "../components/ui";

export function SearchPage() {
  const [params] = useSearchParams();
  const { lang, t } = useI18n();
  const q = params.get("q")?.trim() ?? "";
  const results = useLoad(() => (q ? api.guides(lang, { q, limit: 50, log: true }) : Promise.resolve(null)), [q, lang]);
  const [before, link, after] = t.searchHint;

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
          <Empty title={t.searchEmpty(q)}>
            {before}
            <Link to="/topics" className="text-fg underline underline-offset-4">
              {link}
            </Link>
            {after}
          </Empty>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">{t.searchResults(results.data.total)}</p>
            <GuideList items={results.data.items} />
          </>
        )}
      </div>
    </div>
  );
}
