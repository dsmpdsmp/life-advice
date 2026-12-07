import { Link, useParams } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { AdviceList } from "../components/AdviceList";
import { Chip, ErrorNote, Skeleton } from "../components/ui";
import { adviceCount } from "./TopicsPage";
import { NotFoundPage } from "./NotFoundPage";

export function TopicPage() {
  const { slug = "" } = useParams();
  const categories = useLoad(api.categories, []);
  const list = useLoad(() => api.list({ category: slug, limit: 100 }), [slug]);

  const category = categories.data?.find((c) => c.slug === slug);
  if (categories.data && !category) return <NotFoundPage />;

  return (
    <div>
      <Link to="/topics" className="text-sm text-sage-400 hover:text-sage-50">
        ← Все рубрики
      </Link>
      <h1 className="mt-3 text-3xl font-semibold">{category?.name ?? " "}</h1>
      {category && <p className="mt-2 text-sage-400">{adviceCount(category.count)}</p>}

      {categories.data && (
        <div className="mt-6 flex flex-wrap gap-2">
          {categories.data.map((c) => (
            <Chip key={c.slug} to={`/topics/${c.slug}`} active={c.slug === slug}>
              {c.name}
            </Chip>
          ))}
        </div>
      )}

      <div className="mt-8">
        {list.error ? (
          <ErrorNote />
        ) : !list.data || list.loading ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : (
          <AdviceList items={list.data.items} showCategory={false} />
        )}
      </div>
    </div>
  );
}
