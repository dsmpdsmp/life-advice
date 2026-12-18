import { cleanLine, isPlainObject } from "./validate.js";

/*
 * A furniture-planner flat, as the site sends it (frontend/src/planner/types.ts). The server
 * keeps only what it knows: every field is checked and the plan is rebuilt from scratch, so
 * nothing else can be stored in the account. Lengths are centimetres.
 */

const SIDES = new Set(["n", "e", "s", "w"]);
const TOKEN = /^[a-z0-9-]{1,30}$/;
const ID = /^[A-Za-z0-9_-]{1,24}$/;
const LIMITS = { rooms: 40, openings: 30, items: 80, name: 60 };
/** 100 m: no flat is bigger, and it keeps numbers sane */
const MAX_CM = 10_000;

const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? Math.round(v * 10) / 10 : null;
const token = (v: unknown) => (typeof v === "string" && TOKEN.test(v) ? v : null);
const id = (v: unknown) => (typeof v === "string" && ID.test(v) ? v : null);
const side = (v: unknown) => (typeof v === "string" && SIDES.has(v) ? v : null);
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []);

function opening(o: unknown) {
  if (!isPlainObject(o)) return [];
  const kind = o.kind === "door" || o.kind === "window" ? o.kind : null;
  const out = {
    id: id(o.id),
    kind,
    side: side(o.side),
    offset: num(o.offset, 0, MAX_CM),
    width: num(o.width, 10, 1000),
  };
  return Object.values(out).every((x) => x !== null) ? [out] : [];
}

function item(i: unknown) {
  if (!isPlainObject(i)) return [];
  const out = {
    id: id(i.id),
    type: token(i.type),
    x: num(i.x, -MAX_CM, MAX_CM),
    y: num(i.y, -MAX_CM, MAX_CM),
    W: num(i.W, 5, 1000),
    D: num(i.D, 5, 1000),
    facing: side(i.facing),
  };
  return Object.values(out).every((x) => x !== null) ? [out] : [];
}

function room(r: unknown) {
  if (!isPlainObject(r)) return [];
  const base = {
    id: id(r.id),
    type: token(r.type),
    x: num(r.x, -MAX_CM, MAX_CM),
    y: num(r.y, -MAX_CM, MAX_CM),
    w: num(r.w, 20, MAX_CM),
    h: num(r.h, 20, MAX_CM),
  };
  if (!Object.values(base).every((x) => x !== null)) return [];
  return [
    {
      ...base,
      name: cleanLine(r.name).slice(0, LIMITS.name),
      openings: list(r.openings, LIMITS.openings).flatMap(opening),
      items: list(r.items, LIMITS.items).flatMap(item),
    },
  ];
}

/** The plan rebuilt from its known fields, or null when it isn't a plan at all. */
export function cleanPlan(raw: unknown) {
  if (!isPlainObject(raw) || raw.v !== 1) return null;
  const img = isPlainObject(raw.image) ? raw.image : null;
  const image = img
    ? { w: num(img.w, 1, 20_000), h: num(img.h, 1, 20_000), cmPerPx: num(img.cmPerPx, 0.001, 1000) }
    : null;
  return {
    v: 1,
    updatedAt: num(raw.updatedAt, 0, 1e14) ?? Date.now(),
    image: image && Object.values(image).every((x) => x !== null) ? image : null,
    rooms: list(raw.rooms, LIMITS.rooms).flatMap(room),
  };
}
