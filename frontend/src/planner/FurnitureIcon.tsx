import type { FurnitureType } from "./types";

/*
 * Line icons for the furniture picker: each piece seen from the front, drawn on a 24 × 24 grid
 * with one stroke width, so they read as one set in either theme (they take the text colour).
 */

const P: Record<FurnitureType, string[]> = {
  "bed-double": [
    "M3 19v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6",
    "M3 16h18",
    "M3 19v2M21 19v2",
    "M5 11V8.5A1.5 1.5 0 0 1 6.5 7h3A1.5 1.5 0 0 1 11 8.5V11",
    "M13 11V8.5A1.5 1.5 0 0 1 14.5 7h3A1.5 1.5 0 0 1 19 8.5V11",
    "M3 13V5M21 13V5",
  ],
  "bed-single": [
    "M6 19v-6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v6",
    "M6 16h12",
    "M6 19v2M18 19v2",
    "M8.5 11V8.5A1.5 1.5 0 0 1 10 7h4a1.5 1.5 0 0 1 1.5 1.5V11",
    "M6 13V5M18 13V5",
  ],
  nightstand: [
    "M5 11h14v9H5z",
    "M5 15.5h14",
    "M11 13.2h2M11 17.7h2",
    "M7 20v1.5M17 20v1.5",
    "M9.5 3h5l1 4.5h-7z",
    "M12 7.5V11",
  ],
  wardrobe: ["M5 3h14v17H5z", "M12 3v17", "M10 10.5v3M14 10.5v3", "M6.5 20v1.5M17.5 20v1.5"],
  dresser: ["M3 7h18v12H3z", "M3 11h18M3 15h18", "M11 9h2M11 13h2M11 17h2", "M4.5 19v2M19.5 19v2"],
  desk: ["M2.5 11h19", "M4 11v10M20 11v10", "M14 11v5h6", "M16.5 13.5h1", "M8 3h8v5.5H8z", "M12 8.5V11"],
  sofa: [
    "M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3",
    "M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z",
    "M5 18v2M19 18v2",
  ],
  armchair: [
    "M7 11V8a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3",
    "M5 13a2 2 0 0 1 4 0v2h6v-2a2 2 0 0 1 4 0v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z",
    "M7 18v2M17 18v2",
  ],
  "coffee-table": ["M2.5 13h19", "M5 13v7M19 13v7", "M5 16.5h14", "M9 13v-2.5h3V13", "M12 11h1a1 1 0 0 1 0 2"],
  "tv-unit": ["M4 3h16v10H4z", "M10 13v2.5M14 13v2.5", "M3 15.5h18V21H3z", "M12 15.5V21", "M9.5 18.2h1M13.5 18.2h1"],
  shelving: [
    "M5 2.5h14v19H5z",
    "M5 8.5h14M5 14.5h14",
    "M8 4.5v4M10 5.5v3M13.5 4.8l1.5 3.7",
    "M8 10.5v4M15 10.5v4M12.5 11v3.5",
  ],
  "kitchen-counter": [
    "M2 11h20",
    "M3 11v10h18V11",
    "M9.5 11v10M15.5 11v10",
    "M7.5 15v2M11.5 15v2",
    "M17 11V6.5a1.5 1.5 0 0 1 3 0V7",
    "M4 9.5h4",
  ],
  fridge: ["M6 2h12v20H6z", "M6 9h12", "M9 4.5v2.5M9 11.5v4"],
  "dining-table": ["M5 11h14", "M7 11v10M17 11v10", "M2 6v15M2 15h3v6", "M22 6v15M22 15h-3v6"],
  bathtub: ["M2.5 12h19v3a5 5 0 0 1-5 5h-9a5 5 0 0 1-5-5z", "M7 20l-1 2M17 20l1 2", "M5 12V5.5a2 2 0 0 1 4 0V6"],
  shower: [
    "M4 21V6a3 3 0 0 1 3-3h1a3 3 0 0 1 3 3v1",
    "M8 7h6",
    "M9.5 10v1M12.5 10v1M11 13v1M14 13v1M8 13v1",
    "M3 21h18",
  ],
  sink: ["M3 12h18", "M4 12a8 6 0 0 0 16 0", "M12 12V6.5a2 2 0 0 1 4 0V7", "M10 21h4M12 18v3"],
  toilet: ["M6 2.5h10v6H6z", "M4 10.5h15v1a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7z", "M9 18.5l-1 3h7.5l-1-3"],
  washer: [
    "M4 2h16v20H4z",
    "M4 7.5h16",
    "M7 4.8h4",
    "M16 4.8h.5",
    "M12 10.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9z",
    "M9.5 15a2.5 2.5 0 0 0 2.5 2.5",
  ],
  "hall-wardrobe": ["M4 3h16v18H4z", "M12 3v18", "M6.5 6h3v11h-3z", "M14.5 11v3", "M14.5 6h3"],
  "shoe-bench": [
    "M3 9.5h18v3H3z",
    "M4.5 12.5v8M19.5 12.5v8",
    "M4.5 17h15",
    "M7 17v-2h2.5l2.5 2",
    "M13 17v-2h2.5l2.5 2",
  ],
};

export function FurnitureIcon({ type, className = "" }: { type: FurnitureType; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {P[type].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
