import { useId, useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { useAccountT } from "../i18n-account";

const inputClass =
  "h-11 w-full rounded-lg border border-line bg-bg px-3.5 text-base placeholder:text-muted focus:border-fg focus:outline-none disabled:opacity-60";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: ReactNode;
  /** Shown after the label in muted text, e.g. "optional". */
  note?: string;
};

export function Field({ label, hint, note, className = "", ...input }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm">
        {label}
        {note && <span className="text-muted"> · {note}</span>}
      </label>
      <input id={id} className={inputClass} aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

export function PasswordField({ label, hint, className = "", ...input }: FieldProps) {
  const id = useId();
  const { a } = useAccountT();
  const [shown, setShown] = useState(false);
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          className={`${inputClass} pr-24`}
          aria-describedby={hint ? `${id}-hint` : undefined}
          {...input}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? a.hidePassword : a.showPassword}
          className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted hover:text-fg"
        >
          {shown ? a.hide : a.show}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A 6-digit code input that opens the number pad on phones and accepts SMS autofill. */
export function CodeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="\d{6}"
      maxLength={6}
      required
      autoFocus
      className="[&_input]:font-mono [&_input]:tracking-[0.3em]"
    />
  );
}

export function Button({
  children,
  busy,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean; variant?: "primary" | "quiet" | "danger" }) {
  const styles = {
    primary: "bg-fg text-bg hover:opacity-90",
    quiet: "border border-line hover:border-fg",
    danger: "border border-warn text-warn hover:bg-warn hover:text-bg",
  }[variant];
  return (
    <button
      type="submit"
      disabled={busy || props.disabled}
      className={`inline-flex h-11 items-center justify-center rounded-lg px-5 text-sm font-medium transition duration-300 ease-out active:scale-[0.98] disabled:opacity-60 ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** A plain text button that looks like a link. */
export function TextButton({ className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`text-sm underline underline-offset-4 hover:text-fg disabled:no-underline disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}

export function FormError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-warn">
      {children}
    </p>
  );
}

export function Notice({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="status" className="text-sm text-accent">
      {children}
    </p>
  );
}
