import { Link, useParams } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { GuideList } from "../components/GuideList";
import { CategoryTile } from "../components/CategoryIcon";
import { ErrorNote, Skeleton, SkeletonRows } from "../components/ui";
import { NotFoundPage } from "./NotFoundPage";

export function TopicPage() {
  const { slug = "" } = useParams();
  const { lang, t } = useI18n();
  const categories = useLoad(() => api.categories(lang), [lang]);
  const list = useLoad(() => api.guides(lang, { category: slug, limit: 100 }), [slug, lang]);

  const category = categories.data?.find((c) => c.slug === slug);
  if (categories.data && !category) return <NotFoundPage />;

  return (
    <div>
      <Link to="/topics" className="text-sm text-muted hover:text-fg">
        {t.navTopics}
      </Link>
      {category && !categories.loading ? (
        <div className="mt-3 flex items-center gap-4">
          <CategoryTile slug={category.slug} size="lg" />
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">{category.name}</h1>
            <p className="mt-1 text-muted">{t.guidesCount(category.count)}</p>
          </div>
        </div>
      ) : (
        <Skeleton className="mt-3 h-9 w-48" />
      )}

      <div className="mt-10">
        {list.error ? (
          <ErrorNote />
        ) : !list.data || list.loading ? (
          <SkeletonRows />
        ) : (
          <GuideList items={list.data.items} showCategory={false} />
        )}
      </div>
    </div>
  );
}
