import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useAdminT } from "../i18n-admin";
import { useI18n } from "../i18n";
import { useSaved } from "../saved";
import { useAuth } from "../auth";
import { useAccountT } from "../i18n-account";
import { BookmarkIcon, UserIcon } from "./icons";
import { LangSwitcher } from "./LangSwitcher";
import { ThemeToggle } from "./ThemeToggle";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center text-sm whitespace-nowrap transition-colors duration-300 ${isActive ? "text-fg" : "text-muted hover:text-fg"}`;

export function Layout() {
  const { t } = useI18n();
  const { a } = useAccountT();
  const { ids } = useSaved();
  const { user } = useAuth();
  const { d } = useAdminT();
  const { pathname } = useLocation();
  const width = pathname.startsWith("/admin") ? "max-w-5xl" : "max-w-2xl";

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className={`mx-auto flex h-14 items-center justify-between gap-4 px-5 ${width}`}>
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
            {/* On phones the admin panel is reached from the account page */}
            {user?.role === "admin" && (
              <NavLink to="/admin" className={(s) => `${navClass(s)} hidden sm:flex`}>
                {d.nav}
              </NavLink>
            )}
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
            <ThemeToggle />
          </nav>
        </div>
      </header>

      {/* The admin panel's lists need more room than reading a guide */}
      <main className={`mx-auto w-full flex-1 px-5 py-12 sm:py-16 ${width}`}>
        {/* Each page fades in gently when the address changes */}
        <div key={pathname} className="animate-page">
          <Outlet />
        </div>
      </main>

      <footer className={`mx-auto w-full px-5 py-8 text-sm text-muted ${width}`}>{t.footer}</footer>
    </div>
  );
}
