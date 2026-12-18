import type { ReactNode } from "react";

/*
 * Line icons for the sections, in the same style as icons.tsx (24×24, 1.6 stroke).
 * A section created in the admin panel with a new slug gets the house icon.
 */

const paths: Record<string, ReactNode> = {
  // Сантехника: a drop of water
  plumbing: (
    <>
      <path d="M12 3.5c-3.2 4.2-5.5 7.3-5.5 10.2a5.5 5.5 0 0 0 11 0c0-2.9-2.3-6-5.5-10.2Z" />
      <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
    </>
  ),
  // Электрика: a lightning bolt
  electrics: <path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12L13 3Z" />,
  // Стены и двери: a door
  repair: (
    <>
      <path d="M6.5 20.5V4.5a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5v16" />
      <path d="M4 20.5h16" />
      <path d="M14.5 12.5h.01" strokeWidth={2.4} />
    </>
  ),
  // Окна: a window with a cross frame
  windows: (
    <>
      <rect x="4.5" y="3.5" width="15" height="17" rx="1.5" />
      <path d="M12 3.5v17M4.5 12h15" />
    </>
  ),
  // Бытовая техника: a plug
  appliances: (
    <>
      <path d="M9 3v4M15 3v4" />
      <path d="M6.5 7h11v3.5a5.5 5.5 0 0 1-11 0V7Z" />
      <path d="M12 16v5" />
    </>
  ),
  // Уборка: sparkles
  cleaning: (
    <>
      <path d="M10 3.5l1.5 4.3 4.3 1.5-4.3 1.5L10 15.1l-1.5-4.3-4.3-1.5 4.3-1.5L10 3.5Z" />
      <path d="M17.5 13.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
    </>
  ),
  // Стирка и одежда: a washing machine
  laundry: (
    <>
      <rect x="4.5" y="3" width="15" height="18" rx="2" />
      <path d="M4.5 7.5h15" />
      <circle cx="12" cy="14" r="4" />
      <path d="M7.5 5.25h.01M10 5.25h.01" strokeWidth={2.2} />
    </>
  ),
  // Мебель и мелкий ремонт: a sofa
  furniture: (
    <>
      <path d="M5.5 10.5V8a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3v2.5" />
      <path d="M3.5 12a1.5 1.5 0 0 1 3 0v2h11v-2a1.5 1.5 0 0 1 3 0v5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-5Z" />
      <path d="M6 18v2M18 18v2" />
    </>
  ),
  // Кухня: a pot with a lid
  kitchen: (
    <>
      <path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-6Z" />
      <path d="M2.5 11H5M19 11h2.5" />
      <path d="M4.5 8.5h15" />
      <path d="M10.5 8.5V7a1.5 1.5 0 0 1 3 0v1.5" />
    </>
  ),
  // Отопление и климат: a radiator
  heating: (
    <>
      <rect x="4" y="6" width="16" height="12" rx="2" />
      <path d="M8 6v12M12 6v12M16 6v12" />
      <path d="M6.5 18v2.5M17.5 18v2.5" />
      <path d="M2 8.5h2" />
    </>
  ),
  // Безопасность: a shield with a check mark
  safety: (
    <>
      <path d="M12 3 5 5.8v5.4c0 4.4 3 8.2 7 9.8 4-1.6 7-5.4 7-9.8V5.8L12 3Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  // Ремонт квартиры: a paint roller
  renovation: (
    <>
      <rect x="4" y="3.5" width="13" height="5" rx="1.5" />
      <path d="M17 6h2.5v4.5H11V14" />
      <rect x="9.5" y="14" width="3" height="6.5" rx="1" />
    </>
  ),
  // Справочник материалов: a paint tin with a drip
  materials: (
    <>
      <path d="M4.5 8.5h12v10a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5v-10Z" />
      <ellipse cx="10.5" cy="8.5" rx="6" ry="2.5" />
      <path d="M16.5 9.5c1.7.2 2.8 1.2 2.8 3v2.8" />
      <path d="M8 14.5h5" />
    </>
  ),
  // Планировщик мебели: a floor plan with a door swing
  planner: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="1.5" />
      <path d="M3.5 12h7.5V3.5" />
      <path d="M14 20.5v-5.5h6.5" />
      <path d="M11 12a4 4 0 0 1 4 4" />
    </>
  ),
};

// Any other section: a house
const fallback = <path d="M4 10.5 12 4l8 6.5V20h-5v-5.5H9V20H4v-9.5Z" />;

export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {paths[slug] ?? fallback}
    </svg>
  );
}

/** The icon in a soft rounded tile, as shown in section lists. */
export function CategoryTile({ slug, size = "sm" }: { slug: string; size?: "sm" | "lg" }) {
  const box = size === "lg" ? "size-12 rounded-xl" : "size-9 rounded-lg";
  const icon = size === "lg" ? "size-6" : "size-[18px]";
  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-subtle text-muted transition-[color,transform] duration-300 group-hover:scale-105 group-hover:text-fg ${box}`}
    >
      <CategoryIcon slug={slug} className={icon} />
    </span>
  );
}
