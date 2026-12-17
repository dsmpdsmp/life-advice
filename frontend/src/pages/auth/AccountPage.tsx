import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { api, ApiError, send } from "../../api";
import { formatPhone, pendingContact, useAuth, type User } from "../../auth";
import { useCountdown, useLoad } from "../../hooks";
import { useI18n } from "../../i18n";
import { useAccountT } from "../../i18n-account";
import { useAdminT } from "../../i18n-admin";
import { Button, CodeField, Field, FormError, Notice, PasswordField, TextButton } from "../../components/form";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-sm text-muted">{title}</h2>
      {children}
    </section>
  );
}

export function AccountPage() {
  const { a } = useAccountT();
  const { d } = useAdminT();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;

  if (user === undefined) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: "/account" }} />;
  const pending = pendingContact(user);

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{user.name || a.accountTitle}</h1>
      <p className="mt-2 text-muted">
        {user.email ?? (user.phone && formatPhone(user.phone))}
        {/* The account ID is what the make-admin command takes */}
        <span className="tabular-nums"> · {a.accountId(user.id)}</span>
      </p>
      {user.role === "admin" && (
        <Link to="/admin" className="mt-4 inline-block text-sm underline underline-offset-4">
          {d.title} →
        </Link>
      )}
      {notice === "verified" && (
        <div className="mt-4">
          <Notice>{a.verifiedDone}</Notice>
        </div>
      )}
      {pending && (
        <p className="mt-6 border-l-2 border-warn pl-4 text-sm leading-relaxed">
          {a.verifyBanner}{" "}
          <Link to="/verify" className="underline underline-offset-4">
            {a.verifyBannerLink}
          </Link>
        </p>
      )}

      <Section title={a.inProgress}>
        <InProgressList />
      </Section>
      <Section title={a.profile}>
        <ProfileForm user={user} />
      </Section>
      <Section title={a.contacts}>
        <ContactList user={user} />
      </Section>
      <Section title={a.changePassword}>
        <PasswordForm />
      </Section>

      <div className="mt-12 border-t border-line pt-6">
        <Button
          type="button"
          variant="quiet"
          onClick={async () => {
            // Leave first, or this page sends the signed-out visitor to the login form
            navigate("/", { replace: true });
            await logout();
          }}
        >
          {a.logout}
        </Button>
      </div>

      <details className="group mt-12">
        <summary className="cursor-pointer text-sm text-muted hover:text-fg">{a.deleteTitle}</summary>
        <div className="mt-4">
          <DeleteForm />
        </div>
      </details>
    </div>
  );
}

