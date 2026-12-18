import * as THREE from "three";
import { footprint, inside, local, OPPOSITE, overlaps } from "./layout";
import { box, cyl, hash, kit, lathe, picture, rng, rod, sphere, torus, type Kit } from "./kit3d";
import type { FurnitureType, Item, Room, Side } from "./types";

/*
 * Furniture models. Each is built in the piece's own terms: x from its left end (0) to W, z from
 * its back (0) to its front (D), y up from the floor, all in centimetres. The sizes are the
 * plan's; the details (cushions, handles, a lamp, books) are there so the room reads at a glance.
 */

type Ctx = {
  k: Kit;
  /** Spans along the piece's back (from its left end) where a window is right behind it */
  windows: [number, number][];
  rand: () => number;
  /** Whether a patch of floor, in the piece's own terms (u, v, width, depth), is in the room and free */
  free: (u: number, v: number, uw: number, vd: number) => boolean;
};
type G = THREE.Object3D;
type Model = (g: G, W: number, D: number, c: Ctx) => void;
type Mat = THREE.Material;

const pick = <T,>(c: Ctx, list: T[]) => list[Math.floor(c.rand() * list.length)];

/* ---------- Small parts ---------- */

/** Tapered round legs */
function legs(g: G, at: [number, number][], h: number, r: number, m: Mat, top = r * 1.35) {
  for (const [x, z] of at) cyl(g, x, z, 0, h, r, m, { top, seg: 12 });
}
const corners = (W: number, D: number, inset: number): [number, number][] => [
  [inset, inset],
  [W - inset, inset],
  [inset, D - inset],
  [W - inset, D - inset],
];

/** A bar handle standing off a front at z */
function bar(g: G, x: number, y0: number, y1: number, z: number, m: Mat, horizontal = false) {
  if (horizontal) {
    rod(g, [y0, x, z + 2.2], [y1, x, z + 2.2], 0.6, m);
    rod(g, [y0 + 1, x, z], [y0 + 1, x, z + 2.4], 0.45, m);
    rod(g, [y1 - 1, x, z], [y1 - 1, x, z + 2.4], 0.45, m);
  } else {
    rod(g, [x, y0, z + 2.2], [x, y1, z + 2.2], 0.6, m);
    rod(g, [x, y0 + 1, z], [x, y0 + 1, z + 2.4], 0.45, m);
    rod(g, [x, y1 - 1, z], [x, y1 - 1, z + 2.4], 0.45, m);
  }
}
const knob = (g: G, x: number, y: number, z: number, m: Mat) => {
  rod(g, [x, y, z], [x, y, z + 1.4], 0.5, m);
  sphere(g, x, y, z + 1.8, 1.5, m, [1, 1, 0.7]);
};

/** A door or drawer front with a hairline gap around it, `t` thick in front of z */
const front = (g: G, x0: number, x1: number, y0: number, y1: number, z: number, m: Mat, t = 1.8) =>
  box(g, x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2, z, z + t, m, 0.35);

/** A row of doors with handles near the meeting edges */
function doors(g: G, x0: number, x1: number, y0: number, y1: number, z: number, m: Mat, handle: Mat, n: number) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w;
    front(g, a, a + w, y0, y1, z, m);
    const hx = n > 1 && i % 2 === 0 ? a + w - 4 : a + 4;
    const mid = Math.min((y0 + y1) / 2, y0 + 105);
    const len = Math.min(30, (y1 - y0) * 0.35);
    bar(g, hx, mid - len / 2, mid + len / 2, z + 1.8, handle);
  }
}

function drawers(g: G, x0: number, x1: number, y0: number, y1: number, z: number, m: Mat, handle: Mat, n: number) {
  const h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h;
    front(g, x0, x1, y, y + h, z, m);
    const w = Math.min(24, (x1 - x0) * 0.4);
    const mx = (x0 + x1) / 2;
    bar(g, y + h - 5, mx - w / 2, mx + w / 2, z + 1.8, handle, true);
  }
}

/** A standing book; a leaning one turns on its bottom right corner, its top towards the left */
function book(g: G, x: number, y: number, z1: number, t: number, h: number, d: number, m: Mat, lean = 0) {
  const b = box(g, x, x + t, y, y + h, z1 - d, z1, m, 0.3);
  if (lean) {
    b.rotation.z = lean;
    b.position.x = x + t - (t / 2) * Math.cos(lean) - (h / 2) * Math.sin(lean);
    b.position.y = y - (t / 2) * Math.sin(lean) + (h / 2) * Math.cos(lean);
  }
  // Pages show along the top edge
  if (!lean) box(g, x + 0.3, x + t - 0.3, y + h - 0.2, y + h + 0.05, z1 - d + 0.6, z1 - 0.4, kit().paper);
  return b;
}

function stack(g: G, x: number, y: number, z: number, n: number, c: Ctx) {
  let top = y;
  for (let i = 0; i < n; i++) {
    const w = 20 + c.rand() * 8;
    const d = 14 + c.rand() * 6;
    const t = 2 + c.rand() * 2;
    const b = box(g, x - w / 2, x + w / 2, top, top + t, z - d / 2, z + d / 2, pick(c, c.k.covers), 0.3);
    b.rotation.y = (c.rand() - 0.5) * 0.3;
    top += t;
  }
  return top;
}

/** A pot plant; `size` is its height in cm */
function plant(g: G, x: number, y: number, z: number, size: number, c: Ctx) {
  const k = c.k;
  const pr = size * 0.22;
  lathe(
    g,
    x,
    y,
    z,
    [
      [0, 0],
      [pr * 0.75, 0],
      [pr, size * 0.32],
      [pr * 1.04, size * 0.34],
      [pr * 0.9, size * 0.34],
      [0, size * 0.33],
    ],
    pick(c, [k.terracotta, k.ceramic, k.ceramicDark]),
    1,
    20,
  );
  const base = y + size * 0.3;
  const leaves = 7 + Math.floor(c.rand() * 5);
  for (let i = 0; i < leaves; i++) {
    const a = (i / leaves) * Math.PI * 2 + c.rand() * 0.6;
    const up = 0.35 + c.rand() * 0.9;
    const half = size * (0.28 + c.rand() * 0.18);
    const dir = new THREE.Vector3(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up));
    const leaf = sphere(g, 0, 0, 0, 1, i % 2 ? k.leaf : k.leafDark, [half * 0.28, 0.12, half]);
    leaf.position.set(x, base, z).addScaledVector(dir, half);
    leaf.rotation.order = "YXZ";
    leaf.rotation.set(-up, a, 0);
  }
}

