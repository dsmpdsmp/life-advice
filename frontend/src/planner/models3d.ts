import * as THREE from "three";
import { footprint, OPPOSITE } from "./layout";
import type { FurnitureType, Item, Opening, Plan, Rect, Room, RoomType, Side } from "./types";

/*
 * The flat in 3D, built from the plan. Units are centimetres, as on the plan: the plan's x is
 * three's x, the plan's y (south) is three's z, and three's y is up. Furniture is made of plain
 * boxes and cylinders: enough to judge sizes and passages, not a catalogue picture.
 */

export const WALL_H = 270;
export const WALL_T = 10;
const DOOR_H = 210;
const SILL = 85;
const WIN_TOP = 230;
/** Rooms traced this close apart share a wall: a door in one opens the other's wall too */
const SHARED_GAP = 40;

// One box and one cylinder, scaled for every piece: the corner (box) or the bottom centre (cylinder) at the origin
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
const CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 28).translate(0, 0.5, 0);

const std = (color: number, roughness = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

let shared: ReturnType<typeof makeMaterials> | null = null;
function makeMaterials() {
  return {
    wood: std(0xc39a6b, 0.6),
    woodDark: std(0x6f5442, 0.6),
    white: std(0xf4f3f0, 0.5),
    seam: std(0xb9b6b0, 0.7),
    fabric: std(0x7f8792, 1),
    fabricWarm: std(0xb8a68d, 1),
    linen: std(0xebe6dc, 0.95),
    pillow: std(0xfbfaf7, 0.9),
    blanket: std(0x8da3b9, 1),
    metal: std(0xb6bbc1, 0.35, { metalness: 0.6 }),
    black: std(0x1f2023, 0.35),
    screen: std(0x0f1318, 0.15, { metalness: 0.2 }),
    stone: std(0xdad6ce, 0.4),
    porcelain: std(0xffffff, 0.2),
    glass: new THREE.MeshStandardMaterial({
      color: 0xcfe6f0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    mirror: std(0xdce6eb, 0.08, { metalness: 0.5 }),
    shade: std(0xf2e8d4, 0.9, { emissive: 0x6b5a33, emissiveIntensity: 0.6 }),
    frame: std(0xfafafa, 0.5),
    door: std(0xe8e2d8, 0.6),
    threshold: std(0xa88a68, 0.6),
    ceiling: std(0xffffff, 1, { side: THREE.BackSide, emissive: 0xe8e6e2, emissiveIntensity: 0.55 }),
    ground: std(0xd7d3cb, 1),
    books: [0x8c3b2e, 0x2f5d7c, 0xc9a43b, 0x4f6f52, 0xd8d2c4, 0x6b4c7a, 0x2b2b2b].map((c) => std(c, 0.8)),
  };
}
export const mats = () => (shared ??= makeMaterials());

const WALL_COLORS: Record<RoomType, number> = {
  living: 0xf2efe9,
  bedroom: 0xf0ece8,
  kids: 0xeef2e8,
  office: 0xeef0f2,
  kitchen: 0xf4efe4,
  bathroom: 0xe5ecef,
  toilet: 0xe5ecef,
  hallway: 0xefebe5,
  other: 0xf2efe9,
};
const wallMats = new Map<RoomType, THREE.MeshStandardMaterial>();
const wallMat = (t: RoomType) => {
  let m = wallMats.get(t);
  if (!m) wallMats.set(t, (m = std(WALL_COLORS[t], 0.95)));
  return m;
};

/* ---------- Floors: textures drawn on a canvas, so nothing is downloaded ---------- */

/** One texture repeat covers this many cm */
const TEX_CM = 160;

function canvasTexture(draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  draw(canvas.getContext("2d")!, 512);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A small, repeatable random sequence, so the same plan always looks the same */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
const hash = (text: string) => [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);

const woodTexture = () =>
  canvasTexture((c, s) => {
    const r = rng(7);
    const rows = 10;
    const ph = s / rows;
    for (let row = 0; row < rows; row++) {
      // Planks of different lengths, the joints shifted from row to row
      let x = -r() * s * 0.6;
      while (x < s) {
        const len = s * (0.45 + r() * 0.4);
        const l = 60 + r() * 8;
        c.fillStyle = `hsl(${30 + r() * 5}, ${26 + r() * 8}%, ${l}%)`;
        // Drawn again a tile to each side, so the pattern repeats without a seam
        for (const dx of [-s, 0, s]) c.fillRect(x + dx, row * ph, len, ph);
        c.strokeStyle = "rgba(70,45,25,0.12)";
        c.lineWidth = 1;
        for (let g = 0; g < 4; g++) {
          const gy = row * ph + 4 + r() * (ph - 8);
          c.beginPath();
          c.moveTo(x, gy);
          c.bezierCurveTo(x + len / 3, gy + r() * 4 - 2, x + (2 * len) / 3, gy + r() * 4 - 2, x + len, gy);
          c.stroke();
        }
        c.fillStyle = "rgba(60,40,25,0.35)";
        c.fillRect(x, row * ph, 1.5, ph);
        x += len;
      }
      c.fillStyle = "rgba(60,40,25,0.3)";
      c.fillRect(0, row * ph, s, 1.5);
    }
  });

const tileTexture = (n: number, hue: number, sat: number, light: number) =>
  canvasTexture((c, s) => {
    const r = rng(n * 31 + hue);
    const ts = s / n;
    c.fillStyle = `hsl(${hue}, ${sat}%, ${light - 12}%)`;
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        c.fillStyle = `hsl(${hue}, ${sat}%, ${light - 2 + r() * 4}%)`;
        c.fillRect(i * ts + 1.5, j * ts + 1.5, ts - 3, ts - 3);
      }
  });

let floors: Record<"wood" | "kitchen" | "bath", THREE.MeshStandardMaterial> | null = null;
function floorMat(t: RoomType) {
  floors ??= {
    wood: std(0xffffff, 0.7, { map: woodTexture() }),
    // 60 cm tiles in the kitchen, 30 cm in the bathroom (the texture covers TEX_CM)
    kitchen: std(0xffffff, 0.45, { map: tileTexture(3, 38, 18, 84) }),
    bath: std(0xffffff, 0.35, { map: tileTexture(5, 200, 8, 90) }),
  };
  if (t === "kitchen") return floors.kitchen;
  if (t === "bathroom" || t === "toilet") return floors.bath;
  return floors.wood;
}

/* ---------- Pieces ---------- */

function box(
  parent: THREE.Object3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  m: THREE.Material,
) {
  const mesh = new THREE.Mesh(BOX, m);
  mesh.position.set(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1));
  mesh.scale.set(
    Math.max(Math.abs(x1 - x0), 0.01),
    Math.max(Math.abs(y1 - y0), 0.01),
    Math.max(Math.abs(z1 - z0), 0.01),
  );
  const solid = !(m as THREE.MeshStandardMaterial).transparent;
  mesh.castShadow = solid;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A cylinder standing on y0, centred on x, z; rx and rz make it oval */
function cyl(
  parent: THREE.Object3D,
  x: number,
  z: number,
  y0: number,
  y1: number,
  rx: number,
  rz: number,
  m: THREE.Material,
) {
  const mesh = new THREE.Mesh(CYL, m);
  mesh.position.set(x, y0, z);
  mesh.scale.set(rx * 2, y1 - y0, rz * 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** A box in the room, given as a rectangle on the plan */
const boxAt = (parent: THREE.Object3D, r: Rect, y0: number, y1: number, m: THREE.Material) =>
  box(parent, r.x, r.x + r.w, y0, y1, r.y, r.y + r.h, m);

type Ctx = {
  /** Spans along the piece's back (from its left end) where a window is right behind it */
  windows: [number, number][];
  rand: () => number;
};

/* Each model is built in the piece's own terms: x (u) along its back from the left, z (v) from the
   back (0) to the front (D), y up. */
type Model = (g: THREE.Group, W: number, D: number, c: Ctx) => void;

const legs = (g: THREE.Group, W: number, D: number, h: number, t: number, m: THREE.Material, inset = 2) => {
  for (const [x, z] of [
    [inset, inset],
    [W - inset - t, inset],
    [inset, D - inset - t],
    [W - inset - t, D - inset - t],
  ])
    box(g, x, x + t, 0, h, z, z + t, m);
};

const handle = (g: THREE.Group, x: number, y: number, z: number, vertical = false) =>
  vertical
    ? box(g, x - 1, x + 1, y - 10, y + 10, z, z + 2, mats().metal)
    : box(g, x - 8, x + 8, y - 1, y + 1, z, z + 2, mats().metal);

/** Door seams and handles on a cabinet front */
function fronts(
  g: THREE.Group,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z: number,
  count: number,
  drawers = false,
) {
  const m = mats();
  const w = (x1 - x0) / count;
  for (let i = 1; i < count; i++) box(g, x0 + i * w - 0.4, x0 + i * w + 0.4, y0 + 1, y1 - 1, z, z + 0.3, m.seam);
  for (let i = 0; i < count; i++) {
    if (drawers) continue;
    const hx = i % 2 ? x0 + i * w + 6 : x0 + (i + 1) * w - 6;
    handle(g, hx, y0 + Math.min((y1 - y0) / 2, 100), z, true);
  }
}

function chair(parent: THREE.Object3D, x: number, z: number, angle: number) {
  const m = mats();
  const c = new THREE.Group();
  // Facing +z (towards the table) before turning
  box(c, -22, 22, 44, 48, -22, 22, m.woodDark);
  for (const [lx, lz] of [
    [-20, -20],
    [17, -20],
    [-20, 17],
    [17, 17],
  ])
    box(c, lx, lx + 3, 0, 44, lz, lz + 3, m.woodDark);
  box(c, -22, 22, 48, 90, -22, -19, m.woodDark);
  c.position.set(x, 0, z);
  c.rotation.y = angle;
  parent.add(c);
}

const bed: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 8, 32, 0, D, m.woodDark);
  legs(g, W, D, 8, 6, m.woodDark, 4);
  box(g, 0, W, 0, 105, 0, 7, m.woodDark);
  box(g, 3, W - 3, 32, 54, 8, D - 3, m.linen);
  const pillows = W >= 120 ? 2 : 1;
  const pw = (W - 16 - (pillows - 1) * 6) / pillows;
  for (let i = 0; i < pillows; i++) box(g, 8 + i * (pw + 6), 8 + i * (pw + 6) + pw, 54, 66, 12, 50, m.pillow);
  box(g, 1, W - 1, 46, 58, D * 0.38, D - 1, m.blanket);
};

const nightstand: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 0, 52, 0, D, m.wood);
  box(g, 3, W - 3, 34, 35, D, D + 0.3, m.seam);
  handle(g, W / 2, 43, D);
  cyl(g, W / 2, D / 2, 52, 54, 7, 7, m.metal);
  cyl(g, W / 2, D / 2, 54, 82, 1, 1, m.metal);
  const shade = cyl(g, W / 2, D / 2, 74, 96, 12, 12, m.shade);
  shade.castShadow = false;
};

const cabinet =
  (height: number, body: "white" | "wood"): Model =>
  (g, W, D) => {
    const m = mats();
    box(g, 0, W, 0, 8, 2, D - 4, m.woodDark);
    box(g, 0, W, 8, height, 0, D, m[body]);
    fronts(g, 0, W, 8, height, D, Math.max(1, Math.round(W / 50)));
  };

const dresser: Model = (g, W, D) => {
  const m = mats();
  legs(g, W, D, 10, 4, m.woodDark, 4);
  box(g, 0, W, 10, 85, 0, D, m.wood);
  for (const y of [35, 60]) box(g, 2, W - 2, y - 0.4, y + 0.4, D, D + 0.3, m.seam);
  for (const y of [22, 47, 72]) handle(g, W / 2, y, D);
};

const desk: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 72, 75, 0, D, m.wood);
  box(g, 0, 3, 0, 72, 3, D - 3, m.white);
  box(g, W - 3, W, 0, 72, 3, D - 3, m.white);
  box(g, 3, W - 3, 40, 70, 4, 6, m.white);
  // A laptop and the chair pulled up to the desk
  box(g, W / 2 - 17, W / 2 + 17, 75, 76.5, D / 2 - 12, D / 2 + 10, m.metal);
  const lid = box(g, W / 2 - 17, W / 2 + 17, 75, 98, D / 2 - 13, D / 2 - 12, m.metal);
  lid.rotation.x = -0.25;
  chair(g, W / 2, D + 12, Math.PI);
};