/** Guides with some steps ticked off, newest first. Shared with the account menu. */
export function InProgressList({ onPick }: { onPick?: () => void }) {
  const { lang } = useI18n();
  const { a } = useAccountT();
  const list = useLoad(async () => {
    const { progress } = await send<{
      progress: { guideId: number; done: number[]; total: number }[];
    }>("GET", "/me/progress");
    const guides = await api.guidesByIds(
      lang,
      progress.map((p) => p.guideId),
    );
    return progress.flatMap((p) => {
      const g = guides.items.find((x) => x.id === p.guideId);
      return g ? [{ guide: g, done: p.done.length, total: p.total }] : [];
    });
  }, [lang]);

  return (
    <>
      {list.data && list.data.length === 0 && <p className="text-muted">{a.inProgressEmpty}</p>}
      {list.data && list.data.length > 0 && (
        <ul className="border-t border-line">
          {list.data.map((x) => (
            <li key={x.guide.id} className="border-b border-line">
              <Link
                to={`/guides/${x.guide.id}`}
                onClick={onPick}
                className="group flex items-baseline justify-between gap-4 py-4"
              >
                <span className="group-hover:underline group-hover:underline-offset-4">{x.guide.title}</span>
                <span className="shrink-0 text-sm text-muted tabular-nums">{a.stepsDone(x.done, x.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ProfileForm({ user }: { user: User }) {
  const { a, errorText } = useAccountT();
  const { setUser } = useAuth();
  const [name, setName] = useState(user.name ?? "");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await send<{ user: User }>("PATCH", "/me", { name });
      setUser(r.user);
      setMsg({ ok: a.savedOk });
    } catch (err) {
      setMsg({ error: errorText(err) });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <Field
        label={a.nameField}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setMsg({});
        }}
        autoComplete="name"
        maxLength={60}
      />
      <FormError>{msg.error}</FormError>
      <Notice>{msg.ok}</Notice>
      <Button busy={busy} variant="quiet">
        {a.save}
      </Button>
      <p className="text-sm text-muted">{a.languageNote}</p>
    </form>
  );
}

export function ContactList({ user }: { user: User }) {
  const { a, errorText } = useAccountT();
  const { setUser } = useAuth();
  const [editing, setEditing] = useState<"email" | "phone" | null>(null);
  const [error, setError] = useState("");

  const rows = [
    {
      kind: "email" as const,
      label: a.email,
      value: user.email,
      ok: user.emailVerified,
    },
    {
      kind: "phone" as const,
      label: a.phone,
      value: user.phone && formatPhone(user.phone),
      ok: user.phoneVerified,
    },
  ];

  async function remove(kind: "email" | "phone") {
    setError("");
    try {
      const r = await send<{ user: User }>("DELETE", "/me/contact", { kind });
      setUser(r.user);
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <>
      <ul className="border-t border-line">
        {rows.map((row) => {
          const other = rows.find((r) => r.kind !== row.kind)!;
          return (
            <li key={row.kind} className="border-b border-line py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="text-sm text-muted">{row.label}</p>
                  <p className="mt-0.5">
                    <span className="break-all">{row.value ?? "—"}</span>
                    {row.value && (
                      <span className={`ml-2 text-sm whitespace-nowrap ${row.ok ? "text-accent" : "text-warn"}`}>
                        {row.ok ? a.verified : a.notVerified}
                      </span>
                    )}
                  </p>
                </div>
                {editing !== row.kind && (
                  <div className="flex gap-4 text-muted">
                    {row.value && !row.ok && (
                      <Link to="/verify" className="text-sm underline underline-offset-4 hover:text-fg">
                        {a.confirm}
                      </Link>
                    )}
                    <TextButton onClick={() => setEditing(row.kind)}>{row.value ? a.change : a.add}</TextButton>
                    {row.value && other.value && other.ok && (
                      <TextButton onClick={() => remove(row.kind)}>{a.remove}</TextButton>
                    )}
                  </div>
                )}
              </div>
              {editing === row.kind && <ContactEditor kind={row.kind} onClose={() => setEditing(null)} />}
            </li>
          );
        })}
      </ul>
      <div className="mt-3">
        <FormError>{error}</FormError>
      </div>
    </>
  );
}

/** Adds or replaces an email/phone: send a code to the new one, then enter it. */
function ContactEditor({ kind, onClose }: { kind: "email" | "phone"; onClose: () => void }) {
  const { a, errorText } = useAccountT();
  const { setUser } = useAuth();
  const [login, setLogin] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const resend = useCountdown();

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ resendAfter: number }>("POST", "/me/contact", {
        login,
      });
      resend.start(r.resendAfter);
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) resend.start(err.retryAfter);
      setError(errorText(err));
    }
    setBusy(false);
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await send<{ user: User }>("POST", "/me/contact/confirm", {
        login,
        code,
      });
      setUser(r.user);
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 max-w-sm space-y-4">
      {!sent ? (
        <form onSubmit={sendCode} className="space-y-4">
          <Field
            label={kind === "email" ? a.newEmail : a.newPhone}
            type={kind === "email" ? "email" : "tel"}
            autoComplete={kind === "email" ? "email" : "tel"}
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoFocus
            required
          />
          <FormError>{error}</FormError>
          <div className="flex items-center gap-5">
            <Button busy={busy}>{a.sendCode}</Button>
            <TextButton onClick={onClose} className="text-muted">
              {a.cancel}
            </TextButton>
          </div>
        </form>
      ) : (
        <form onSubmit={confirm} className="space-y-4">
          <p className="text-sm text-muted">{a.codeSentTo(login.trim())}</p>
          <CodeField label={a.codeField} value={code} onChange={setCode} />
          <FormError>{error}</FormError>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button busy={busy} disabled={code.length !== 6}>
              {a.confirm}
            </Button>
            <TextButton onClick={() => sendCode()} disabled={resend.left > 0 || busy} className="text-muted">
              {resend.left > 0 ? a.resendIn(resend.left) : a.resend}
            </TextButton>
            <TextButton onClick={onClose} className="text-muted">
              {a.cancel}
            </TextButton>
          </div>
        </form>
      )}
    </div>
  );
}

export function PasswordForm() {
  const { a, errorText } = useAccountT();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg({});
    try {
      await send("POST", "/me/password", { current, next });
      setCurrent("");
      setNext("");
      setMsg({ ok: a.passwordChanged });
    } catch (err) {
      setMsg({ error: errorText(err) });
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <PasswordField
        label={a.currentPassword}
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        autoComplete="current-password"
        required
      />
      <PasswordField
        label={a.newPassword}
        hint={a.passwordHint}
        value={next}
        onChange={(e) => setNext(e.target.value)}
        autoComplete="new-password"
        minLength={8}
        maxLength={200}
        required
      />
      <FormError>{msg.error}</FormError>
      <Notice>{msg.ok}</Notice>
      <Button busy={busy} variant="quiet">
        {a.changePassword}
      </Button>
    </form>
  );
}

export function DeleteForm() {
  const { a, errorText } = useAccountT();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await send("DELETE", "/me", { password });
      navigate("/", { replace: true });
      setUser(null);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="max-w-sm space-y-4">
      <p className="text-sm leading-relaxed text-muted">{a.deleteNote}</p>
      <PasswordField
        label={a.password}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        autoComplete="current-password"
        required
      />
      <FormError>{error}</FormError>
      <Button busy={busy} variant="danger">
        {a.deleteSubmit}
      </Button>
    </form>
  );
}