function vase(g: G, x: number, y: number, z: number, h: number, m: Mat, stems: number, c: Ctx) {
  const r = h * 0.22;
  lathe(
    g,
    x,
    y,
    z,
    [
      [0, 0],
      [r * 0.8, 0],
      [r, h * 0.3],
      [r * 0.55, h * 0.85],
      [r * 0.65, h],
      [r * 0.5, h],
      [0, h * 0.9],
    ],
    m,
    1,
    20,
  );
  for (let i = 0; i < stems; i++) {
    const a = (i / stems) * Math.PI * 2;
    const tip: [number, number, number] = [x + Math.sin(a) * h * 0.35, y + h * (1.7 + c.rand() * 0.5), z + Math.cos(a) * h * 0.35];
    rod(g, [x, y + h * 0.8, z], tip, 0.25, c.k.walnut);
    sphere(g, tip[0], tip[1], tip[2], 1.4 + c.rand(), pick(c, [c.k.accentCream, c.k.accentMustard, c.k.accentTerracotta]));
  }
}

/* ---------- Chairs ---------- */

/** A dining chair facing +z, its seat centred on x, z */
function diningChair(g: G, x: number, z: number, angle: number, c: Ctx) {
  const k = c.k;
  const ch = new THREE.Group();
  const w = 44;
  const d = 44;
  legs(ch, corners(w, d, 3).map(([a, b]) => [a - w / 2, b - d / 2]), 45, 1.6, k.oak, 1.9);
  box(ch, -w / 2, w / 2, 43, 46, -d / 2, d / 2, k.oak, 1.2);
  box(ch, -w / 2 + 2, w / 2 - 2, 46, 49, -d / 2 + 3, d / 2 - 1, k.fabricBeige, 1.5);
  // Back posts and a curved back rest
  for (const px of [-w / 2 + 3, w / 2 - 3]) rod(ch, [px, 45, -d / 2 + 3], [px + 0, 88, -d / 2 + 0.5], 1.3, k.oak);
  const back = box(ch, -w / 2 + 1.5, w / 2 - 1.5, 70, 87, -d / 2 - 1, -d / 2 + 1.5, k.oak, 1);
  back.rotation.x = -0.08;
  box(ch, -w / 2 + 4, w / 2 - 4, 56, 59, -d / 2 + 0.5, -d / 2 + 2.5, k.oak, 0.8);
  ch.position.set(x, 0, z);
  ch.rotation.y = angle;
  g.add(ch);
}

/** An office chair facing +z */
function officeChair(g: G, x: number, z: number, angle: number, c: Ctx) {
  const k = c.k;
  const ch = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const ex = Math.sin(a) * 30;
    const ez = Math.cos(a) * 30;
    rod(ch, [0, 9, 0], [ex, 6, ez], 1.6, k.blackMetal);
    sphere(ch, ex, 3, ez, 3, k.rubber);
  }
  cyl(ch, 0, 0, 6, 12, 4, k.blackMetal);
  cyl(ch, 0, 0, 12, 42, 1.8, k.steel);
  box(ch, -10, 10, 40, 44, -10, 10, k.blackMetal, 1);
  box(ch, -25, 25, 43, 52, -22, 24, k.fabricDark, 4);
  // Back rest on a curved spine
  rod(ch, [0, 46, -14], [0, 58, -26], 2, k.blackMetal);
  const back = box(ch, -23, 23, 56, 104, -30, -24, k.fabricDark, 3);
  back.rotation.x = -0.12;
  for (const sx of [-26, 26]) {
    rod(ch, [sx, 46, -4], [sx, 66, -4], 1.2, k.blackMetal);
    box(ch, sx - 3, sx + 3, 66, 68.5, -16, 8, k.rubber, 1);
  }
  ch.position.set(x, 0, z);
  ch.rotation.y = angle;
  g.add(ch);
}

/* ---------- Bedroom ---------- */

const bed: Model = (g, W, D, c) => {
  const k = c.k;
  const fab = pick(c, [k.fabricGrey, k.fabricBeige, k.fabricGreen, k.fabricBlue]);
  // A soft rug under the foot of the bed
  box(g, -45, W + 45, 0, 0.8, D * 0.42, D + 55, k.rug, 0.4);
  legs(g, corners(W, D, 7), 10, 1.8, k.walnut, 2.2);
  box(g, 0, W, 10, 32, 6, D, fab, 3);
  // Upholstered headboard with channels
  box(g, 0, W, 10, 116, 0, 7, fab, 2.5);
  const n = Math.max(2, Math.round(W / 28));
  const cw = (W - 6) / n;
  for (let i = 0; i < n; i++) box(g, 3 + i * cw + 0.6, 3 + (i + 1) * cw - 0.6, 40, 112, 5, 10, fab, 3);
  // Mattress, sheet, duvet with a folded edge
  box(g, 2, W - 2, 32, 55, 9, D - 1.5, k.linen, 5);
  box(g, 1, W - 1, 44, 59, D * 0.36, D + 1.5, k.duvet, 5);
  rod(g, [1.5, 59, D * 0.36 + 3], [W - 1.5, 59, D * 0.36 + 3], 3.4, k.duvet);
  box(g, 2.5, W - 2.5, 55, 57, D * 0.3, D * 0.37, k.linen, 0.8);
  // Pillows, and a cushion leaning on them
  const pillows = W >= 120 ? 2 : 1;
  const pw = (W - 14 - (pillows - 1) * 4) / pillows;
  for (let i = 0; i < pillows; i++) {
    const x = 7 + i * (pw + 4);
    box(g, x, x + pw, 55, 69, 11, 45, k.linen, 6).rotation.x = -0.12;
  }
  const accent = pick(c, [k.accentMustard, k.accentTerracotta, k.accentCream]);
  const cushion = box(g, W / 2 - 22, W / 2 + 22, 56, 92, 34, 46, accent, 7);
  cushion.rotation.x = -0.32;
  // A throw across the foot, hanging over the sides
  box(g, -0.5, W + 0.5, 59, 61, D - 48, D - 18, k.throw, 1);
  box(g, -2, 0, 36, 61, D - 48, D - 18, k.throw, 0.8);
  box(g, W, W + 2, 36, 61, D - 48, D - 18, k.throw, 0.8);
};

