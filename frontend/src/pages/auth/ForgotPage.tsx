import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { send } from "../../api";
import { useAuth, type User } from "../../auth";
import { useCountdown } from "../../hooks";
import { useI18n } from "../../i18n";
import { useAccountT } from "../../i18n-account";
import { Button, CodeField, Field, FormError, PasswordField, TextButton } from "../../components/form";
import { AuthShell } from "./AuthShell";

/** Two steps: ask for a code, then enter it with a new password. */
export function ForgotPage() {
  const { lang } = useI18n();
  const { a, errorText } = useAccountT();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [login, setLogin] = useState((useLocation().state as { login?: string } | null)?.login ?? "");
  const [step, setStep] = useState<"ask" | "confirm">("ask");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [finished, setFinished] = useState(false);
  const resend = useCountdown();

  if (user && !finished) return <Navigate to="/account" replace />;

  async function request(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ resendAfter: number }>("POST", "/auth/reset/request", { login, locale: lang });
      resend.start(r.resendAfter);
      setStep("confirm");
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ user: User }>("POST", "/auth/reset/confirm", { login, code, password });
      setFinished(true);
      setUser(r.user);
      navigate("/account", { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  if (step === "ask") {
    return (
      <AuthShell title={a.forgotTitle} note={a.forgotNote}>
        <form onSubmit={request} className="space-y-5">
          <Field
            label={a.loginField}
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
          <FormError>{error}</FormError>
          <Button busy={busy}>{a.forgotSend}</Button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={a.forgotTitle} note={a.forgotSentTo(login.trim())}>
      <form onSubmit={confirm} className="space-y-5">
        {/* Lets password managers file the new password under the right login */}
        <input type="text" name="username" value={login} autoComplete="username" readOnly hidden />
        <CodeField label={a.codeField} value={code} onChange={setCode} />
        <PasswordField
          label={a.newPassword}
          hint={a.passwordHint}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          maxLength={200}
          required
        />
        <FormError>{error}</FormError>
        <Button busy={busy} disabled={code.length !== 6}>
          {a.forgotSubmit}
        </Button>
      </form>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-muted">
        <TextButton onClick={() => request()} disabled={resend.left > 0 || busy}>
          {resend.left > 0 ? a.resendIn(resend.left) : a.resend}
        </TextButton>
        <TextButton
          onClick={() => {
            setStep("ask");
            setCode("");
            setError("");
          }}
        >
          {a.otherLogin}
        </TextButton>
      </div>
    </AuthShell>
  );
}
