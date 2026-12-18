import { Link } from "react-router";
import { useMaterialsT } from "../i18n-materials";
import { materialsForGuide, useMaterials } from "../materials";

/** Above a guide's steps: links to advice on the materials it needs ("which paint to buy"). */
export function GuideMaterials({ guideSlug }: { guideSlug: string }) {
  const m = useMaterialsT();
  const texts = useMaterials();
  const slugs = materialsForGuide(guideSlug);
  if (!slugs.length || !texts) return null;
  return (
    <section className="mt-10 animate-page">
      <h2 className="mb-3 text-sm text-muted">{m.forGuide}</h2>
      <ul className="flex flex-wrap gap-2">
        {slugs.map((slug) => (
          <li key={slug}>
            <Link
              to={`/materials/${slug}`}
              className="inline-flex h-9 items-center rounded-full border border-line px-4 text-sm transition-[border-color,transform] duration-300 hover:border-fg active:scale-[0.97]"
            >
              {texts[slug].title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