const nightstand: Model = (g, W, D, c) => {
  const k = c.k;
  legs(g, corners(W, D, 4), 14, 1.3, k.walnut, 1.6);
  box(g, 0, W, 14, 16, 0, D, k.walnut, 0.6);
  box(g, 0, 2, 14, 52, 0, D, k.walnut, 0.6);
  box(g, W - 2, W, 14, 52, 0, D, k.walnut, 0.6);
  box(g, 0, W, 50, 52.5, 0, D, k.walnut, 0.8);
  box(g, 2, W - 2, 16, 50, 0, 1.5, k.walnut);
  box(g, 2, W - 2, 32, 33.5, 1.5, D - 1, k.walnut);
  front(g, 2, W - 2, 33.5, 50, D - 1.8, k.oak);
  knob(g, W / 2, 42, D, k.brass);
  stack(g, W / 2, 16, D / 2, 2, c);
  // A table lamp
  const lx = W / 2;
  const lz = D * 0.4;
  lathe(
    g,
    lx,
    52.5,
    lz,
    [
      [0, 0],
      [6, 0],
      [7.5, 6],
      [6, 14],
      [2, 18],
      [1.2, 19],
      [0, 19],
    ],
    pick(c, [k.ceramic, k.ceramicDark, k.terracotta]),
  );
  rod(g, [lx, 71, lz], [lx, 78, lz], 0.5, k.brass);
  cyl(g, lx, lz, 76, 95, 13, k.lampShade, { top: 9.5 });
  stack(g, W - 9, 52.5, D * 0.72, 1, c);
};

function wardrobeBody(g: G, W: number, D: number, H: number, body: Mat, fronts: Mat, handle: Mat) {
  const k = kit();
  box(g, 2, W - 2, 0, 8, 2, D - 4, k.shadowGap);
  box(g, 0, W, 8, H, 0, D - 1.8, body, 0.4);
  box(g, -0.6, W + 0.6, H, H + 3.5, -0.3, D + 0.6, body, 0.8);
  return { doors: (x0: number, x1: number, n: number) => doors(g, x0, x1, 8.5, H - 0.5, D - 1.8, fronts, handle, n) };
}

const wardrobe: Model = (g, W, D, c) => {
  const k = c.k;
  const [body, fr] = pick(c, [
    [k.painted, k.painted],
    [k.ash, k.ash],
    [k.painted, k.oak],
    [k.paintedSage, k.paintedSage],
  ]);
  const w = wardrobeBody(g, W, D, 220, body, fr, k.brass);
  w.doors(0, W, Math.max(1, Math.round(W / 50)));
};

const dresser: Model = (g, W, D, c) => {
  const k = c.k;
  legs(g, corners(W, D, 5), 13, 1.6, k.walnut, 2);
  box(g, 0, W, 13, 86, 0, D - 1.8, k.walnut, 0.8);
  box(g, -0.5, W + 0.5, 86, 88.5, -0.5, D + 0.5, k.walnut, 0.8);
  const rows = 3;
  const h = 70 / rows;
  for (let i = 0; i < rows; i++) {
    const y = 15 + i * h;
    front(g, 1.5, W - 1.5, y, y + h, D - 1.8, k.oak);
    for (const kx of W >= 80 ? [W * 0.28, W * 0.72] : [W / 2]) knob(g, kx, y + h / 2, D, k.brass);
  }
  // On top: a vase with stems, a framed photo, a small dish
  vase(g, W * 0.22, 88.5, D * 0.5, 22, pick(c, [k.ceramic, k.terracotta, k.ceramicDark]), 4, c);
  const frame = box(g, W * 0.5, W * 0.5 + 20, 88.5, 114, D * 0.35, D * 0.35 + 2, k.blackMetal, 0.3);
  frame.rotation.x = -0.12;
  lathe(
    g,
    W * 0.8,
    88.5,
    D * 0.55,
    [
      [0, 0],
      [6, 0],
      [8, 2.5],
      [7.4, 2.6],
      [0, 0.8],
    ],
    k.ceramic,
  );
};

/* ---------- Kids and office ---------- */

const desk: Model = (g, W, D, c) => {
  const k = c.k;
  box(g, 0, W, 72, 75, 0, D, pick(c, [k.oak, k.ash, k.walnut]), 0.8);
  // A black steel frame
  for (const x of [3, W - 3])
    for (const z of [4, D - 4]) box(g, x - 1.5, x + 1.5, 0, 72, z - 1.5, z + 1.5, k.blackMetal, 0.4);
  box(g, 3, W - 3, 66, 72, 4, 6.5, k.blackMetal, 0.3);
  box(g, 1.5, 4.5, 3, 5, 4, D - 4, k.blackMetal, 0.3);
  box(g, W - 4.5, W - 1.5, 3, 5, 4, D - 4, k.blackMetal, 0.3);
  const cx = W / 2;
  if (W >= 100) {
    // Monitor, keyboard and mouse
    box(g, cx - 12, cx + 12, 75, 76, 6, 20, k.blackMetal, 0.5);
    rod(g, [cx, 76, 10], [cx, 100, 8], 1.5, k.blackMetal);
    box(g, cx - 31, cx + 31, 90, 126, 6, 8.5, k.black, 0.8);
    picture(g, cx - 30, cx + 30, 91, 125, 8.6, k.screen);
    box(g, cx - 22, cx + 22, 75, 76.8, D - 26, D - 12, k.plastic, 0.6);
    sphere(g, cx + 30, 76.5, D - 18, 3, k.plastic, [0.65, 0.4, 1]);
  } else {
    box(g, cx - 17, cx + 17, 75, 76.6, D / 2 - 10, D / 2 + 12, k.steel, 0.6);
    const lid = box(g, cx - 17, cx + 17, 76, 99, D / 2 - 11, D / 2 - 10, k.steel, 0.5);
    lid.rotation.x = -0.22;
    picture(g, cx - 15.5, cx + 15.5, 77.5, 97, D / 2 - 9.4, k.screen).rotation.x = -0.22;
  }
  // Desk lamp and a pencil cup
  const lx = W - 12;
  cyl(g, lx, 12, 75, 77, 7, k.blackMetal);
  rod(g, [lx, 77, 12], [lx - 4, 112, 18], 0.8, k.blackMetal);
  rod(g, [lx - 4, 112, 18], [lx - 16, 108, 30], 0.8, k.blackMetal);
  cyl(g, lx - 16, 30, 98, 108, 6, k.blackMetal, { top: 2 });
  cyl(g, 10, 12, 75, 85, 3.5, pick(c, [k.ceramic, k.terracotta]));
  for (let i = 0; i < 3; i++) rod(g, [10, 80, 12], [8 + i * 2, 93 + i, 11 + i], 0.4, pick(c, c.k.covers));
  officeChair(g, cx, D + 18, Math.PI, c);
};

