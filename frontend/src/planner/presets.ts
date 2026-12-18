import { suggest } from "./layout";
import type { Opening, Plan, Room, RoomType } from "./types";

/*
 * Ready-made flats to try the planner on: typical layouts with doors and windows, furnished by
 * the planner's own suggestions. Rooms are drawn 10 cm apart, as the walls between them.
 * Coordinates are in cm, x to the right (east), y down (south).
 */

type Spec = {
  type: RoomType;
  x: number;
  y: number;
  w: number;
  h: number;
  openings: Omit<Opening, "id">[];
  /** Which of the suggested layouts to use */
  variant?: number;
};

const door = (side: Opening["side"], offset: number, width = 80): Omit<Opening, "id"> => ({
  kind: "door",
  side,
  offset,
  width,
});
const win = (side: Opening["side"], offset: number, width: number): Omit<Opening, "id"> => ({
  kind: "window",
  side,
  offset,
  width,
});

export const PRESETS = {
  one: [
    { type: "living", x: 0, y: 0, w: 380, h: 420, openings: [win("n", 110, 160), door("s", 280)] },
    { type: "kitchen", x: 390, y: 0, w: 270, h: 420, openings: [win("n", 75, 120), door("s", 30)] },
    { type: "hallway", x: 200, y: 430, w: 460, h: 160, openings: [door("s", 350, 90)] },
    { type: "bathroom", x: 0, y: 430, w: 190, h: 230, openings: [door("e", 20, 70)] },
  ],
  two: [
    { type: "living", x: 0, y: 0, w: 420, h: 450, openings: [win("n", 120, 180), door("s", 300, 90)] },
    { type: "bedroom", x: 430, y: 0, w: 340, h: 450, openings: [win("n", 100, 150), door("s", 30)] },
    { type: "kitchen", x: 780, y: 0, w: 280, h: 450, openings: [win("n", 80, 120), door("s", 30)] },
    { type: "hallway", x: 300, y: 460, w: 760, h: 150, openings: [door("s", 500, 90)] },
    { type: "bathroom", x: 90, y: 460, w: 200, h: 230, openings: [door("e", 15, 70)] },
    { type: "toilet", x: 310, y: 620, w: 100, h: 140, openings: [door("n", 20, 60)] },
  ],
  three: [
    { type: "living", x: 0, y: 0, w: 460, h: 450, openings: [win("n", 130, 200), door("s", 340, 90)] },
    { type: "bedroom", x: 470, y: 0, w: 360, h: 450, openings: [win("n", 100, 160), door("s", 40)] },
    { type: "kids", x: 840, y: 0, w: 320, h: 450, openings: [win("n", 90, 140), door("s", 30)] },
    { type: "kitchen", x: 0, y: 460, w: 330, h: 330, openings: [win("w", 100, 120), door("e", 30)] },
    { type: "hallway", x: 340, y: 460, w: 820, h: 150, openings: [door("s", 50, 90)] },
    { type: "bathroom", x: 600, y: 620, w: 220, h: 200, openings: [door("n", 20, 70)] },
    { type: "toilet", x: 830, y: 620, w: 110, h: 150, openings: [door("n", 25, 60)] },
  ],
  office: [
    { type: "bedroom", x: 0, y: 0, w: 360, h: 400, openings: [win("n", 100, 150), door("s", 270)] },
    { type: "office", x: 370, y: 0, w: 280, h: 400, openings: [win("n", 70, 140), door("s", 20)] },
    { type: "kitchen", x: 660, y: 0, w: 300, h: 400, openings: [win("n", 90, 120), door("s", 30)] },
    { type: "hallway", x: 250, y: 410, w: 710, h: 150, openings: [door("s", 400, 90)] },
    { type: "bathroom", x: 30, y: 410, w: 210, h: 220, openings: [door("e", 20, 70)] },
  ],
} satisfies Record<string, Spec[]>;

export type PresetId = keyof typeof PRESETS;
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

/** The flat's rooms, without furniture yet */
export function presetRooms(id: PresetId): Room[] {
  return (PRESETS[id] as Spec[]).map((s, n) => ({
    id: `${id}-${n}`,
    type: s.type,
    name: "",
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    openings: s.openings.map((o, k) => ({ ...o, id: `${id}-${n}-o${k}` })),
    items: [],
  }));
}

/** The flat furnished by the planner's suggestions; the same every time */
export function buildPreset(id: PresetId): Plan {
  const rooms = presetRooms(id).map((r, n) => {
    const variants = suggest(r);
    const v = variants[(PRESETS[id] as Spec[])[n].variant ?? 0] ?? variants[0];
    return { ...r, items: (v?.items ?? []).map((i, k) => ({ ...i, id: `${r.id}-i${k}` })) };
  });
  return { v: 1, updatedAt: Date.now(), image: null, rooms };
}

/** Floor area in m², rooms only */
export const presetArea = (id: PresetId) =>
  Math.round((PRESETS[id] as Spec[]).reduce((a, r) => a + r.w * r.h, 0) / 10000);

/** Rooms to live in (not kitchen, bath or hall) */
export const presetLivingRooms = (id: PresetId) =>
  (PRESETS[id] as Spec[]).filter((r) => ["living", "bedroom", "kids", "office", "other"].includes(r.type)).length;
