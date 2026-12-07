import { Link, NavLink, Outlet } from "react-router";
import { useSaved } from "../saved";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm transition-colors ${isActive ? "text-fg" : "text-muted hover:text-fg"}`;

export function Layout() {
  const { saved } = useSaved();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-5">
          <Link to="/" className="font-semibold tracking-tight">
            life advice
          </Link>
          <nav className="flex items-center gap-5">
            <NavLink to="/topics" className={navClass}>
              Разделы
            </NavLink>
            <NavLink to="/saved" className={navClass}>
              Сохранённые{saved.length > 0 && <span className="ml-1 tabular-nums">{saved.length}</span>}
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12 sm:py-16">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-2xl px-5 py-8 text-sm text-muted">
        Инструкции для справки. Если сомневаетесь, особенно с электрикой и газом, позовите мастера.
      </footer>
    </div>
  );
}
