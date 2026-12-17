import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import { useAdminT } from "../i18n-admin";
import { useI18n } from "../i18n";
import { useDisclaimer } from "../i18n-disclaimer";
import { useSaved } from "../saved";
import { useAuth, type User } from "../auth";
import { useAccountT } from "../i18n-account";
import { BookmarkIcon, GridIcon, LogoMark, SearchIcon, ShieldIcon, UserIcon } from "./icons";
import { LangSwitcher } from "./LangSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";

/** True once the page is scrolled a little: the header then gets its border and shadow. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return scrolled;
}

/** A header link: a soft pill, filled when it's the current page. Icon only on phones. */
function NavItem({
  to,
  icon,
  label,
  badge,
  className = "",
}: {
  to: string;
  icon: ReactNode;
  label: string;
  badge?: number;
  className?: string;
}) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        `relative flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm max-sm:px-2 whitespace-nowrap transition-colors duration-300 ${
          isActive ? "bg-subtle font-medium text-fg" : "text-muted hover:bg-subtle hover:text-fg"
        } ${className}`
      }
    >
      <span className="sm:hidden">{icon}</span>
      <span className="hidden sm:inline">{label}</span>
      {!!badge && (
        <span className="flex h-4.5 min-w-4.5 animate-pop items-center justify-center rounded-full bg-fg px-1 text-[11px] leading-none font-medium text-bg tabular-nums max-sm:absolute max-sm:-top-0.5 max-sm:-right-0.5">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </NavLink>
  );
}

/** First letter of the name (or email) on a round badge; the person icon when there's nothing to show. */
function Avatar({ user }: { user: User }) {
  const letter = (user.name || user.email || "").trim().charAt(0).toUpperCase();
  return (
    <span className="flex size-6 items-center justify-center rounded-full bg-fg text-xs font-semibold text-bg">
      {letter || <UserIcon className="size-3.5" />}
    </span>
  );
}

export function Layout() {
  const { t } = useI18n();
  const dc = useDisclaimer();
  const { a } = useAccountT();
  const { ids } = useSaved();
  const { user } = useAuth();
  const { d } = useAdminT();
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  const width = pathname.startsWith("/admin") ? "max-w-5xl" : "max-w-2xl";
  // The home and search pages have the search field right on the page
  const showSearch = pathname !== "/" && !pathname.startsWith("/search");

  return (
    <div className="flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-fg px-4 py-2 text-sm text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.skipToContent}
      </a>

      <header
        className={`sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] bg-bg/80 backdrop-blur-md transition-[border-color,box-shadow] duration-300 ${
          scrolled ? "border-line shadow-[0_1px_12px_rgb(0_0_0/0.04)]" : "border-transparent"
        }`}
      >
        <div className={`mx-auto flex h-14 items-center gap-2 px-3 sm:px-5 ${width}`}>
          <Link to="/" className="group mr-auto flex shrink-0 items-center gap-2 rounded-lg py-1 pr-1">
            <span className="flex size-7 items-center justify-center rounded-lg bg-fg text-bg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
              <LogoMark className="size-4" />
            </span>
            <Wordmark className="max-[380px]:hidden" />
          </Link>

          <nav className="flex items-center gap-0.5 sm:gap-1">
            <NavItem to="/topics" icon={<GridIcon className="size-[18px]" />} label={t.navTopics} />
            <NavItem
              to="/saved"
              icon={<BookmarkIcon className="size-[18px]" />}
              label={t.navSaved}
              badge={ids.length}
            />
            {/* On phones the admin panel is reached from the account page */}
            {user?.role === "admin" && (
              <NavItem to="/admin" icon={<ShieldIcon className="size-[18px]" />} label={d.nav} className="max-sm:hidden" />
            )}
          </nav>

          <span className="mx-1 h-5 w-px bg-line max-sm:hidden" aria-hidden />

          <div className="flex items-center gap-0.5 sm:gap-1">
            {showSearch && (
              <Link
                to="/search"
                aria-label={t.searchLabel}
                title={t.searchLabel}
                className="flex size-8 animate-pop items-center justify-center rounded-full text-muted transition-colors duration-300 hover:bg-subtle hover:text-fg"
              >
                <SearchIcon className="size-[18px]" />
              </Link>
            )}
            <LangSwitcher />
            <ThemeToggle />
            {user !== undefined &&
              (user ? (
                <NavLink
                  to="/account"
                  aria-label={a.navAccount}
                  title={a.navAccount}
                  className={({ isActive }) =>
                    `ml-0.5 flex size-8 items-center justify-center rounded-full transition-[box-shadow,transform] duration-300 hover:scale-105 ${
                      isActive ? "ring-2 ring-line" : ""
                    }`
                  }
                >
                  <Avatar user={user} />
                </NavLink>
              ) : (
                <NavLink
                  to="/login"
                  title={a.navLogin}
                  className="ml-1 flex h-8 items-center justify-center rounded-full bg-fg px-3.5 text-sm font-medium whitespace-nowrap text-bg transition-[opacity,transform] duration-300 hover:opacity-85 active:scale-[0.97] max-sm:w-8 max-sm:px-0"
                >
                  {/* Icon only on phones, like the other header buttons: the text doesn't fit there */}
                  <UserIcon className="size-[18px] sm:hidden" />
                  <span className="max-sm:sr-only">{a.navLogin}</span>
                </NavLink>
              ))}
          </div>
        </div>
      </header>

      {/* The admin panel's lists need more room than reading a guide */}
      <main id="main" className={`mx-auto w-full flex-1 px-5 py-12 sm:py-16 ${width}`}>
        {/* Each page fades in gently when the address changes */}
        <div key={pathname} className="animate-page">
          <Outlet />
        </div>
      </main>

      <footer className={`mx-auto w-full px-5 py-8 text-sm text-muted ${width}`}>
        {t.footer}{" "}
        <Link to="/disclaimer" className="soft-underline text-fg">
          {dc.title}
        </Link>
      </footer>
    </div>
  );
}