const shelving: Model = (g, W, D, c) => {
  const k = c.k;
  const H = 200;
  const wood = pick(c, [k.oak, k.ash, k.walnut, k.painted]);
  box(g, 0, 2.5, 0, H, 0, D, wood, 0.6);
  box(g, W - 2.5, W, 0, H, 0, D, wood, 0.6);
  box(g, 2.5, W - 2.5, 0, H, 0, 1.2, k.inside);
  box(g, 0, W, 0, 6, 2, D - 2, wood, 0.5);
  const shelves = [6, 44, 82, 120, 158];
  for (const y of shelves.slice(1)) box(g, 2.5, W - 2.5, y - 2.5, y, 1.2, D, wood, 0.5);
  box(g, 0, W, H - 2.5, H, 0, D, wood, 0.6);
  const zf = D - 2;
  shelves.forEach((y, row) => {
    let x = 4;
    const roomH = (shelves[row + 1] ?? H - 2.5) - y - 4;
    while (x < W - 10) {
      const roll = c.rand();
      if (roll < 0.12 && W - x > 30) {
        // A plant or a vase
        if (c.rand() < 0.6) plant(g, x + 9, y, D / 2, Math.min(roomH, 30), c);
        else vase(g, x + 8, y, D / 2, Math.min(roomH * 0.6, 20), pick(c, [k.ceramic, k.terracotta, k.ceramicDark]), 0, c);
        x += 22;
      } else if (roll < 0.22 && W - x > 30) {
        const top = stack(g, x + 13, y, D / 2, 3 + Math.floor(c.rand() * 3), c);
        if (top < y + roomH - 8 && c.rand() < 0.5) sphere(g, x + 13, top + 4, D / 2, 4, k.ceramic);
        x += 28;
      } else if (roll < 0.3 && row === 0 && W - x > 34) {
        // A woven basket on the bottom shelf
        box(g, x, x + 30, y, y + Math.min(roomH, 24), zf - 28, zf, k.fabricBeige, 2);
        x += 33;
      } else if (roll < 0.36) {
        x += 6 + c.rand() * 10;
      } else {
        // A run of books, the last one leaning
        const run = 4 + Math.floor(c.rand() * 8);
        for (let i = 0; i < run && x < W - 8; i++) {
          const t = 2.2 + c.rand() * 3;
          const h = Math.min(roomH, 19 + c.rand() * 12);
          const lean = i === run - 1 && i > 0 && x < W - 20 ? 0.28 : 0;
          // Room for the top to lean into
          if (lean) x += h * Math.sin(lean) + 0.4;
          book(g, x, y, zf, t, h, 15 + c.rand() * 7, pick(c, k.covers), lean);
          x += t + 0.3;
        }
      }
    }
  });
};

/* ---------- Living room ---------- */

function upholstered(g: G, W: number, D: number, c: Ctx, fab: Mat, seats: number) {
  const k = c.k;
  const arm = W > 120 ? 17 : 14;
  const legAt: [number, number][] = [...corners(W, D, 6)];
  if (W > 190) legAt.push([W / 2, 6], [W / 2, D - 6]);
  legs(g, legAt, 12, 1.6, pick(c, [k.walnut, k.blackMetal]), 2);
  box(g, 0, W, 12, 40, 0, D, fab, 4);
  box(g, 0, W, 12, 84, 0, 22, fab, 6);
  box(g, 0, arm, 12, 64, 0, D, fab, 6);
  box(g, W - arm, W, 12, 64, 0, D, fab, 6);
  const cw = (W - 2 * arm - (seats - 1) * 0.8) / seats;
  for (let i = 0; i < seats; i++) {
    const x = arm + i * (cw + 0.8);
    box(g, x, x + cw, 40, 53, 21, D - 0.5, fab, 5.5);
    box(g, x + 0.5, x + cw - 0.5, 50, 86, 18, 36, fab, 8).rotation.x = -0.2;
  }
  return arm;
}

const sofa: Model = (g, W, D, c) => {
  const k = c.k;
  const fab = pick(c, [k.fabricGrey, k.fabricBeige, k.fabricGreen, k.fabricBlue]);
  const arm = upholstered(g, W, D, c, fab, W >= 200 ? 3 : 2);
  // Two cushions in the corners, a throw over one arm
  const a1 = pick(c, [k.accentMustard, k.accentTerracotta, k.accentCream]);
  const p1 = box(g, arm + 2, arm + 44, 52, 92, 30, 42, a1, 8);
  p1.rotation.set(-0.28, 0.25, 0.12);
  const p2 = box(g, W - arm - 44, W - arm - 2, 52, 90, 30, 42, k.accentCream, 8);
  p2.rotation.set(-0.28, -0.25, -0.12);
  box(g, W - arm - 1, W + 1.5, 62, 66, 10, 48, k.throw, 1.2);
  box(g, W, W + 2, 28, 66, 12, 46, k.throw, 0.8);
};

const armchair: Model = (g, W, D, c) => {
  const k = c.k;
  const fab = pick(c, [k.accentMustard, k.fabricBeige, k.fabricGreen, k.accentTerracotta]);
  upholstered(g, W, D, c, fab, 1);
  const p = box(g, W / 2 - 18, W / 2 + 18, 52, 84, 30, 41, k.accentCream, 7);
  p.rotation.x = -0.3;
};

const coffeeTable: Model = (g, W, D, c) => {
  const k = c.k;
  // A rug under the table and the front of the sofa
  box(g, -70, W + 70, 0, 0.8, -60, D + 55, k.rug, 0.4);
  const wood = pick(c, [k.oak, k.walnut, k.ash]);
  box(g, 0, W, 38, 42, 0, D, wood, 1.5);
  box(g, 5, W - 5, 12, 14, 5, D - 5, wood, 0.6);
  legs(g, corners(W, D, 5), 38, 1.6, wood, 2);
  // Books with a candle on them, a bowl of fruit
  const top = stack(g, W * 0.28, 42, D * 0.45, 3, c);
  cyl(g, W * 0.28, D * 0.45, top, top + 8, 3.5, k.candle);
  const bx = W * 0.7;
  lathe(
    g,
    bx,
    42,
    D / 2,
    [
      [0, 0],
      [5, 0],
      [11, 6],
      [10.4, 6.2],
      [0, 1],
    ],
    k.ceramic,
  );
  for (let i = 0; i < 4; i++) sphere(g, bx - 4 + (i % 2) * 7, 46.5 + (i > 1 ? 3 : 0), D / 2 - 3 + (i % 3) * 3, 3.6, pick(c, k.fruit));
};