function upholstered(g: THREE.Group, W: number, D: number, arm: number, cushions: number, fabric: THREE.Material) {
  const m = mats();
  legs(g, W, D, 8, 5, m.woodDark, 6);
  box(g, 0, W, 8, 26, 0, D, fabric);
  box(g, 0, W, 26, 82, 0, 20, fabric);
  box(g, 0, arm, 26, 60, 0, D, fabric);
  box(g, W - arm, W, 26, 60, 0, D, fabric);
  const cw = (W - 2 * arm - (cushions - 1)) / cushions;
  for (let i = 0; i < cushions; i++) {
    const x = arm + i * (cw + 1);
    box(g, x, x + cw, 26, 44, 20, D - 1, fabric);
    box(g, x + 2, x + cw - 2, 44, 76, 20, 34, fabric).rotation.x = -0.12;
  }
}

const sofa: Model = (g, W, D) => upholstered(g, W, D, 16, W >= 200 ? 3 : 2, mats().fabric);
const armchair: Model = (g, W, D) => upholstered(g, W, D, 14, 1, mats().fabricWarm);

const coffeeTable: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 38, 42, 0, D, m.wood);
  box(g, 4, W - 4, 12, 14, 4, D - 4, m.wood);
  legs(g, W, D, 38, 4, m.woodDark, 3);
  box(g, W * 0.3, W * 0.3 + 22, 42, 45, D / 2 - 10, D / 2 + 6, m.books[1]);
};

