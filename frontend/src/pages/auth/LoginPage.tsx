import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { send } from "../../api";
import { useAuth, type User } from "../../auth";
import { useAccountT } from "../../i18n-account";
import { Button, Field, FormError, PasswordField } from "../../components/form";
import { AuthShell } from "./AuthShell";

/** Where to go after signing in: the page that sent the visitor here, else the account. */
export function useReturnTo() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  return from && from.startsWith("/") && !from.startsWith("//") ? from : "/account";
}

export function LoginPage() {
  const { a, errorText } = useAccountT();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const returnTo = useReturnTo();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={returnTo} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ user: User }>("POST", "/auth/login", { login, password });
      setUser(r.user);
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell title={a.loginTitle}>
      <form onSubmit={submit} className="space-y-5">
        <Field
          label={a.loginField}
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          autoComplete="username"
          autoFocus
          required
        />
        <PasswordField
          label={a.password}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <FormError>{error}</FormError>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button busy={busy}>{a.loginSubmit}</Button>
          <Link to="/forgot" state={{ login }} className="text-sm text-muted hover:text-fg">
            {a.forgot}
          </Link>
        </div>
      </form>
      <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
        {a.noAccount}{" "}
        <Link to="/register" className="text-fg underline underline-offset-4">
          {a.toRegister}
        </Link>
      </p>
    </AuthShell>
  );
}