const tvUnit: Model = (g, W, D, c) => {
  const k = c.k;
  const wood = pick(c, [k.oak, k.walnut]);
  legs(g, corners(W, D, 5), 12, 1.4, k.blackMetal, 1.4);
  box(g, 0, W, 12, 50, 0, D - 1.8, k.painted, 0.6);
  box(g, -0.4, W + 0.4, 50, 52, -0.4, D + 0.4, wood, 0.6);
  // Slatted fronts
  for (let x = 1.2; x < W - 2; x += 3.2) box(g, x, x + 2.4, 13, 49, D - 1.8, D, wood, 0.4);
  // The TV on its feet, a soundbar, a plant and books
  const tw = Math.min(W - 16, 123);
  const th = (tw * 9) / 16;
  const x0 = (W - tw) / 2;
  const sz = D * 0.4;
  for (const fx of [x0 + 14, x0 + tw - 14]) {
    rod(g, [fx, 52, sz + 6], [fx, 60, sz], 0.8, k.blackMetal);
    rod(g, [fx, 52, sz - 6], [fx, 60, sz], 0.8, k.blackMetal);
  }
  box(g, x0, x0 + tw, 58, 58 + th, sz - 2, sz + 1.2, k.black, 0.6);
  picture(g, x0 + 0.7, x0 + tw - 0.7, 58.7, 58 + th - 0.7, sz + 1.25, k.screen);
  box(g, W / 2 - 40, W / 2 + 40, 52, 58, sz + 5, sz + 13, k.fabricDark, 2.5);
  if (W >= 140) {
    plant(g, 10, 52, D / 2, 30, c);
    stack(g, W - 14, 52, D / 2, 2, c);
  }
};

/* ---------- Kitchen ---------- */

/** Spans of 0…W not behind a window */
function besideWindows(W: number, windows: [number, number][], pad: number) {
  let spans: [number, number][] = [[0, W]];
  for (const [a, b] of windows)
    spans = spans.flatMap(([s, e]): [number, number][] =>
      b + pad <= s || a - pad >= e
        ? [[s, e]]
        : [
            [s, Math.max(s, a - pad)],
            [Math.min(e, b + pad), e],
          ],
    );
  return spans.filter(([s, e]) => e - s > 1);
}

const counter: Model = (g, W, D, c) => {
  const k = c.k;
  const fr = pick(c, [k.painted, k.paintedSage, k.paintedGrey, k.oak]);
  const handle = pick(c, [k.steel, k.brass, k.blackMetal]);
  box(g, 1, W - 1, 0, 10, 2, D - 6, k.shadowGap);
  box(g, 0, W, 10, 86, 0, D - 3.8, k.inside, 0.3);
  const units = Math.max(1, Math.round(W / 60));
  const uw = W / units;
  const sinkAt = W >= 120 ? Math.min(units - 1, Math.floor(units * 0.3)) : -1;
  const hobAt = W >= 120 ? Math.max(sinkAt + 1, Math.floor(units * 0.72)) : -1;
  for (let i = 0; i < units; i++) {
    const x0 = i * uw;
    if (i === hobAt) {
      // Oven under the hob: dark glass door with a bar handle
      front(g, x0, x0 + uw, 72, 86, D - 3.8, fr);
      bar(g, 81, x0 + 10, x0 + uw - 10, D - 2, handle, true);
      box(g, x0 + 0.5, x0 + uw - 0.5, 12, 71.5, D - 3.8, D - 2, k.black, 0.5);
      box(g, x0 + 6, x0 + uw - 6, 22, 60, D - 2, D - 1.8, k.smoked, 0.3);
      bar(g, 66, x0 + 8, x0 + uw - 8, D - 2, k.steel, true);
    } else if (i % 3 === 1 && i !== sinkAt) drawers(g, x0, x0 + uw, 10.5, 86, D - 3.8, fr, handle, 3);
    else doors(g, x0, x0 + uw, 10.5, 86, D - 3.8, fr, handle, 1);
  }
  // Worktop, cut around the sink
  const sx = sinkAt >= 0 ? (sinkAt + 0.5) * uw : -1;
  if (sx < 0) box(g, -0.5, W + 0.5, 86, 90, 0, D + 1, k.quartz, 0.5);
  else {
    const [a, b] = [sx - 23, sx + 23];
    box(g, -0.5, a, 86, 90, 0, D + 1, k.quartz, 0.5);
    box(g, b, W + 0.5, 86, 90, 0, D + 1, k.quartz, 0.5);
    box(g, a, b, 86, 90, 0, 9, k.quartz, 0.3);
    box(g, a, b, 86, 90, D - 9, D + 1, k.quartz, 0.3);
    // A steel bowl and a goose-neck tap
    box(g, a, b, 70, 71, 9, D - 9, k.steel);
    for (const [x0, x1, z0, z1] of [
      [a, a + 0.8, 9, D - 9],
      [b - 0.8, b, 9, D - 9],
      [a, b, 9, 9.8],
      [a, b, D - 9.8, D - 9],
    ])
      box(g, x0, x1, 71, 90, z0, z1, k.steel);
    cyl(g, sx, (D - 18) / 2 + 9, 70.9, 71.2, 2, k.black);
    cyl(g, sx, 5, 90, 93, 2.6, k.chrome);
    rod(g, [sx, 93, 5], [sx, 116, 5], 1.2, k.chrome);
    const arc = torus(g, sx, 116, 15, 10, 1.2, k.chrome, Math.PI);
    arc.rotation.set(0, Math.PI / 2, 0);
    rod(g, [sx, 116, 25], [sx, 110, 25], 1.2, k.chrome);
    rod(g, [sx + 2, 99, 5], [sx + 7, 101, 5], 0.7, k.chrome);
  }
  // Hob with four burners
  let hx = -1;
  if (hobAt >= 0) {
    hx = (hobAt + 0.5) * uw;
    box(g, hx - 29, hx + 29, 90, 90.6, 6, D - 6, k.black, 0.4);
    for (const [dx, dz, r] of [
      [-13, 18, 9],
      [14, 16, 7],
      [-13, 40, 7],
      [14, 40, 9],
    ])
      torus(g, hx + dx, 90.7, dz, r, 0.25, k.paintedGrey);
  }
  // Backsplash and wall cabinets, except over a window
  for (const [s, e] of besideWindows(W, c.windows, 5)) {
    box(g, s, e, 90, 145, -0.5, 0.6, k.subway);
    if (e - s < 30) continue;
    box(g, s, e, 145, 215, 0, 33.2, k.inside, 0.3);
    box(g, s, e, 144, 145, 1, 33.2, k.led);
    const n = Math.max(1, Math.round((e - s) / 50));
    const w = (e - s) / n;
    for (let i = 0; i < n; i++) {
      const a = s + i * w;
      front(g, a, a + w, 145, 215, 33.2, fr);
      bar(g, 149, a + w / 2 - 10, a + w / 2 + 10, 35, handle, true);
    }
    // A slim hood over the hob
    if (hx > s + 30 && hx < e - 30) box(g, hx - 30, hx + 30, 139, 145, 1, 46, k.steel, 0.8);
  }
  // On the worktop: a kettle, a board, a bowl of fruit
  const free = [0.12, 0.5, 0.92].map((f) => f * W).filter((x) => Math.abs(x - sx) > 30 && Math.abs(x - hx) > 34);
  if (free[0] !== undefined) {
    const kx = free[0];
    lathe(
      g,
      kx,
      90,
      22,
      [
        [0, 0],
        [8, 0],
        [9, 8],
        [7, 18],
        [3, 21],
        [0, 21],
      ],
      pick(c, [k.steel, k.ceramicDark, k.ceramic]),
    );
    torus(g, kx - 8, 104, 22, 6, 1, k.black, Math.PI).rotation.set(0, 0, Math.PI / 2);
  }
  if (free[1] !== undefined) {
    const bx = free[1];
    const board = box(g, bx - 18, bx + 18, 90, 92, 4, 7, k.walnut, 0.8);
    board.rotation.x = -1.35;
    board.position.set(bx, 101, 8);
    lathe(
      g,
      bx,
      90,
      D - 22,
      [
        [0, 0],
        [6, 0],
        [12, 7],
        [11.4, 7.2],
        [0, 1],
      ],
      k.ceramic,
    );
    for (let i = 0; i < 3; i++) sphere(g, bx - 4 + i * 4, 95, D - 22 + (i % 2) * 3, 3.6, pick(c, k.fruit));
  }
};