const tvUnit: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 0, 6, 3, D - 3, m.woodDark);
  box(g, 0, W, 6, 48, 0, D, m.white);
  fronts(g, 0, W, 6, 48, D, Math.max(2, Math.round(W / 60)), true);
  // A 55" TV, smaller on a narrow stand
  const tw = Math.min(W - 16, 123);
  const th = (tw * 9) / 16;
  const x0 = (W - tw) / 2;
  box(g, W / 2 - 14, W / 2 + 14, 48, 50, D / 2 - 8, D / 2 + 6, m.black);
  box(g, W / 2 - 2, W / 2 + 2, 50, 58, D / 2 - 6, D / 2 - 3, m.black);
  box(g, x0, x0 + tw, 56, 56 + th, D / 2 - 7, D / 2 - 3, m.black);
  box(g, x0 + 1, x0 + tw - 1, 57, 55 + th, D / 2 - 3, D / 2 - 2.6, m.screen);
};

const shelving: Model = (g, W, D, c) => {
  const m = mats();
  const H = 200;
  box(g, 0, 2.5, 0, H, 0, D, m.wood);
  box(g, W - 2.5, W, 0, H, 0, D, m.wood);
  box(g, 0, W, 0, H, 0, 1.5, m.wood);
  for (let y = 0; y < H - 3; y += 39.5) box(g, 2.5, W - 2.5, y, y + 2.5, 1.5, D, m.wood);
  box(g, 2.5, W - 2.5, H - 2.5, H, 1.5, D, m.wood);
  // Books, standing and lying, different on every shelf
  for (let y = 2.5; y < H - 30; y += 39.5) {
    let x = 4 + c.rand() * 10;
    while (x < W - 12) {
      if (c.rand() < 0.15) {
        x += 8 + c.rand() * 14;
        continue;
      }
      const t = 2.5 + c.rand() * 3.5;
      const h = 20 + c.rand() * 12;
      const book = m.books[Math.floor(c.rand() * m.books.length)];
      box(g, x, x + t, y, y + h, D - 4 - (18 + c.rand() * 6), D - 4, book);
      x += t + 0.4;
    }
  }
};

