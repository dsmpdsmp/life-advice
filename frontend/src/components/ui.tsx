import type { ReactNode } from "react";
import { useI18n } from "../i18n";

export function Label({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-sm text-muted">{children}</h2>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-subtle ${className}`} />;
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-5 border-t border-line pt-5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-5/6" />
        </div>
      ))}
    </div>
  );
}

export function ErrorNote() {
  const { t } = useI18n();
  return <p className="text-muted">{t.loadError}</p>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-t border-line py-12">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}