const fridge: Model = (g, W, D, c) => {
  const k = c.k;
  box(g, 0, W, 0, 3, 2, D - 4, k.shadowGap);
  box(g, 0, W, 3, 185, 0, D - 3, k.appliance, 2);
  box(g, 0.2, W - 0.2, 3.5, 124.2, D - 3, D, k.appliance, 1.5);
  box(g, 0.2, W - 0.2, 125, 184.5, D - 3, D, k.appliance, 1.5);
  bar(g, W - 5, 82, 120, D, k.steel);
  bar(g, W - 5, 129, 165, D, k.steel);
  box(g, W / 2 - 6, W / 2 + 6, 168, 174, D, D + 0.3, k.black, 0.5);
  // A note and a magnet on the door
  box(g, 10, 22, 140, 156, D, D + 0.2, k.paper);
  sphere(g, 16, 154, D + 0.4, 1.2, k.accentTerracotta, [1, 1, 0.5]);
};

const diningTable: Model = (g, W, D, c) => {
  const k = c.k;
  const wood = pick(c, [k.oak, k.walnut, k.ash]);
  box(g, 0, W, 72, 76, 0, D, wood, 1.2);
  box(g, 5, W - 5, 64, 72, 5, D - 5, wood, 0.4);
  for (const [x, z] of corners(W, D, 6)) cyl(g, x, z, 0, 72, 2, wood, { top: 3, seg: 10 });
  // Chairs on the long sides; at the ends too for a square or a long table. A place at each.
  const seats: [number, number, number][] = [];
  const perSide = Math.max(1, Math.floor(W / 60));
  for (let i = 0; i < perSide; i++) {
    const x = (W / perSide) * (i + 0.5);
    seats.push([x, -16, 0], [x, D + 16, Math.PI]);
  }
  if (W - D < 10 || W >= 160) seats.push([-16, D / 2, Math.PI / 2], [W + 16, D / 2, -Math.PI / 2]);
  for (const [x, z, a] of seats) {
    // No chair against a wall or another piece
    if (!c.free(x - 21, z - 21, 42, 42)) continue;
    diningChair(g, x, z, a, c);
    // The place in front of the chair
    const px = x + Math.sin(a) * 30;
    const pz = z + Math.cos(a) * 30;
    const mat = box(g, px - 18, px + 18, 76, 76.3, pz - 13, pz + 13, k.fabricBeige, 1);
    mat.rotation.y = a;
    lathe(
      g,
      px,
      76.3,
      pz,
      [
        [0, 0],
        [7, 0],
        [12, 1.8],
        [11.6, 2],
        [0, 0.6],
      ],
      k.porcelain,
    );
  }
  vase(g, W / 2, 76, D / 2, 18, pick(c, [k.ceramic, k.terracotta]), 5, c);
};

/* ---------- Bathroom and hall ---------- */

const bathtub: Model = (g, W, D, c) => {
  const k = c.k;
  const t = 7;
  // The shell: rim walls and a rounded floor inside
  box(g, 0, W, 0, 56, 0, t, k.porcelain, 3);
  box(g, 0, W, 0, 56, D - t, D, k.porcelain, 3);
  box(g, 0, t, 0, 56, 0, D, k.porcelain, 3);
  box(g, W - t, W, 0, 56, 0, D, k.porcelain, 3);
  box(g, t - 2, W - t + 2, 0, 16, t - 2, D - t + 2, k.porcelain, 6);
  cyl(g, W - 22, D / 2, 16, 16.3, 2.4, k.chrome);
  // Spout and mixer on the wall end
  rod(g, [W - 3, 66, D / 2], [W - 14, 66, D / 2], 1.3, k.chrome);
  rod(g, [W - 14, 66, D / 2], [W - 14, 62, D / 2], 1.3, k.chrome);
  cyl(g, W - 2, D / 2 - 12, 66, 70, 2, k.chrome);
  cyl(g, W - 2, D / 2 + 12, 66, 70, 2, k.chrome);
  // A towel over the rim and a mat in front
  box(g, W * 0.25, W * 0.25 + 40, 54, 57.5, D - t - 1, D + 1, k.towel, 1);
  box(g, W * 0.25, W * 0.25 + 40, 30, 57, D + 1, D + 3, k.towel, 1);
  box(g, W * 0.3, W * 0.3 + 70, 0, 1.2, D + 6, D + 52, k.bathMat, 2);
};