const counter: Model = (g, W, D, c) => {
  const m = mats();
  box(g, 0, W, 0, 10, 2, D - 6, m.black);
  box(g, 0, W, 10, 86, 0, D - 2, m.white);
  fronts(g, 0, W, 10, 86, D - 2, Math.max(1, Math.round(W / 60)));
  box(g, -1, W + 1, 86, 90, 0, D + 1, m.stone);
  if (W >= 120) {
    // A sink and a hob on the worktop
    const sx = W * 0.3;
    box(g, sx - 22, sx + 22, 90, 90.4, 12, 50, m.metal);
    box(g, sx - 19, sx + 19, 90.4, 90.6, 15, 47, m.black);
    cyl(g, sx, 8, 90, 116, 1.3, 1.3, m.metal);
    box(g, sx - 1.3, sx + 1.3, 112, 115, 8, 22, m.metal);
    const hx = W * 0.72;
    box(g, hx - 30, hx + 30, 90, 90.6, 8, 52, m.black);
    for (const [dx, dz] of [
      [-14, 18],
      [14, 18],
      [-14, 40],
      [14, 40],
    ])
      cyl(g, hx + dx, dz, 90.6, 90.8, 8, 8, m.screen);
  }
  // Wall cabinets above, except over a window
  let spans: [number, number][] = [[0, W]];
  for (const [a, b] of c.windows) {
    spans = spans.flatMap(([s, e]): [number, number][] => {
      if (b + 5 <= s || a - 5 >= e) return [[s, e]];
      return [
        [s, Math.max(s, a - 5)],
        [Math.min(e, b + 5), e],
      ];
    });
  }
  for (const [s, e] of spans) {
    if (e - s < 30) continue;
    box(g, s, e, 145, 215, 0, 35, m.white);
    fronts(g, s, e, 145, 215, 35, Math.max(1, Math.round((e - s) / 60)));
  }
};

