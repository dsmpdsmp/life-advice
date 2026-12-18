/*
 * The furniture planner's flat. Everything is in centimetres, on one plane: x grows to the
 * right (east), y grows down (south). Rooms are rectangles; doors and windows sit on a room's
 * wall; furniture stands inside a room. The server checks the same shape (api/src/plan.ts).
 */

export type Side = "n" | "e" | "s" | "w";
export type Rect = { x: number; y: number; w: number; h: number };

export type Opening = {
  id: string;
  kind: "door" | "window";
  side: Side;
  /** From the wall's start: its left end for the north and south walls, its top end for east and west */
  offset: number;
  width: number;
};

/**
 * A piece of furniture. W is its width along the back, D its depth; `facing` is where its
 * front looks. x, y is the top-left corner of what it covers on the floor.
 */
export type Item = { id: string; type: FurnitureType; x: number; y: number; W: number; D: number; facing: Side };

export type Room = Rect & {
  id: string;
  type: RoomType;
  /** The reader's own name, e.g. "Детская Ани"; the room type's name is shown when empty */
  name: string;
  openings: Opening[];
  items: Item[];
};

export type Plan = {
  v: 1;
  /** When the plan last changed, ms since 1970: the newer copy wins when syncing */
  updatedAt: number;
  /** The uploaded drawing under the plan: its size in pixels and how many cm one pixel is */
  image: { w: number; h: number; cmPerPx: number } | null;
  rooms: Room[];
};

export const emptyPlan = (): Plan => ({ v: 1, updatedAt: Date.now(), image: null, rooms: [] });

export const ROOM_TYPES = [
  "living",
  "bedroom",
  "kids",
  "office",
  "kitchen",
  "bathroom",
  "toilet",
  "hallway",
  "other",
] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const FURNITURE = [
  "bed-double",
  "bed-single",
  "nightstand",
  "wardrobe",
  "dresser",
  "desk",
  "sofa",
  "armchair",
  "coffee-table",
  "tv-unit",
  "shelving",
  "kitchen-counter",
  "fridge",
  "dining-table",
  "bathtub",
  "shower",
  "sink",
  "toilet",
  "washer",
  "hall-wardrobe",
  "shoe-bench",
] as const;
export type FurnitureType = (typeof FURNITURE)[number];

export type Spec = {
  /** Width × depth to try, biggest first; the first is used when added by hand */
  sizes: [number, number][];
  /** Tall furniture can't stand in front of a window */
  tall?: boolean;
  /** Free space needed in front, cm: to open doors, sit down, walk past */
  front: number;
  /** Free strips along the sides (to get into bed), starting `from` cm from the back; one side is enough unless `both` */
  sides?: { width: number; from: number; both: boolean };
  /** Free space all around: chairs at a table */
  around?: number;
};

export const SPECS: Record<FurnitureType, Spec> = {
  "bed-double": {
    sizes: [
      [160, 205],
      [140, 205],
    ],
    front: 60,
    sides: { width: 60, from: 45, both: true },
  },
  "bed-single": {
    sizes: [
      [90, 205],
      [80, 195],
    ],
    front: 50,
    sides: { width: 60, from: 45, both: false },
  },
  nightstand: { sizes: [[45, 40]], front: 0 },
  wardrobe: {
    sizes: [
      [200, 60],
      [150, 60],
      [100, 60],
    ],
    tall: true,
    front: 80,
  },
  dresser: {
    sizes: [
      [100, 45],
      [80, 45],
    ],
    front: 70,
  },
  desk: {
    sizes: [
      [120, 60],
      [100, 60],
    ],
    front: 70,
  },
  sofa: {
    sizes: [
      [220, 95],
      [180, 90],
    ],
    front: 60,
  },
  armchair: { sizes: [[85, 85]], front: 50 },
  "coffee-table": {
    sizes: [
      [100, 55],
      [80, 50],
    ],
    front: 0,
  },
  "tv-unit": {
    sizes: [
      [160, 40],
      [120, 40],
    ],
    front: 0,
  },
  shelving: {
    sizes: [
      [100, 40],
      [80, 35],
    ],
    tall: true,
    front: 60,
  },
  "kitchen-counter": {
    sizes: [
      [300, 60],
      [240, 60],
      [180, 60],
      [120, 60],
    ],
    front: 90,
  },
  fridge: { sizes: [[60, 65]], tall: true, front: 90 },
  "dining-table": {
    sizes: [
      [120, 80],
      [80, 80],
    ],
    front: 0,
    around: 60,
  },
  bathtub: {
    sizes: [
      [170, 75],
      [150, 70],
    ],
    front: 60,
  },
  shower: {
    sizes: [
      [90, 90],
      [80, 80],
    ],
    front: 60,
  },
  sink: {
    sizes: [
      [60, 45],
      [50, 40],
    ],
    front: 60,
  },
  toilet: { sizes: [[40, 65]], front: 60, sides: { width: 20, from: 0, both: true } },
  washer: { sizes: [[60, 55]], front: 60 },
  "hall-wardrobe": {
    sizes: [
      [150, 45],
      [120, 45],
      [80, 45],
    ],
    tall: true,
    front: 70,
  },
  "shoe-bench": {
    sizes: [
      [80, 35],
      [60, 30],
    ],
    front: 50,
  },
};

