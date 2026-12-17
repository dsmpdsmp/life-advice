import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { send } from "./api";
import { useI18n } from "./i18n";

export type User = {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  locale: string;
  role: "user" | "admin";
  createdAt: string;
};

type Auth = {
  /** undefined while the first check is running, null when signed out. */
  user: User | null | undefined;
  setUser: (u: User | null) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

/** An email or phone that still needs a code, or null. */
export function pendingContact(u: User): { kind: "email" | "phone"; value: string } | null {
  if (u.email && !u.emailVerified) return { kind: "email", value: u.email };
  if (u.phone && !u.phoneVerified) return { kind: "phone", value: u.phone };
  return null;
}

/**
 * "+77011234567" → "+7 701 123 45 67" for Kazakh/Russian numbers,
 * "+380671234567" → "+380 67 123 45 67" for Ukrainian ones, as is otherwise.
 */
export function formatPhone(p: string) {
  const m = p.match(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/);
  if (m) return `+7 ${m[1]} ${m[2]} ${m[3]} ${m[4]}`;
  const ua = p.match(/^\+380(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return ua ? `+380 ${ua[1]} ${ua[2]} ${ua[3]} ${ua[4]}` : p;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    send<{ user: User | null }>("GET", "/me")
      .then((r) => setUser(r.user))
      .catch(() => setUser(null));
  }, []);

  // Codes are sent in the account's language, so keep it in step with the site's
  useEffect(() => {
    if (!user || user.locale === lang) return;
    send<{ user: User }>("PATCH", "/me", { locale: lang })
      .then((r) => setUser(r.user))
      .catch(() => undefined);
  }, [user, lang]);

  const logout = useCallback(async () => {
    await send("POST", "/auth/logout").catch(() => undefined);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, setUser, logout }), [user, logout]);
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
