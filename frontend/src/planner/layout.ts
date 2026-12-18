import { RECIPES, SPECS, uid } from "./types";
import type { FurnitureType, Item, Opening, Rect, Room, Side, Spec, Step } from "./types";

/*
 * Furniture layouts by rule. Each piece is tried in every position along every wall (or across
 * the floor), in each of its sizes. A position counts when the piece and the free space it needs
 * (to open a wardrobe, get into bed, pull out a chair) stay inside the room, clear of other
 * furniture and of door swings, and tall pieces keep off windows. Among those, a score per piece
 * picks the most sensible: a bed's head not under a window or on the door wall, a desk by the
 * window, a wardrobe in a corner, the TV across from the sofa.
 */

const STEP = 5;
const EPS = 0.5;

export const OPPOSITE: Record<Side, Side> = { n: "s", s: "n", e: "w", w: "e" };

export const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS && a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;

export const inside = (a: Rect, r: Rect) =>
  a.x >= r.x - EPS && a.y >= r.y - EPS && a.x + a.w <= r.x + r.w + EPS && a.y + a.h <= r.y + r.h + EPS;

const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** The floor a piece covers. */
export function footprint(i: Pick<Item, "x" | "y" | "W" | "D" | "facing">): Rect {
  const across = i.facing === "n" || i.facing === "s";
  return { x: i.x, y: i.y, w: across ? i.W : i.D, h: across ? i.D : i.W };
}

/**
 * A rectangle given in the piece's own terms (u along its back, v from its back to its front)
 * placed on the plan.
 */
export function local(
  i: Pick<Item, "x" | "y" | "W" | "D" | "facing">,
  u: number,
  v: number,
  uw: number,
  vh: number,
): Rect {
  switch (i.facing) {
    case "s":
      return { x: i.x + u, y: i.y + v, w: uw, h: vh };
    case "n":
      return { x: i.x + (i.W - u - uw), y: i.y + (i.D - v - vh), w: uw, h: vh };
    case "e":
      return { x: i.x + v, y: i.y + (i.W - u - uw), w: vh, h: uw };
    case "w":
      return { x: i.x + (i.D - v - vh), y: i.y + u, w: vh, h: uw };
  }
}

/** The free space a piece needs; with `sides` for one side only, each side is a separate option. */
function clearances(i: Item, spec: Spec): Rect[][] {
  const base: Rect[] = [];
  if (spec.front > 0) base.push(local(i, 0, i.D, i.W, spec.front));
  if (spec.around) {
    // Chairs all round, or on three sides with the table's back to a wall
    const a = spec.around;
    const sides = [local(i, -a, 0, a, i.D), local(i, i.W, 0, a, i.D), local(i, 0, i.D, i.W, a)];
    return [[...sides, local(i, 0, -a, i.W, a)], sides];
  }
  if (!spec.sides) return [base];
  const { width, from } = spec.sides;
  const left = local(i, -width, from, width, i.D - from);
  const right = local(i, i.W, from, width, i.D - from);
  return spec.sides.both
    ? [[...base, left, right]]
    : [
        [...base, left],
        [...base, right],
      ];
}

export const wallLength = (room: Rect, side: Side) => (side === "n" || side === "s" ? room.w : room.h);

/** A strip of the room along a wall: an opening's span, `depth` cm into the room. */
export function openingRect(room: Rect, o: Pick<Opening, "side" | "offset" | "width">, depth: number): Rect {
  switch (o.side) {
    case "n":
      return { x: room.x + o.offset, y: room.y, w: o.width, h: depth };
    case "s":
      return { x: room.x + o.offset, y: room.y + room.h - depth, w: o.width, h: depth };
    case "w":
      return { x: room.x, y: room.y + o.offset, w: depth, h: o.width };
    case "e":
      return { x: room.x + room.w - depth, y: room.y + o.offset, w: depth, h: o.width };
  }
}

/** Where a door swings: a square as wide as the door. */
const doorZones = (room: Room) =>
  room.openings.filter((o) => o.kind === "door").map((o) => openingRect(room, o, o.width));
/** In front of a window: tall furniture would block the light. */
const windowZones = (room: Room) =>
  room.openings.filter((o) => o.kind === "window").map((o) => openingRect(room, o, 35));

type Placed = Item & { zones: Rect[] };
type Ctx = { room: Room; doors: Rect[]; windows: Rect[]; placed: Placed[] };