const shower: Model = (g, W, D, c) => {
  const k = c.k;
  box(g, 0, W, 0, 6, 0, D, k.porcelain, 1.5);
  torus(g, W / 2, 6.1, D / 2, 4, 0.5, k.chrome);
  // Glass on the open sides in a thin frame
  box(g, 0, W, 6, 200, D - 1, D, k.glass);
  box(g, W - 1, W, 6, 200, 0, D - 1, k.glass);
  rod(g, [0, 200, D - 0.5], [W, 200, D - 0.5], 0.8, k.chrome);
  rod(g, [W - 0.5, 200, 0], [W - 0.5, 200, D], 0.8, k.chrome);
  rod(g, [W - 0.5, 6, D - 0.5], [W - 0.5, 200, D - 0.5], 0.8, k.chrome);
  bar(g, W * 0.3, 90, 125, D, k.chrome);
  // Rain head on an arm, a hand shower on its rail, a mixer, a shelf with bottles
  rod(g, [W / 2, 210, 0], [W / 2, 210, 30], 1, k.chrome);
  cyl(g, W / 2, 34, 207, 209, 12, k.chrome);
  rod(g, [W * 0.25, 90, 3], [W * 0.25, 170, 3], 0.9, k.chrome);
  rod(g, [W * 0.25, 160, 3], [W * 0.25 + 3, 150, 9], 1.4, k.chrome);
  cyl(g, W * 0.6, 2, 105, 108, 3.2, k.chrome).rotation.x = Math.PI / 2;
  box(g, W - 32, W - 4, 120, 121.5, 0, 12, k.chrome, 0.4);
  for (let i = 0; i < 3; i++) cyl(g, W - 27 + i * 8, 6, 121.5, 138 - i * 3, 2.6, pick(c, [k.ceramic, k.accentTerracotta, k.fabricBlue]));
};

const sink: Model = (g, W, D, c) => {
  const k = c.k;
  const wood = pick(c, [k.oak, k.walnut, k.painted]);
  // A wall-hung vanity with two drawers and a vessel basin on top
  box(g, 0, W, 40, 80, 0, D - 1.8, wood, 0.6);
  drawers(g, 0, W, 40, 80, D - 1.8, wood, k.chrome, 2);
  box(g, -0.5, W + 0.5, 80, 82, -0.5, D + 0.5, k.quartz, 0.5);
  const r = Math.min(W, D) / 2 - 5;
  lathe(
    g,
    W / 2,
    82,
    D / 2 + 2,
    [
      [0, 0],
      [r * 0.55, 0],
      [r * 0.9, 5],
      [r, 12],
      [r - 0.8, 12.2],
      [r * 0.85, 6],
      [r * 0.4, 2],
      [0, 1.8],
    ],
    k.porcelain,
    1.1,
  );
  cyl(g, W / 2, 4, 82, 84, 2.2, k.chrome);
  rod(g, [W / 2, 84, 4], [W / 2, 104, 4], 1, k.chrome);
  rod(g, [W / 2, 104, 4], [W / 2, 103, 14], 1, k.chrome);
  // Soap and a cup
  cyl(g, 7, D - 8, 82, 92, 2.8, k.ceramicDark);
  cyl(g, W - 7, D - 8, 82, 91, 3, k.ceramic);
  // A round mirror with a thin frame and a light above
  const mr = Math.min(W / 2 - 2, 34);
  const mirror = cyl(g, W / 2, 0, 0, 1.2, mr, k.mirror, { seg: 48 });
  mirror.rotation.x = Math.PI / 2;
  mirror.position.set(W / 2, 150, 0.8);
  const ring = torus(g, W / 2, 150, 1, mr, 0.9, k.brass);
  ring.rotation.set(0, 0, 0);
  cyl(g, W / 2, 6, 192, 196, 2, k.brass).rotation.x = Math.PI / 2;
  rod(g, [W / 2 - 18, 194, 8], [W / 2 + 18, 194, 8], 1.4, k.led);
};

const toilet: Model = (g, W, D, c) => {
  const k = c.k;
  const x = W / 2;
  const bz = D - 24;
  // A one-piece bowl, seat and lid, a slim tank with a flush plate
  lathe(
    g,
    x,
    0,
    bz,
    [
      [0, 0],
      [11, 0],
      [11.5, 8],
      [13, 22],
      [17, 33],
      [18, 39],
      [16, 40],
      [0, 40],
    ],
    k.porcelain,
    1.3,
  );
  const seat = torus(g, x, 41, bz, 14, 2.6, k.porcelain);
  seat.scale.set(1, 1.3, 0.55);
  const lid = cyl(g, x, bz, 42.5, 44.5, 17, k.porcelain, { sz: 1.3, seg: 40 });
  lid.position.z = bz - 1;
  box(g, x - 18, x + 18, 40, 82, 0, 17, k.porcelain, 3.5);
  box(g, x - 7, x + 7, 76, 77, 17, 17.4, k.chrome, 0.4);
  // A paper holder beside it
  rod(g, [W + 3, 70, D - 30], [W + 3, 70, D - 18], 0.6, k.chrome);
  cyl(g, W + 3, D - 24, 64, 76, 5.5, k.paper).rotation.x = Math.PI / 2;
};

const washer: Model = (g, W, D, c) => {
  const k = c.k;
  for (const [x, z] of corners(W, D, 5)) cyl(g, x, z, 0, 2, 2, k.rubber);
  box(g, 0, W, 2, 85, 0, D, k.appliance, 2);
  box(g, 0.5, W - 0.5, 72, 72.3, D - 0.2, D + 0.1, k.paintedGrey);
  // Detergent drawer, display and dial
  box(g, 3, 20, 75, 82, D, D + 0.6, k.plastic, 0.4);
  box(g, W / 2 - 6, W / 2 + 10, 76, 81, D, D + 0.3, k.black, 0.4);
  cyl(g, W - 12, D, 0, 2.5, 3.2, k.steel).rotation.x = Math.PI / 2;
  // The door: chrome ring, dark glass, the drum behind
  const rim = torus(g, W / 2, 38, D + 1, 19, 2.6, k.chrome);
  rim.rotation.set(0, 0, 0);
  const glass = cyl(g, W / 2, 0, 0, 2, 17, k.smoked, { seg: 40 });
  glass.rotation.x = Math.PI / 2;
  glass.position.set(W / 2, 38, D);
  bar(g, W / 2 + 21, 32, 44, D + 1, k.paintedGrey);
};

