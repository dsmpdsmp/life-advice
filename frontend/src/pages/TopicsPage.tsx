import { api } from "../api";
import { useLoad } from "../hooks";
import { CategoryList } from "../components/CategoryList";
import { ErrorNote, SkeletonRows } from "../components/ui";

export function TopicsPage() {
  const categories = useLoad(api.categories, []);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Разделы</h1>
      <div className="mt-10">
        {categories.error ? <ErrorNote /> : categories.data ? <CategoryList categories={categories.data} /> : <SkeletonRows />}
      </div>
    </div>
  );
}