/** Whether a piece fits here; returns the free space it takes, or null. */
function fits(ctx: Ctx, item: Item, spec: Spec, ignoreZonesOf?: string): Rect[] | null {
  const fp = footprint(item);
  if (!inside(fp, ctx.room)) return null;
  if (ctx.doors.some((d) => overlaps(fp, d))) return null;
  if (spec.tall && ctx.windows.some((w) => overlaps(fp, w))) return null;
  for (const p of ctx.placed) {
    if (overlaps(fp, footprint(p))) return null;
    if (p.id !== ignoreZonesOf && p.zones.some((z) => overlaps(fp, z))) return null;
  }
  options: for (const zones of clearances(item, spec)) {
    // A table goes without chairs on one side only when that side is against a wall
    if (spec.around && zones.length === 3 && inside(local(item, 0, -5, item.W, 5), ctx.room)) continue;
    for (const z of zones) {
      if (!inside(z, ctx.room)) continue options;
      if (ctx.placed.some((p) => overlaps(z, footprint(p)))) continue options;
      // Free space may be shared (one passage serves two cupboards), but chairs round a table
      // must keep out of a door's swing and from in front of a fridge or a wardrobe
      if (spec.around && ctx.doors.some((d) => overlaps(z, d))) continue options;
      for (const p of ctx.placed) {
        const pSpec = SPECS[p.type];
        const clash = (spec.around && pSpec.tall) || (pSpec.around && spec.tall);
        if (clash && p.zones.some((pz) => overlaps(z, pz))) continue options;
      }
    }
    return zones;
  }
  return null;
}

/** Positions with the back to a wall, every 5 cm, on the given walls. */
function* wallPositions(room: Rect, W: number, D: number, sides: Side[] = ["n", "e", "s", "w"]) {
  for (const side of sides) {
    const len = wallLength(room, side);
    if (W > len) continue;
    const offsets: number[] = [];
    for (let o = 0; o <= len - W; o += STEP) offsets.push(o);
    if (offsets[offsets.length - 1] !== len - W) offsets.push(len - W);
    const facing = OPPOSITE[side];
    for (const o of offsets) {
      if (side === "n") yield { x: room.x + o, y: room.y, facing, side };
      else if (side === "s") yield { x: room.x + o, y: room.y + room.h - D, facing, side };
      else if (side === "w") yield { x: room.x, y: room.y + o, facing, side };
      else yield { x: room.x + room.w - D, y: room.y + o, facing, side };
    }
  }
}

/** How many walls a piece touches: 2 means it stands in a corner. */
function wallsTouched(room: Rect, fp: Rect) {
  return (
    Number(Math.abs(fp.x - room.x) < 1) +
    Number(Math.abs(fp.y - room.y) < 1) +
    Number(Math.abs(fp.x + fp.w - room.x - room.w) < 1) +
    Number(Math.abs(fp.y + fp.h - room.y - room.h) < 1)
  );
}

/** The wall a piece stands against: the one behind it. */
const backWall = (i: Item): Side => OPPOSITE[i.facing];

/** How far the piece's middle is from the middle of its wall. */
function offCenter(room: Rect, i: Item) {
  const c = center(footprint(i));
  const mid = center(room);
  return i.facing === "n" || i.facing === "s" ? Math.abs(c.x - mid.x) : Math.abs(c.y - mid.y);
}

const nearest = (from: { x: number; y: number }, rects: Rect[]) =>
  rects.length ? Math.min(...rects.map((r) => dist(from, center(r)))) : Infinity;

