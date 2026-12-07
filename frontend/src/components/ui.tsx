import type { ReactNode } from "react";

export const difficultyLabel = (d: number) => ["Легко", "Средне", "Сложно"][d - 1] ?? "Легко";

export function minutesLabel(m: number) {
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} ч ${rest} мин` : `${h} ч`;
}

export function plural(n: number, [one, few, many]: [string, string, string]) {
  const m10 = n % 10;
  const m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  return `${n} ${word}`;
}

export const guidesCount = (n: number) => plural(n, ["инструкция", "инструкции", "инструкций"]);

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
  return <p className="text-muted">Не удалось загрузить. Обновите страницу или попробуйте позже.</p>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-t border-line py-12">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-muted">{children}</div>}
    </div>
  );
}
