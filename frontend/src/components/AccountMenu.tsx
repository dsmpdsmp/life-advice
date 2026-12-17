import { useEffect, useId, useRef, useState } from "react";
import type { FocusEvent, KeyboardEvent, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { formatPhone, pendingContact, useAuth, type User } from "../auth";
import { useAccountT } from "../i18n-account";
import { useAdminT } from "../i18n-admin";
import { ContactList, DeleteForm, InProgressList, PasswordForm, ProfileForm } from "../pages/auth/AccountPage";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  KeyIcon,
  LogoutIcon,
  MailIcon,
  PenIcon,
  ProgressIcon,
  ShieldIcon,
  TrashIcon,
  UserIcon,
} from "./icons";

/** First letter of the name (or email) on a round badge; the person icon when there's nothing to show. */
export function Avatar({ user, large = false }: { user: User; large?: boolean }) {
  const letter = (user.name || user.email || "").trim().charAt(0).toUpperCase();
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-fg font-semibold text-bg ${
        large ? "size-10 text-base" : "size-6 text-xs"
      }`}
    >
      {letter || <UserIcon className={large ? "size-5" : "size-3.5"} />}
    </span>
  );
}

type Panel = "progress" | "profile" | "contacts" | "password" | "delete";
type View = "root" | Panel;

const itemClass =
  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors duration-200 hover:bg-subtle focus-visible:bg-subtle focus:outline-none";

/**
 * The avatar in the header opens this panel instead of a separate account page.
 * Its list leads to small sub-panels (name, email and phone, password, ...) that
 * slide in place, so every account setting is a click away from any page.
 */
export function AccountMenu({ user }: { user: User }) {
  const { a } = useAccountT();
  const { d } = useAdminT();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("root");
  // Which way the last move went: forward into a panel or back to the list
  const [dir, setDir] = useState<"next" | "back">("next");
  const viewRef = useRef(view);
  viewRef.current = view;
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Partial<Record<string, HTMLElement | null>>>({});
  const lastPanel = useRef<string>("");
  const panelId = useId();
  const pending = pendingContact(user);
  const contact = user.email ?? (user.phone && formatPhone(user.phone));

  // Any page change (a guide picked, the verify page) folds the menu away
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    // Escape is heard on the whole page: a form's button drops focus to the body while it's busy
    const onEscape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (viewRef.current === "root") close();
      else go("root");
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  // Keep the keyboard where the eye goes: the back button in a panel, the item just left in the list
  useEffect(() => {
    if (!open) return;
    if (view === "root") (itemRefs.current[lastPanel.current] ?? firstItem())?.focus();
    else backRef.current?.focus();
  }, [open, view]);

  function firstItem() {
    return boxRef.current?.querySelector<HTMLElement>("[data-menu-item]");
  }

  function toggle() {
    setView("root");
    lastPanel.current = "";
    setOpen((o) => !o);
  }

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function go(next: View) {
    if (next !== "root") lastPanel.current = next;
    setDir(next === "root" ? "back" : "next");
    setView(next);
  }

  async function signOut() {
    close(false);
    // Leave pages that need an account first, or they bounce the visitor to the login form
    if (pathname.startsWith("/account") || pathname.startsWith("/admin")) navigate("/", { replace: true });
    await logout();
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (view !== "root" || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const items = [...(boxRef.current?.querySelectorAll<HTMLElement>("[data-menu-item]") ?? [])].filter(
      (el) => el.offsetParent !== null,
    );
    const i = items.findIndex((el) => el === document.activeElement);
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  }

  // Tabbing out of the panel folds it, like a click outside
  function onBlur(e: FocusEvent<HTMLDivElement>) {
    const to = e.relatedTarget as Node | null;
    if (open && to && !boxRef.current?.contains(to)) setOpen(false);
  }

  const item = (panel: Panel, icon: ReactNode, label: string, detail?: ReactNode) => (
    <button
      ref={(el) => {
        itemRefs.current[panel] = el;
      }}
      type="button"
      data-menu-item
      onClick={() => go(panel)}
      className={`${itemClass} group`}
    >
      <span className="text-muted transition-colors duration-200 group-hover:text-fg">{icon}</span>
      <span className="flex-1">{label}</span>
      {detail}
      <ChevronRightIcon className="size-4 text-muted transition-transform duration-300 group-hover:translate-x-0.5" />
    </button>
  );

  const titles: Record<Panel, string> = {
    progress: a.inProgress,
    profile: a.profile,
    contacts: a.contactsMenu,
    password: a.changePassword,
    delete: a.deleteTitle,
  };

  return (
    <div ref={boxRef} className="relative ml-0.5" onKeyDown={onKey} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={a.accountMenu}
        title={a.navAccount}
        className={`relative flex size-8 items-center justify-center rounded-full transition-[box-shadow,transform] duration-300 hover:scale-105 ${
          open ? "ring-2 ring-line" : ""
        }`}
      >
        <Avatar user={user} />
        {pending && (
          <span className="absolute top-0.5 right-0.5 size-2 rounded-full bg-warn ring-2 ring-bg" aria-hidden />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={a.accountMenu}
          className="absolute top-full right-0 z-40 mt-2 max-h-[calc(100dvh-5rem-env(safe-area-inset-top))] w-80 origin-top-right animate-pop overflow-x-hidden overflow-y-auto overscroll-contain rounded-2xl border border-line bg-bg shadow-lg max-sm:fixed max-sm:inset-x-3 max-sm:w-auto"
        >
          {view === "root" ? (
            <div key="root" className={dir === "back" ? "animate-slide-back" : ""}>
              <div className="flex items-center gap-3 border-b border-line px-4 py-4">
                <Avatar user={user} large />
                <div className="min-w-0">
                  <p className={`truncate font-medium ${user.name ? "" : "text-muted"}`}>{user.name || a.nameEmpty}</p>
                  <p className="truncate text-sm text-muted">
                    {contact}
                    <span className="tabular-nums"> · {a.accountId(user.id)}</span>
                  </p>
                </div>
              </div>

              {pending && (
                <p className="mx-4 mt-3 border-l-2 border-warn pl-3 text-sm leading-relaxed">
                  {a.verifyBanner}{" "}
                  <Link to="/verify" className="underline underline-offset-4">
                    {a.verifyBannerLink}
                  </Link>
                </p>
              )}

              <div className="p-1.5">
                {item("progress", <ProgressIcon className="size-[18px]" />, a.inProgress)}
                {item(
                  "profile",
                  <PenIcon className="size-[18px]" />,
                  a.profile,
                  user.name && <span className="max-w-24 truncate text-muted">{user.name}</span>,
                )}
                {item(
                  "contacts",
                  <MailIcon className="size-[18px]" />,
                  a.contactsMenu,
                  pending && <span role="img" className="size-2 rounded-full bg-warn" aria-label={a.notVerified} />,
                )}
                {item("password", <KeyIcon className="size-[18px]" />, a.changePassword)}
                {/* Only on phones: wider screens have the admin link in the header */}
                {user.role === "admin" && (
                  <Link to="/admin" data-menu-item className={`${itemClass} group sm:hidden`}>
                    <ShieldIcon className="size-[18px] text-muted transition-colors duration-200 group-hover:text-fg" />
                    <span className="flex-1">{d.title}</span>
                  </Link>
                )}
              </div>

              <div className="border-t border-line p-1.5">
                <button type="button" data-menu-item onClick={signOut} className={`${itemClass} group`}>
                  <LogoutIcon className="size-[18px] text-muted transition-colors duration-200 group-hover:text-fg" />
                  <span className="flex-1">{a.logout}</span>
                </button>
                <button
                  ref={(el) => {
                    itemRefs.current.delete = el;
                  }}
                  type="button"
                  data-menu-item
                  onClick={() => go("delete")}
                  className={`${itemClass} text-muted hover:text-warn focus-visible:text-warn`}
                >
                  <TrashIcon className="size-[18px]" />
                  <span className="flex-1">{a.deleteTitle}</span>
                </button>
              </div>
            </div>
          ) : (
            <div key={view} className="animate-slide-next">
              <div className="flex items-center gap-1 border-b border-line px-1.5 py-1.5">
                <button
                  ref={backRef}
                  type="button"
                  onClick={() => go("root")}
                  aria-label={a.back}
                  title={a.back}
                  className="flex size-9 items-center justify-center rounded-lg text-muted transition-colors duration-200 hover:bg-subtle hover:text-fg focus-visible:bg-subtle focus:outline-none"
                >
                  <ChevronLeftIcon className="size-5" />
                </button>
                <h2 className="text-sm font-medium">{titles[view]}</h2>
              </div>
              <div className="px-4 pb-4 [&_ul]:border-t-0 [&>form]:pt-4 [&>p]:pt-4">
                {view === "progress" && <InProgressList onPick={() => close(false)} />}
                {view === "profile" && <ProfileForm user={user} />}
                {view === "contacts" && <ContactList user={user} />}
                {view === "password" && <PasswordForm />}
                {view === "delete" && <DeleteForm />}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