/**
 * How a room is furnished: what goes in, in this order, and how each piece is placed.
 * - wall: back to a wall;
 * - free: anywhere in the room (a dining table);
 * - beside: next to `ref`, at its back (bedside tables);
 * - front: in front of `ref` (a coffee table before the sofa);
 * - opposite: on the wall facing `ref` (the TV across from the sofa).
 * The first piece is the main one: each suggested layout puts it somewhere else.
 */
export type Step = {
  type: FurnitureType;
  place: "wall" | "free" | "beside" | "front" | "opposite";
  ref?: FurnitureType;
  /** Used when the piece itself doesn't fit (a shower instead of a bath) */
  alt?: FurnitureType;
  count?: number;
  /** Left out quietly when there's no room for it */
  optional?: boolean;
};

export const RECIPES: Record<RoomType, Step[]> = {
  bedroom: [
    { type: "bed-double", place: "wall", alt: "bed-single" },
    { type: "nightstand", place: "beside", ref: "bed-double", count: 2, optional: true },
    { type: "wardrobe", place: "wall" },
    { type: "dresser", place: "wall", optional: true },
  ],
  kids: [
    { type: "bed-single", place: "wall" },
    { type: "desk", place: "wall" },
    { type: "wardrobe", place: "wall" },
    { type: "shelving", place: "wall", optional: true },
  ],
  living: [
    { type: "sofa", place: "wall" },
    { type: "coffee-table", place: "front", ref: "sofa", optional: true },
    { type: "tv-unit", place: "opposite", ref: "sofa", optional: true },
    { type: "armchair", place: "wall", optional: true },
    { type: "shelving", place: "wall", optional: true },
  ],
  office: [
    { type: "desk", place: "wall" },
    { type: "shelving", place: "wall" },
    { type: "armchair", place: "wall", optional: true },
  ],
  kitchen: [
    { type: "kitchen-counter", place: "wall" },
    { type: "fridge", place: "wall" },
    { type: "dining-table", place: "free", optional: true },
  ],
  bathroom: [
    { type: "bathtub", place: "wall", alt: "shower" },
    { type: "sink", place: "wall" },
    { type: "toilet", place: "wall", optional: true },
    { type: "washer", place: "wall", optional: true },
  ],
  toilet: [
    { type: "toilet", place: "wall" },
    { type: "sink", place: "wall", optional: true },
  ],
  hallway: [
    { type: "hall-wardrobe", place: "wall" },
    { type: "shoe-bench", place: "wall", optional: true },
  ],
  other: [],
};

/** Furniture offered when adding by hand, by room type (everything is offered under "all"). */
export const HANDY: Record<RoomType, FurnitureType[]> = {
  bedroom: ["bed-double", "bed-single", "nightstand", "wardrobe", "dresser", "desk", "armchair", "shelving"],
  kids: ["bed-single", "desk", "wardrobe", "shelving", "armchair", "dresser"],
  living: ["sofa", "armchair", "coffee-table", "tv-unit", "shelving", "dining-table", "desk"],
  office: ["desk", "shelving", "armchair", "sofa", "wardrobe"],
  kitchen: ["kitchen-counter", "fridge", "dining-table", "shelving"],
  bathroom: ["bathtub", "shower", "sink", "toilet", "washer"],
  toilet: ["toilet", "sink"],
  hallway: ["hall-wardrobe", "shoe-bench", "wardrobe", "shelving"],
  other: ["wardrobe", "shelving", "desk", "sofa", "armchair", "dresser"],
};

export const uid = () => Math.random().toString(36).slice(2, 10);
