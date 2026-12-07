import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { CategoryList } from "../components/CategoryList";
import { GuideList } from "../components/GuideList";
import { SearchBox } from "../components/SearchBox";
import { ErrorNote, Label, SkeletonRows } from "../components/ui";

export function HomePage() {
  const { lang, t } = useI18n();
  const categories = useLoad(() => api.categories(lang), [lang]);
  const latest = useLoad(() => api.guides(lang, { limit: 8 }), [lang]);

  return (
    <div className="space-y-16">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t.homeTitle}</h1>
        <p className="mt-3 text-muted">{t.homeSubtitle}</p>
        <div className="mt-8">
          <SearchBox />
        </div>
      </section>

      <section>
        <Label>{t.navTopics}</Label>
        {categories.error ? <ErrorNote /> : categories.data ? <CategoryList categories={categories.data} /> : <SkeletonRows rows={3} />}
      </section>

      <section>
        <Label>{t.homeLatest}</Label>
        {latest.error ? <ErrorNote /> : latest.data ? <GuideList items={latest.data.items} /> : <SkeletonRows />}
      </section>
    </div>
  );
}
