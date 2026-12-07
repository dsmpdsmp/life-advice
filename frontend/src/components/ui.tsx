import { Link } from "react-router";
import type { ReactNode } from "react";

export function Chip({ to, children, active }: { to: string; children: ReactNode; active?: boolean }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm transition-colors ${
        active
          ? "bg-mint-400 text-mint-950"
          : "bg-forest-800 text-sage-200 hover:bg-forest-700"
      }`}
    >
      {children}
    </Link>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-lg font-semibold text-sage-50">{children}</h2>
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-forest-800 ${className}`} />;
}

export function ErrorNote({ children = "Не удалось загрузить данные. Обновите страницу или попробуйте позже." }: { children?: ReactNode }) {
  return (
    <p className="rounded-xl border border-forest-700 bg-forest-850 px-5 py-4 text-sage-400">{children}</p>
  );
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-forest-700 px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-sm text-sage-400">{text}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
