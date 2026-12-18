import { Link } from "react-router";
import { useMaterialsT } from "../i18n-materials";
import { MATERIAL_GROUPS, MATERIALS, useMaterials } from "../materials";
import { ChevronRightIcon } from "../components/icons";
import { Label, SkeletonRows } from "../components/ui";

/** The materials reference: every material by group, with the question its page answers. */
export function MaterialsPage() {
  const m = useMaterialsT();
  const texts = useMaterials();

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{m.title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{m.intro}</p>

      {!texts ? (
        <div className="mt-10">
          <SkeletonRows rows={6} />
        </div>
      ) : (
        <div className="mt-10 space-y-10">
          {MATERIAL_GROUPS.map((group) => (
            <section key={group}>
              <Label>{m.groups[group]}</Label>
              <ul className="border-t border-line">
                {MATERIALS.filter((x) => x.group === group).map(({ slug }, i) => (
                  <li key={slug} className="animate-rise border-b border-line" style={{ animationDelay: `${i * 45}ms` }}>
                    <Link to={`/materials/${slug}`} className="group flex items-center gap-4 py-4">
                      <span className="min-w-0 flex-1">
                        <span className="soft-underline block font-medium">{texts[slug].title}</span>
                        <span className="mt-1 block text-sm leading-relaxed text-muted">{texts[slug].question}</span>
                      </span>
                      <ChevronRightIcon className="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-fg" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