/** How sensible a position is for this kind of piece; higher is better. */
function score(ctx: Ctx, i: Item): number {
  const { room } = ctx;
  const fp = footprint(i);
  const c = center(fp);
  const wall = backWall(i);
  const doorOnWall = room.openings.some((o) => o.kind === "door" && o.side === wall);
  const windowBehind = ctx.windows.some((w) => overlaps(local(i, 0, -40, i.W, 80), w));
  const toDoor = Math.min(nearest(c, ctx.doors), 600);
  const toWindow = nearest(c, ctx.windows);
  const corner = wallsTouched(room, fp) >= 2;
  const near = (type: FurnitureType) => {
    const other = ctx.placed.find((p) => p.type === type);
    return other ? dist(c, center(footprint(other))) : 0;
  };

  switch (i.type) {
    case "bed-double":
      return (doorOnWall ? 0 : 30) - (windowBehind ? 50 : 0) - offCenter(room, i) / 4 + toDoor / 20 + i.W / 5;
    case "bed-single":
      return (doorOnWall ? 0 : 20) - (windowBehind ? 50 : 0) + (corner ? 25 : 0) + toDoor / 20 + i.W / 5;
    case "wardrobe":
    case "shelving":
      return (corner ? 25 : 0) + (toDoor < 200 ? 10 : 0) - near("bed-double") / 100;
    case "hall-wardrobe":
      return (corner ? 15 : 0) + 20 - toDoor / 20;
    case "dresser":
      return (corner ? 5 : 0) - (windowBehind ? 10 : 0);
    case "desk":
      return (Number.isFinite(toWindow) ? 60 - toWindow / 5 : 0) + (corner ? 5 : 0);
    case "sofa":
      return (doorOnWall ? 0 : 20) - (windowBehind ? 20 : 0) - offCenter(room, i) / 5;
    case "armchair":
      return (corner ? 10 : 0) - near("sofa") / 10;
    case "tv-unit": {
      // Straight across from the sofa
      const sofa = ctx.placed.find((p) => p.type === "sofa");
      const sc = sofa ? center(footprint(sofa)) : c;
      const off = i.facing === "n" || i.facing === "s" ? Math.abs(c.x - sc.x) : Math.abs(c.y - sc.y);
      return -off / 2 - (windowBehind ? 30 : 0);
    }
    case "kitchen-counter":
      return i.W / 5 + (windowBehind ? 15 : 0) + (corner ? 10 : 0);
    case "fridge":
      return (corner ? 20 : 0) - near("kitchen-counter") / 10;
    case "dining-table":
      return (Number.isFinite(toWindow) ? 30 - toWindow / 10 : 0) + near("kitchen-counter") / 20;
    case "bathtub":
      return (wallLength(room, wall) - i.W < 15 ? 40 : 0) + (corner ? 15 : 0);
    case "shower":
    case "washer":
      return corner ? 20 : 0;
    case "sink":
      return 20 - toDoor / 10;
    case "toilet":
      return Math.min(toDoor, 300) / 30 + (corner ? 5 : 0);
    case "shoe-bench":
      return 30 - toDoor / 10;
    default:
      return 0;
  }
}

type Candidate = { item: Item; zones: Rect[]; score: number; side: Side | null };

function makeItem(type: FurnitureType, W: number, D: number, x: number, y: number, facing: Side): Item {
  return { id: uid(), type, x, y, W, D, facing };
}