const fridge: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 0, 185, 0, D, m.white);
  box(g, 1, W - 1, 124.6, 125.4, D, D + 0.3, m.seam);
  handle(g, W - 6, 150, D, true);
  handle(g, W - 6, 100, D, true);
};

const diningTable: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 72, 76, 0, D, m.wood);
  legs(g, W, D, 72, 5, m.woodDark, 5);
  // Chairs on the long sides; at the ends too for a square or a long table
  const perSide = Math.max(1, Math.floor(W / 60));
  for (let i = 0; i < perSide; i++) {
    const x = (W / perSide) * (i + 0.5);
    chair(g, x, -14, 0);
    chair(g, x, D + 14, Math.PI);
  }
  if (W - D < 10 || W >= 160) {
    chair(g, -14, D / 2, Math.PI / 2);
    chair(g, W + 14, D / 2, -Math.PI / 2);
  }
};

const bathtub: Model = (g, W, D) => {
  const m = mats();
  const t = 7;
  box(g, 0, W, 0, 56, 0, t, m.porcelain);
  box(g, 0, W, 0, 56, D - t, D, m.porcelain);
  box(g, 0, t, 0, 56, t, D - t, m.porcelain);
  box(g, W - t, W, 0, 56, t, D - t, m.porcelain);
  box(g, t, W - t, 0, 14, t, D - t, m.porcelain);
  cyl(g, W - 18, 4, 56, 70, 1.5, 1.5, m.metal);
  box(g, W - 19.5, W - 16.5, 67, 70, 4, 16, m.metal);
};

const shower: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 0, 8, 0, D, m.porcelain);
  box(g, 0, W, 8, 200, D - 1, D, m.glass);
  box(g, W - 1, W, 8, 200, 0, D - 1, m.glass);
  box(g, 0, W, 199, 201, D - 2, D, m.metal);
  cyl(g, W / 2, 4, 120, 205, 1.2, 1.2, m.metal);
  cyl(g, W / 2, 14, 200, 202, 10, 10, m.metal);
  box(g, W / 2 - 1, W / 2 + 1, 203, 205, 4, 14, m.metal);
};

const sink: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 15, 80, 0, D, m.wood);
  fronts(g, 0, W, 15, 80, D, W >= 60 ? 2 : 1);
  box(g, 0, W, 80, 86, 0, D + 1, m.porcelain);
  cyl(g, W / 2, D / 2 + 3, 85.8, 86.2, W / 2 - 9, D / 2 - 9, m.stone);
  cyl(g, W / 2, 6, 86, 100, 1.4, 1.4, m.metal);
  box(g, W / 2 - 1.4, W / 2 + 1.4, 97, 100, 6, 15, m.metal);
  // The mirror on the wall above
  box(g, 4, W - 4, 110, 175, -1, 0.5, m.mirror);
};

