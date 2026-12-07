import { Link, NavLink, Outlet } from "react-router";
import { useSaved } from "../saved";
import { LeafIcon } from "./icons";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center rounded-lg px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors sm:px-3 ${
    isActive ? "bg-forest-800 text-sage-50" : "text-sage-400 hover:text-sage-50"
  }`;

export function Layout() {
  const { saved } = useSaved();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-forest-800 bg-forest-900/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-2 px-4 sm:px-5">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-lg font-semibold whitespace-nowrap" aria-label="life advice — на главную">
            <LeafIcon className="size-6 text-mint-400" />
            <span className="hidden min-[480px]:inline">life advice</span>
          </Link>
          <nav className="flex items-center gap-0.5 sm:gap-1">
            <NavLink to="/" end className={navClass}>
              Сегодня
            </NavLink>
            <NavLink to="/topics" className={navClass}>
              Рубрики
            </NavLink>
            <NavLink to="/saved" className={navClass}>
              Сохранённые
              {saved.length > 0 && (
                <span className="ml-1.5 rounded-full bg-mint-400 px-1.5 text-xs font-semibold text-mint-950">
                  {saved.length}
                </span>
              )}
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:py-14">
        <Outlet />
      </main>

      <footer className="border-t border-forest-800">
        <div className="mx-auto flex max-w-4xl flex-wrap justify-between gap-2 px-5 py-6 text-sm text-sage-400">
          <span>life advice — один полезный совет каждый день</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