/** Every position where a piece can stand, best first. */
function candidates(ctx: Ctx, step: Step, type: FurnitureType): Candidate[] {
  const spec = SPECS[type];
  const out: Candidate[] = [];
  const ref = step.ref ? findRef(ctx.placed, step.ref) : undefined;
  if (step.ref && !ref) return out;
  const add = (item: Item, side: Side | null, ignore?: string) => {
    const zones = fits(ctx, item, spec, ignore);
    if (!zones) return;
    // A table is better with chairs on all four sides than pushed to a wall
    const bonus = spec.around && zones.length >= 4 ? 20 : 0;
    out.push({ item, zones, score: score(ctx, item) + bonus, side });
  };

  for (const [W, D] of spec.sizes) {
    if (step.place === "wall" || step.place === "opposite") {
      const sides = step.place === "opposite" && ref ? [OPPOSITE[backWall(ref)]] : undefined;
      for (const p of wallPositions(ctx.room, W, D, sides)) add(makeItem(type, W, D, p.x, p.y, p.facing), p.side);
    } else if (step.place === "free") {
      for (const facing of ["n", "e", "s", "w"] as Side[]) {
        const across = facing === "n" || facing === "s";
        const fw = across ? W : D;
        const fh = across ? D : W;
        for (let x = ctx.room.x; x <= ctx.room.x + ctx.room.w - fw; x += 10) {
          for (let y = ctx.room.y; y <= ctx.room.y + ctx.room.h - fh; y += 10)
            add(makeItem(type, W, D, x, y, facing), null);
        }
      }
    } else if (ref && step.place === "beside") {
      for (const u of [-W, ref.W]) {
        const r = local(ref, u, 0, W, D);
        add(makeItem(type, W, D, r.x, r.y, ref.facing), backWall(ref));
      }
    } else if (ref && step.place === "front") {
      const r = local(ref, (ref.W - W) / 2, ref.D + 35, W, D);
      add(makeItem(type, W, D, r.x, r.y, ref.facing), null, ref.id);
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

/** The piece a step refers to: the bed may be a single one when a double didn't fit. */
function findRef(placed: Placed[], ref: FurnitureType) {
  return (
    placed.find((p) => p.type === ref) ??
    (ref.startsWith("bed") ? placed.find((p) => p.type.startsWith("bed")) : undefined)
  );
}

export type Variant = {
  items: Item[];
  /** Pieces that are needed but didn't fit */
  missing: FurnitureType[];
};

/** Places the rest of the room's furniture around a chosen main piece. */
function furnish(ctx: Ctx, steps: Step[], first: Candidate): Variant {
  ctx.placed = [{ ...first.item, zones: first.zones }];
  const missing: FurnitureType[] = [];
  for (const step of steps.slice(1)) {
    for (let n = 0; n < (step.count ?? 1); n++) {
      let best = candidates(ctx, step, step.type)[0];
      if (!best && step.alt) best = candidates(ctx, step, step.alt)[0];
      if (best) ctx.placed.push({ ...best.item, zones: best.zones });
      else if (!step.optional) missing.push(step.type);
    }
  }
  return { items: ctx.placed.map(({ zones: _zones, ...item }) => item), missing };
}

/** Up to three layouts for a room, each with its main piece in a different place. */
export function suggest(room: Room): Variant[] {
  const steps = RECIPES[room.type];
  if (!steps.length) return [];
  const ctx: Ctx = { room, doors: doorZones(room), windows: windowZones(room), placed: [] };
  const main = steps[0];
  let options = candidates(ctx, main, main.type);
  if (!options.length && main.alt) options = candidates(ctx, main, main.alt);
  if (!options.length) return [{ items: [], missing: [main.type] }];

  // Different walls first; then, on the same wall, positions at least 60 cm apart
  const chosen: Candidate[] = [];
  for (const o of options) {
    if (chosen.length === 3) break;
    if (!chosen.some((c) => c.side === o.side)) chosen.push(o);
  }
  for (const o of options) {
    if (chosen.length === 3) break;
    const far = chosen.every((c) => dist(center(footprint(c.item)), center(footprint(o.item))) >= 60);
    if (far) chosen.push(o);
  }

  const variants = chosen.map((c) => furnish(ctx, steps, c));
  // Layouts that fit everything come first; identical ones are dropped
  const seen = new Set<string>();
  return variants
    .filter((v) => {
      const key = v.items
        .map((i) => `${i.type}:${Math.round(i.x)}:${Math.round(i.y)}:${i.facing}`)
        .sort()
        .join("|");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.missing.length - b.missing.length);
}

export type Problem = "outside" | "overlap" | "door" | "window";

/** What's wrong with each piece placed by hand: outside the room, on another piece, in a door's way, blocking a window. */
export function problems(room: Room): Map<string, Problem> {
  const out = new Map<string, Problem>();
  const doors = doorZones(room);
  const windows = windowZones(room);
  room.items.forEach((item, idx) => {
    const fp = footprint(item);
    if (!inside(fp, room)) out.set(item.id, "outside");
    else if (room.items.some((o, j) => j !== idx && overlaps(fp, footprint(o)))) out.set(item.id, "overlap");
    else if (doors.some((d) => overlaps(fp, d))) out.set(item.id, "door");
    else if (SPECS[item.type].tall && windows.some((w) => overlaps(fp, w))) out.set(item.id, "window");
  });
  return out;
}

/** A piece turned a quarter clockwise about its middle. */
export function rotate(i: Item): Item {
  const next: Record<Side, Side> = { n: "e", e: "s", s: "w", w: "n" };
  const fp = footprint(i);
  const c = center(fp);
  const turned = { ...i, facing: next[i.facing] };
  const f2 = footprint(turned);
  return { ...turned, x: Math.round(c.x - f2.w / 2), y: Math.round(c.y - f2.h / 2) };
}

/** A new piece put by hand: in the room's middle, facing down. */
export function newItem(room: Rect, type: FurnitureType): Item {
  const [W, D] = SPECS[type].sizes[0];
  return makeItem(type, W, D, Math.round(room.x + (room.w - W) / 2), Math.round(room.y + (room.h - D) / 2), "s");
}