const toilet: Model = (g, W) => {
  const m = mats();
  const x = W / 2;
  box(g, x - 18, x + 18, 40, 80, 0, 17, m.porcelain);
  box(g, x - 4, x + 4, 80, 81, 6, 11, m.metal);
  cyl(g, x, 34, 0, 30, 12, 15, m.porcelain);
  cyl(g, x, 40, 30, 40, 18, 23, m.porcelain);
  cyl(g, x, 40, 40, 43, 18, 23, m.porcelain);
};

const washer: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 0, 85, 0, D, m.white);
  box(g, 1, W - 1, 72, 73, D, D + 0.3, m.seam);
  const door = cyl(g, W / 2, D + 1, 0, 2, 18, 18, m.screen);
  door.rotation.x = Math.PI / 2;
  door.position.set(W / 2, 40, D - 1);
  const ring = cyl(g, W / 2, D + 0.5, 0, 1.5, 21, 21, m.metal);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(W / 2, 40, D - 1.2);
  box(g, 6, 22, 76, 81, D, D + 0.5, m.black);
};

const shoeBench: Model = (g, W, D) => {
  const m = mats();
  box(g, 0, W, 0, 3, 0, D, m.wood);
  box(g, 0, W, 18, 20, 0, D, m.wood);
  box(g, 0, 2, 0, 40, 0, D, m.wood);
  box(g, W - 2, W, 0, 40, 0, D, m.wood);
  box(g, 0, W, 38, 40, 0, D, m.wood);
  box(g, 1, W - 1, 40, 46, 1, D - 1, m.fabricWarm);
  for (let x = 6; x + 10 < W; x += 22) {
    box(g, x, x + 9, 3, 12, D - 28, D - 3, m.black);
    box(g, x + 10, x + 19, 3, 12, D - 28, D - 3, m.black);
  }
};

