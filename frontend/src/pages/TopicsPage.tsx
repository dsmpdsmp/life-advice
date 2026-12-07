import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { CategoryList } from "../components/CategoryList";
import { ErrorNote, SkeletonRows } from "../components/ui";

export function TopicsPage() {
  const { lang, t } = useI18n();
  const categories = useLoad(() => api.categories(lang), [lang]);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{t.navTopics}</h1>
      <div className="mt-10">
        {categories.error ? <ErrorNote /> : categories.data ? <CategoryList categories={categories.data} /> : <SkeletonRows />}
      </div>
    </div>
  );
}
