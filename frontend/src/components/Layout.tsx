import { Link, NavLink, Outlet } from "react-router";
import { useI18n } from "../i18n";
import { useSaved } from "../saved";
import { useAuth } from "../auth";
import { useAccountT } from "../i18n-account";
import { BookmarkIcon, UserIcon } from "./icons";
import { LangSwitcher } from "./LangSwitcher";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center text-sm whitespace-nowrap transition-colors ${isActive ? "text-fg" : "text-muted hover:text-fg"}`;

export function Layout() {
  const { t } = useI18n();
  const { a } = useAccountT();
  const { ids } = useSaved();
  const { user } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-4 px-5">
          <Link to="/" className="shrink-0 font-semibold tracking-tight">
            life advice
          </Link>
          <nav className="flex items-center gap-4 sm:gap-5">
            <NavLink to="/topics" className={navClass}>
              {t.navTopics}
            </NavLink>
            <NavLink to="/saved" className={navClass} aria-label={t.navSaved}>
              {/* On phones the icon stands in for the word to keep the header on one line */}
              <BookmarkIcon className="size-4 sm:hidden" />
              <span className="hidden sm:inline">{t.navSaved}</span>
              {ids.length > 0 && <span className="ml-1 tabular-nums">{ids.length}</span>}
            </NavLink>
            {user !== undefined && (
              <NavLink
                to={user ? "/account" : "/login"}
                className={navClass}
                aria-label={user ? a.navAccount : a.navLogin}
              >
                <UserIcon className="size-4 sm:hidden" />
                <span className="hidden sm:inline">{user ? a.navAccount : a.navLogin}</span>
              </NavLink>
            )}
            <LangSwitcher />
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12 sm:py-16">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-2xl px-5 py-8 text-sm text-muted">{t.footer}</footer>
    </div>
  );
}