const MODELS: Record<FurnitureType, Model> = {
  "bed-double": bed,
  "bed-single": bed,
  nightstand,
  wardrobe: cabinet(220, "white"),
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
  "hall-wardrobe": cabinet(210, "wood"),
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

function furniture(room: Room, i: Item): THREE.Group {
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
  MODELS[i.type](inner, i.W, i.D, { windows, rand: rng(hash(i.id)) });
  inner.position.set(-i.W / 2, 0, -i.D / 2);
  const outer = new THREE.Group();
  outer.add(inner);
  outer.rotation.y = TURN[i.facing];
  outer.position.set(fp.x + fp.w / 2, 0, fp.y + fp.h / 2);
  return outer;
}

/* ---------- Walls, doors and windows ---------- */

/** A piece of wall (or of a window or door) that the cut-away view lowers or hides */
export type WallPart = {
  mesh: THREE.Mesh;
  /** The room side it belongs to: the view lowers it when the camera is beyond that side */
  side: Side;
  line: number;
  base: number;
  height: number;
  /** Its current height while it moves */
  shown: number;
};

const lineOf = (r: Rect, s: Side) => ({ n: r.y, s: r.y + r.h, w: r.x, e: r.x + r.w })[s];
const along = (s: Side) => s === "n" || s === "s";

/** A rectangle on the plan by a wall: from a to b along it, from i0 to i1 cm into the room */
function byWall(r: Rect, s: Side, a: number, b: number, i0: number, i1: number): Rect {
  switch (s) {
    case "n":
      return { x: a, y: r.y + i0, w: b - a, h: i1 - i0 };
    case "s":
      return { x: a, y: r.y + r.h - i1, w: b - a, h: i1 - i0 };
    case "w":
      return { x: r.x + i0, y: a, w: i1 - i0, h: b - a };
    case "e":
      return { x: r.x + r.w - i1, y: a, w: i1 - i0, h: b - a };
  }
}

const openingSpan = (r: Rect, o: Opening): [number, number] => {
  const start = (along(o.side) ? r.x : r.y) + o.offset;
  return [start, start + o.width];
};

/** The room across this side, close enough to share the wall, and how far its wall line is */
const neighbours = (rooms: Room[], r: Room, s: Side) =>
  rooms.filter(
    (o) =>
      o !== r &&
      Math.abs(lineOf(o, OPPOSITE[s]) - lineOf(r, s)) <= SHARED_GAP &&
      (along(s) ? o.x < r.x + r.w && r.x < o.x + o.w : o.y < r.y + r.h && r.y < o.y + o.h),
  );

/** How far the next room's wall line is beyond this side (negative when the rooms overlap) */
const gapTo = (r: Room, n: Room, s: Side) =>
  (lineOf(n, OPPOSITE[s]) - lineOf(r, s)) * (s === "n" || s === "w" ? -1 : 1);

export type Flat = {
  root: THREE.Group;
  parts: WallPart[];
  ceilings: THREE.Object3D[];
  labels: THREE.Sprite[];
  /** What you can't walk through, on the plan */
  obstacles: Rect[];
  bounds: Rect;
  dispose: () => void;
};

export function buildFlat(plan: Plan, label: (r: Room) => string): Flat {
  const m = mats();
  const root = new THREE.Group();
  const parts: WallPart[] = [];
  const ceilings: THREE.Object3D[] = [];
  const labels: THREE.Sprite[] = [];
  const obstacles: Rect[] = [];
  const owned: { dispose: () => void }[] = [];

  const part = (r: Room, s: Side, rect: Rect, y0: number, y1: number, mat: THREE.Material, solid: boolean) => {
    const mesh = boxAt(root, rect, y0, y1, mat);
    parts.push({ mesh, side: s, line: lineOf(r, s), base: y0, height: y1 - y0, shown: y1 - y0 });
    if (solid && y0 < 100) obstacles.push(rect);
    return mesh;
  };

  for (const r of plan.rooms) {
    // The floor, its pattern the same size in every room
    const floor = new THREE.PlaneGeometry(r.w, r.h);
    const uv = floor.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * r.w) / TEX_CM, (uv.getY(k) * r.h) / TEX_CM);
    owned.push(floor);
    const fm = new THREE.Mesh(floor, floorMat(r.type));
    fm.rotation.x = -Math.PI / 2;
    fm.position.set(r.x + r.w / 2, 0.2, r.y + r.h / 2);
    fm.receiveShadow = true;
    root.add(fm);

    const ceiling = new THREE.Mesh(floor, m.ceiling);
    ceiling.rotation.x = -Math.PI / 2;
    ceiling.position.set(r.x + r.w / 2, WALL_H, r.y + r.h / 2);
    ceiling.visible = false;
    root.add(ceiling);
    ceilings.push(ceiling);

    const wm = wallMat(r.type);
    // Walls stand outside the room, so the room keeps the size it has on the plan and furniture
    // set against a wall doesn't go into it. Between rooms each takes half of the gap; rooms drawn
    // edge to edge get a thin wall, half in each.
    const depth = {} as Record<Side, { out: number; in: number }>;
    for (const s of ["n", "e", "s", "w"] as Side[]) {
      const gaps = neighbours(plan.rooms, r, s).map((n) => Math.max(0, gapTo(r, n, s)));
      const out = Math.min(WALL_T, gaps.length ? Math.min(...gaps) / 2 : WALL_T);
      depth[s] = { out, in: out >= 2 ? 0 : 2 - out };
    }
    for (const s of ["n", "e", "s", "w"] as Side[]) {
      const { out, in: inn } = depth[s];
      // The north and south walls run over the corners; the east and west ones fit between them
      const start = along(s) ? r.x - depth.w.out : r.y + depth.n.in;
      const end = along(s) ? r.x + r.w + depth.e.out : r.y + r.h - depth.s.in;
      const wall = (a: number, b: number) => byWall(r, s, a, b, -out, inn);
      const mid = (inn - out) / 2;
      const across = (a: number, b: number, t: number) => byWall(r, s, a, b, mid - t, mid + t);
      type Gap = { a: number; b: number; kind: "door" | "window"; own?: Opening };
      const gaps: Gap[] = r.openings
        .filter((o) => o.side === s)
        .map((o) => {
          const [a, b] = openingSpan(r, o);
          return { a, b, kind: o.kind, own: o };
        });
      // A door drawn in the next room opens this wall too
      for (const n of neighbours(plan.rooms, r, s))
        for (const o of n.openings)
          if (o.kind === "door" && o.side === OPPOSITE[s]) {
            const [a, b] = openingSpan(n, o);
            gaps.push({ a, b, kind: "door" });
          }
      gaps.sort((p, q) => p.a - q.a);

      let at = start;
      for (const g of gaps) {
        const a = Math.max(g.a, at, start);
        const b = Math.min(g.b, end);
        if (b - a < 1) continue;
        if (a - at > 0.5) part(r, s, wall(at, a), 0, WALL_H, wm, true);
        if (g.kind === "door") {
          part(r, s, wall(a, b), DOOR_H, WALL_H, wm, false);
          if (g.own) {
            // The leaf stands open into the room, on its hinge at the opening's start
            const leaf = byWall(r, s, a + 1, a + 5, inn, inn + Math.max(20, b - a - 6));
            part(r, s, leaf, 0, DOOR_H - 2, m.door, true);
            // A threshold under the doorway, over to the next room
            const reach = Math.max(out, ...neighbours(plan.rooms, r, s).map((n) => gapTo(r, n, s)));
            if (reach > 0.5) boxAt(root, byWall(r, s, a, b, -reach, 0), 0, 0.6, m.threshold);
          }
        } else {
          part(r, s, wall(a, b), 0, SILL, wm, true);
          part(r, s, wall(a, b), WIN_TOP, WALL_H, wm, false);
          part(r, s, across(a, b, 0.5), SILL, WIN_TOP, m.glass, false);
          // Frame, a mullion on wide windows, and the sill board
          part(r, s, across(a, b, 3), SILL, SILL + 5, m.frame, false);
          part(r, s, across(a, b, 3), WIN_TOP - 5, WIN_TOP, m.frame, false);
          part(r, s, across(a, a + 5, 3), SILL, WIN_TOP, m.frame, false);
          part(r, s, across(b - 5, b, 3), SILL, WIN_TOP, m.frame, false);
          if (b - a > 100) {
            const c = (a + b) / 2;
            part(r, s, across(c - 2.5, c + 2.5, 3), SILL, WIN_TOP, m.frame, false);
          }
          part(r, s, byWall(r, s, a - 4, b + 4, -out, inn + 6), SILL - 3, SILL, m.frame, false);
        }
        at = Math.max(at, b);
      }
      if (end - at > 0.5) part(r, s, wall(at, end), 0, WALL_H, wm, true);
    }

    for (const i of r.items) {
      root.add(furniture(r, i));
      obstacles.push(footprint(i));
    }

    const sprite = labelSprite(label(r));
    sprite.position.set(r.x + r.w / 2, WALL_H + 40, r.y + r.h / 2);
    owned.push(sprite.material.map!, sprite.material);
    root.add(sprite);
    labels.push(sprite);
  }

  // The ground under the flat, so gaps between traced rooms aren't holes
  const bounds = flatBounds(plan);
  const pad = 600;
  const groundGeo = new THREE.PlaneGeometry(bounds.w + pad * 2, bounds.h + pad * 2);
  owned.push(groundGeo);
  const ground = new THREE.Mesh(groundGeo, m.ground);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(bounds.x + bounds.w / 2, -0.5, bounds.y + bounds.h / 2);
  ground.receiveShadow = true;
  root.add(ground);

  return {
    root,
    parts,
    ceilings,
    labels,
    obstacles,
    bounds,
    dispose: () => owned.forEach((o) => o.dispose()),
  };
}

export function flatBounds(plan: Plan): Rect {
  if (!plan.rooms.length) return { x: 0, y: 0, w: 500, h: 500 };
  const x0 = Math.min(...plan.rooms.map((r) => r.x));
  const y0 = Math.min(...plan.rooms.map((r) => r.y));
  const x1 = Math.max(...plan.rooms.map((r) => r.x + r.w));
  const y1 = Math.max(...plan.rooms.map((r) => r.y + r.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The room's name floating above it in the overview */
function labelSprite(text: string) {
  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d")!;
  const font = "600 44px system-ui, -apple-system, Segoe UI, sans-serif";
  c.font = font;
  const w = Math.ceil(c.measureText(text).width) + 48;
  canvas.width = w;
  canvas.height = 76;
  c.font = font;
  c.fillStyle = "rgba(255,255,255,0.92)";
  c.beginPath();
  c.roundRect(0, 0, w, 76, 38);
  c.fill();
  c.fillStyle = "#1a1a1a";
  c.textBaseline = "middle";
  c.fillText(text, 24, 40);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }));
  const h = 34;
  sprite.scale.set((h * w) / 76, h, 1);
  sprite.renderOrder = 10;
  return sprite;
}
