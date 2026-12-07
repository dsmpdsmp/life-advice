import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { ApiError, send } from "../../api";
import { formatPhone, pendingContact, useAuth, type User } from "../../auth";
import { useCountdown } from "../../hooks";
import { useAccountT } from "../../i18n-account";
import { Button, CodeField, FormError, Notice, TextButton } from "../../components/form";
import { AuthShell } from "./AuthShell";

export function VerifyPage() {
  const { a, errorText } = useAccountT();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  // Coming straight from sign-up, a code was just sent
  const justSent = (useLocation().state as { sent?: boolean } | null)?.sent;
  const resend = useCountdown(justSent ? 60 : 0);
  const [code, setCode] = useState("");
  const [error, setError] = useState(justSent === false ? a.errors.delivery_failed : "");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  if (user === undefined) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: "/verify" }} />;
  const contact = pendingContact(user);
  if (!contact) return <Navigate to="/account" replace />;
  const shown = contact.kind === "phone" ? formatPhone(contact.value) : contact.value;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ user: User }>("POST", "/auth/verify", { kind: contact!.kind, code });
      // Leave first: with the contact confirmed this page would redirect on its own, without the notice
      navigate("/account", { replace: true, state: { notice: "verified" } });
      setUser(r.user);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  async function sendAgain() {
    setError("");
    setInfo("");
    try {
      const r = await send<{ resendAfter: number }>("POST", "/auth/verify/send", { kind: contact!.kind });
      resend.start(r.resendAfter);
      setInfo(a.codeSentTo(shown));
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) resend.start(err.retryAfter);
      setError(errorText(err));
    }
  }

  return (
    <AuthShell title={a.verifyTitle} note={a.verifySent(shown)}>
      <form onSubmit={submit} className="space-y-5">
        <CodeField label={a.codeField} value={code} onChange={setCode} />
        <FormError>{error}</FormError>
        <Notice>{info}</Notice>
        <Button busy={busy} disabled={code.length !== 6}>
          {a.verifySubmit}
        </Button>
      </form>
      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-muted">
        <TextButton onClick={sendAgain} disabled={resend.left > 0}>
          {resend.left > 0 ? a.resendIn(resend.left) : a.resend}
        </TextButton>
        <Link to="/account" className="text-sm hover:text-fg">
          {a.later}
        </Link>
      </div>
    </AuthShell>
  );
}
