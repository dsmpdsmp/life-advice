import { NavLink } from "react-router";
import { useFeaturesT } from "../i18n-features";
import { useSaved } from "../saved";
import { useShopping } from "../shopping";

/** Saved guides and the shopping list live side by side under "Saved". */
export function SavedTabs() {
  const f = useFeaturesT();
  const { ids } = useSaved();
  const { items } = useShopping();
  const left = items.filter((i) => !i.done).length;
  const tab = ({ isActive }: { isActive: boolean }) =>
    `-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-sm transition-colors duration-300 ${
      isActive ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg"
    }`;
  return (
    <nav className="mb-8 flex gap-6 border-b border-line">
      <NavLink to="/saved" className={tab} end>
        {f.shop.tabGuides}
        {ids.length > 0 && <span className="text-xs text-muted tabular-nums">{ids.length}</span>}
      </NavLink>
      <NavLink to="/shopping" className={tab}>
        {f.shop.tabShopping}
        {left > 0 && <span className="text-xs text-muted tabular-nums">{left}</span>}
      </NavLink>
    </nav>
  );
}
