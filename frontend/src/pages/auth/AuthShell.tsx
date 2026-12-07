import type { ReactNode } from "react";

/** Narrow column for the sign-in pages. */
export function AuthShell({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="max-w-sm">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {note && <p className="mt-3 leading-relaxed text-muted">{note}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}
