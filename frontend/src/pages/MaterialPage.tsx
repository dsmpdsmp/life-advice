import { Link, useParams } from "react-router";
import { api } from "../api";
import { useLoad } from "../hooks";
import { useI18n } from "../i18n";
import { useMaterialsT } from "../i18n-materials";
import { isMaterial, MATERIALS, useMaterials, type MaterialSlug } from "../materials";
import { GuideList } from "../components/GuideList";
import { ChevronRightIcon } from "../components/icons";
import { Skeleton, SkeletonRows } from "../components/ui";
import { NotFoundPage } from "./NotFoundPage";
import { PriceLine, RegionSwitcher } from "../components/Prices";
import { usePricesT } from "../i18n-prices";
import { PRICE_ITEMS, priceFor, usePrices, useRegion } from "../prices";

/** Materials the calculator counts: their page links to it. */
const IN_CALCULATOR: MaterialSlug[] = [
  "paint",
  "primer",
  "plaster",
  "putty",
  "wallpaper",
  "screed",
  "flooring",
  "tile",
  "tile-adhesive",
];

/** One material: its kinds with what each is for, how to choose, and the guides where it's used. */
export function MaterialPage() {
  const { slug } = useParams();
  const { lang } = useI18n();
  const m = useMaterialsT();
  const texts = useMaterials();
  // Guide titles for the links below; the same list is kept for offline reading
  const guides = useLoad(() => api.guides(lang, { limit: 200 }), [lang]);
  const prices = usePrices();
  const region = useRegion();
  const pt = usePricesT();

  if (!isMaterial(slug)) return <NotFoundPage />;
  if (!texts)
    return (
      <div>
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-4 h-9 w-3/4" />
        <div className="mt-10">
          <SkeletonRows />
        </div>
      </div>
    );

  const t = texts[slug];
  const wanted = MATERIALS.find((x) => x.slug === slug)!.guides;
  const related = wanted.flatMap((s) => guides.data?.items.find((g) => g.slug === s) ?? []);
  const index = MATERIALS.findIndex((x) => x.slug === slug);
  const next = MATERIALS[(index + 1) % MATERIALS.length].slug;
  const priced = PRICE_ITEMS.filter((p) => p.material === slug);
  const priceOf = (kind: number) => {
    const item = priced.find((p) => p.kind === kind);
    const price = item ? priceFor(prices, item.key, region) : null;
    return item && price ? { price, unit: item.unit } : null;
  };
  const anyPrice = t.kinds.some((_, i) => priceOf(i));

  return (
    <article>
      <Link to="/materials" className="text-sm text-muted hover:text-fg">
        {m.all}
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{t.intro}</p>

      <section className="mt-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="text-sm text-muted">{m.kinds}</h2>
          {priced.length > 0 && <RegionSwitcher />}
        </div>
        <div className="space-y-3">
          {t.kinds.map((k, i) => {
            const price = priceOf(i);
            return (
              <div
                key={k.name}
                className="animate-rise rounded-2xl border border-line p-5"
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              >
                <h3 className="font-medium">{k.name}</h3>
                <p className="mt-1.5 leading-relaxed">{k.use}</p>
                {k.note && (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    <span className="text-warn">{m.note}</span> {k.note}
                  </p>
                )}
                {price && <PriceLine price={price.price} unit={price.unit} />}
              </div>
            );
          })}
        </div>
        {anyPrice && <p className="mt-3 text-xs leading-relaxed text-muted">{pt.priceNote}</p>}
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-sm text-muted">{m.tips}</h2>
        <ul className="space-y-2.5">
          {t.tips.map((tip) => (
            <li key={tip} className="flex gap-3 leading-relaxed">
              <span className="text-muted" aria-hidden>
                —
              </span>
              {tip}
            </li>
          ))}
        </ul>
      </section>

      {IN_CALCULATOR.includes(slug) && (
        <Link
          to="/calculator"
          className="group mt-10 flex items-center gap-4 rounded-2xl bg-subtle p-5 transition-transform duration-300 active:scale-[0.99]"
        >
          <span className="soft-underline min-w-0 flex-1 font-medium">{m.toCalc}</span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
        </Link>
      )}

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-sm text-muted">{m.guides}</h2>
          <GuideList items={related} />
        </section>
      )}

      <aside className="mt-12 rounded-xl bg-subtle px-4 py-3.5 text-sm leading-relaxed text-muted">{m.label}</aside>

      <nav className="mt-8 flex justify-end text-sm">
        <Link to={`/materials/${next}`} className="group flex items-center gap-2 text-right text-muted hover:text-fg">
          <span className="text-fg">{texts[next].title}</span>
          <ChevronRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      </nav>
    </article>
  );
}
