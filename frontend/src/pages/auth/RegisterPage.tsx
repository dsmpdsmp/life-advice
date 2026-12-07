import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { send } from "../../api";
import { useAuth, type User } from "../../auth";
import { useI18n } from "../../i18n";
import { useAccountT } from "../../i18n-account";
import { Button, Field, FormError, PasswordField } from "../../components/form";
import { AuthShell } from "./AuthShell";

export function RegisterPage() {
  const { lang } = useI18n();
  const { a, errorText } = useAccountT();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Already signed in (and not just now): nothing to register
  if (user && !done) return <Navigate to="/account" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ user: User; codeSent: boolean }>("POST", "/auth/register", {
        login,
        password,
        name,
        locale: lang,
      });
      setDone(true);
      setUser(r.user);
      navigate("/verify", { replace: true, state: { sent: r.codeSent } });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell title={a.registerTitle} note={a.registerNote}>
      <form onSubmit={submit} className="space-y-5">
        <Field
          label={a.nameField}
          note={a.optional}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          maxLength={60}
        />
        <Field
          label={a.loginField}
          hint={a.loginHint}
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          autoComplete="username"
          required
        />
        <PasswordField
          label={a.password}
          hint={a.passwordHint}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          maxLength={200}
          required
        />
        <FormError>{error}</FormError>
        <Button busy={busy}>{a.registerSubmit}</Button>
      </form>
      <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
        {a.haveAccount}{" "}
        <Link to="/login" className="text-fg underline underline-offset-4">
          {a.toLogin}
        </Link>
      </p>
    </AuthShell>
  );
}
