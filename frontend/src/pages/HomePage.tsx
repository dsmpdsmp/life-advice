import { Link } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { useRenovationT } from "../i18n-renovation";
import { useMaterialsT } from "../i18n-materials";
import { usePlannerT } from "../i18n-planner";
import { RENOVATION } from "../renovation";
import { CategoryTile } from "../components/CategoryIcon";
import { ChevronRightIcon } from "../components/icons";
import { CategoryList } from "../components/CategoryList";
import { GuideList } from "../components/GuideList";
import { SearchBox } from "../components/SearchBox";
import { RotatingTitle } from "../components/RotatingTitle";
import { ErrorNote, Label, SkeletonRows } from "../components/ui";

export function HomePage() {
  const { lang, t } = useI18n();
  const categories = useLoad(() => api.categories(lang), [lang]);
  const popular = useLoad(() => api.guides(lang, { sort: "popular", limit: 8 }), [lang]);
  const r = useRenovationT();
  const mt = useMaterialsT();
  const pl = usePlannerT();
  const hasRenovation = categories.data?.some((c) => c.slug === RENOVATION);

  return (
    <div className="space-y-16">
      <section>
        <RotatingTitle
          texts={[t.homeTitle, ...t.homeTitles]}
          className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
        />
        <p className="mt-3 text-muted">{t.homeSubtitle}</p>
        <div className="mt-8">
          <SearchBox />
        </div>
      </section>

      <div className="space-y-3">
      {hasRenovation && (
        <Link
          to="/topics/renovation"
          className="group flex animate-rise items-center gap-4 rounded-2xl border border-line p-5 transition-[border-color,transform] duration-300 hover:border-fg active:scale-[0.99]"
        >
          <CategoryTile slug={RENOVATION} size="lg" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{r.homeTitle}</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">{r.homeNote}</span>
          </span>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fg text-bg transition-transform duration-300 group-hover:translate-x-0.5">
            <ChevronRightIcon className="size-5" />
            <span className="sr-only">{r.homeCta}</span>
          </span>
        </Link>
      )}

      <Link
        to="/materials"
        className="group flex animate-rise items-center gap-4 rounded-2xl border border-line p-5 transition-[border-color,transform] duration-300 [animation-delay:60ms] hover:border-fg active:scale-[0.99]"
      >
        <CategoryTile slug="materials" size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{mt.homeTitle}</span>
          <span className="mt-1 block text-sm leading-relaxed text-muted">{mt.homeNote}</span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
      </Link>

      <Link
        to="/planner"
        className="group flex animate-rise items-center gap-4 rounded-2xl border border-line p-5 transition-[border-color,transform] duration-300 [animation-delay:120ms] hover:border-fg active:scale-[0.99]"
      >
        <CategoryTile slug="planner" size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{pl.homeTitle}</span>
          <span className="mt-1 block text-sm leading-relaxed text-muted">{pl.homeNote}</span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
      </Link>
      </div>

      <section>
        <Label>{t.navTopics}</Label>
        {categories.error ? <ErrorNote /> : categories.data ? <CategoryList categories={categories.data} /> : <SkeletonRows rows={3} />}
      </section>

      <section>
        <Label>{t.homePopular}</Label>
        {popular.error ? <ErrorNote /> : popular.data ? <GuideList items={popular.data.items} /> : <SkeletonRows />}
      </section>
    </div>
  );
}
