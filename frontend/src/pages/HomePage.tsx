import { api } from "../api";
import { useLoad } from "../hooks";
import { CategoryList } from "../components/CategoryList";
import { GuideList } from "../components/GuideList";
import { SearchBox } from "../components/SearchBox";
import { ErrorNote, Label, SkeletonRows } from "../components/ui";

export function HomePage() {
  const categories = useLoad(api.categories, []);
  const latest = useLoad(() => api.guides({ limit: 8 }), []);

  return (
    <div className="space-y-16">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Как починить, заменить и отмыть дома
        </h1>
        <p className="mt-3 text-muted">Короткие пошаговые инструкции для бытовых задач.</p>
        <div className="mt-8">
          <SearchBox />
        </div>
      </section>

      <section>
        <Label>Разделы</Label>
        {categories.error ? <ErrorNote /> : categories.data ? <CategoryList categories={categories.data} /> : <SkeletonRows rows={3} />}
      </section>

      <section>
        <Label>Новые инструкции</Label>
        {latest.error ? <ErrorNote /> : latest.data ? <GuideList items={latest.data.items} /> : <SkeletonRows />}
      </section>
    </div>
  );
}