const hallWardrobe: Model = (g, W, D, c) => {
  const k = c.k;
  const H = 210;
  const wood = pick(c, [k.oak, k.ash, k.walnut]);
  const open = W >= 100 ? Math.min(60, W * 0.45) : 0;
  const w = wardrobeBody(g, W, D, H, wood, wood, k.blackMetal);
  if (open) {
    // An open bay: coats on a rail, a hat shelf, shoes below, a bench seat
    box(g, 0.5, open - 0.5, 8, H, 1, D - 1.8, k.inside);
    box(g, 0.5, open - 0.5, 170, 172.5, 1, D, wood, 0.5);
    rod(g, [2, 162, D / 2], [open - 2, 162, D / 2], 0.8, k.steel);
    const coats = Math.max(1, Math.floor((open - 8) / 14));
    for (let i = 0; i < coats; i++) {
      const x = 6 + i * 14;
      const hanger = torus(g, x + 4, 158, D / 2, 4, 0.35, k.blackMetal, Math.PI);
      hanger.rotation.set(0, Math.PI / 2, Math.PI);
      const coat = box(g, x - 1, x + 9, 85 + c.rand() * 15, 159, D / 2 - 14, D / 2 + 14, pick(c, k.clothes), 3);
      coat.rotation.y = (c.rand() - 0.5) * 0.16;
    }
    box(g, 0.5, open - 0.5, 42, 46, 1, D, wood, 0.6);
    box(g, 1.5, open - 1.5, 46, 50, 2, D - 1, k.fabricBeige, 1.5);
    for (let i = 0; i < Math.floor(open / 20); i++) shoes(g, 4 + i * 20, 8, D - 4, pick(c, k.shoes));
    box(g, open - 1, open + 1, 8, H, 0, D, wood, 0.3);
    w.doors(open + 1, W, Math.max(1, Math.round((W - open) / 50)));
    // A mirror on the first door
    box(g, open + 6, open + (W - open) / Math.max(1, Math.round((W - open) / 50)) - 6, 50, 190, D + 0.1, D + 0.4, k.mirror, 0.3);
  } else w.doors(0, W, Math.max(1, Math.round(W / 50)));
};

/** A pair of shoes, toes to +z, standing on y */
function shoes(g: G, x: number, y: number, z: number, m: Mat) {
  for (const dx of [0, 9.5]) {
    box(g, x + dx, x + dx + 8, y, y + 2.2, z - 26, z, kit().rubber, 1);
    box(g, x + dx + 0.5, x + dx + 7.5, y + 2, y + 9, z - 25, z - 11, m, 3);
    box(g, x + dx + 0.5, x + dx + 7.5, y + 2, y + 6.5, z - 12, z - 0.5, m, 3);
  }
}

const shoeBench: Model = (g, W, D, c) => {
  const k = c.k;
  const wood = pick(c, [k.oak, k.walnut, k.ash]);
  for (const x of [0, W - 2.5]) box(g, x, x + 2.5, 0, 44, 0, D, wood, 0.5);
  for (const y of [4, 22])
    for (let z = 1; z < D - 3; z += 6) box(g, 2.5, W - 2.5, y, y + 1.8, z, z + 4.5, wood, 0.4);
  box(g, 0, W, 42, 44, 0, D, wood, 0.5);
  box(g, 0.5, W - 0.5, 44, 50, 0.5, D - 0.5, pick(c, [k.fabricBeige, k.accentMustard, k.fabricGreen]), 2.5);
  for (let x = 4; x + 18 < W; x += 22) {
    shoes(g, x, 5.8, D - 3, pick(c, k.shoes));
    if (c.rand() < 0.7) shoes(g, x, 23.8, D - 3, pick(c, k.shoes));
  }
};

const MODELS: Record<FurnitureType, Model> = {
  "bed-double": bed,
  "bed-single": bed,
  nightstand,
  wardrobe,
  dresser,
  desk,
  sofa,
  armchair,
  "coffee-table": coffeeTable,
  "tv-unit": tvUnit,
  shelving,
  "kitchen-counter": counter,
  fridge,
  "dining-table": diningTable,
  bathtub,
  shower,
  sink,
  toilet,
  washer,
  "hall-wardrobe": hallWardrobe,
  "shoe-bench": shoeBench,
};

const TURN: Record<Side, number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

/** Where along the piece's back (from its left end) a span of the wall behind it lies */
function alongBack(i: Item, a: number, b: number): [number, number] {
  switch (i.facing) {
    case "s":
      return [a - i.x, b - i.x];
    case "n":
      return [i.x + i.W - b, i.x + i.W - a];
    case "e":
      return [i.y + i.W - b, i.y + i.W - a];
    case "w":
      return [a - i.y, b - i.y];
  }
}

/** The piece placed and turned in the room */
export function furniture(room: Room, i: Item): THREE.Group {
  const back = OPPOSITE[i.facing];
  const fp = footprint(i);
  // Windows in the wall right behind the piece
  const gap = {
    n: fp.y - room.y,
    s: room.y + room.h - (fp.y + fp.h),
    w: fp.x - room.x,
    e: room.x + room.w - (fp.x + fp.w),
  }[back];
  const windows =
    gap > 15
      ? []
      : room.openings
          .filter((o) => o.kind === "window" && o.side === back)
          .map((o) => {
            const start = (back === "n" || back === "s" ? room.x : room.y) + o.offset;
            return alongBack(i, start, start + o.width);
          });
  const inner = new THREE.Group();
  const others = room.items.filter((o) => o.id !== i.id).map(footprint);
  const free = (u: number, v: number, uw: number, vd: number) => {
    const r = local(i, u, v, uw, vd);
    return inside(r, room) && !others.some((o) => overlaps(r, o));
  };
  MODELS[i.type](inner, i.W, i.D, { k: kit(), windows, rand: rng(hash(i.id)), free });
  inner.position.set(-i.W / 2, 0, -i.D / 2);
  const outer = new THREE.Group();
  outer.add(inner);
  outer.rotation.y = TURN[i.facing];
  outer.position.set(fp.x + fp.w / 2, 0, fp.y + fp.h / 2);
  return outer;
}
