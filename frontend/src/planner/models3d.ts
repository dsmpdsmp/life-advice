import * as THREE from "three";
import { furniture } from "./furniture3d";
import { canvasTexture, mergeByMaterial, rng, std } from "./kit3d";
import { footprint, OPPOSITE } from "./layout";
import type { Opening, Plan, Rect, Room, RoomType, Side } from "./types";

/*
 * The flat in 3D, built from the plan. Units are centimetres, as on the plan: the plan's x is
 * three's x, the plan's y (south) is three's z, and three's y is up. The furniture models are in
 * furniture3d.ts.
 */

export const WALL_H = 270;
export const WALL_T = 10;
const DOOR_H = 210;
const SILL = 85;
const WIN_TOP = 230;
/** Rooms traced this close apart share a wall: a door in one opens the other's wall too */
const SHARED_GAP = 40;

// One box, scaled for every piece of wall: its corner at the origin, so a wall can drop to a strip
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);

let shared: ReturnType<typeof makeMaterials> | null = null;
function makeMaterials() {
  return {
    glass: new THREE.MeshStandardMaterial({
      color: 0xcfe6f0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    frame: std(0xfafafa, 0.5),
    // Doors in wood, so an open leaf doesn't pass for a bit of wall; the front door dark and solid
    door: std(0xd2b48f, 0.55),
    doorPanel: std(0xc6a780, 0.6),
    casing: std(0xf3efe8, 0.5),
    entrance: std(0x4f4842, 0.45, { metalness: 0.35 }),
    skirting: std(0xf6f4f0, 0.5),
    handle: std(0xd9dcde, 0.25, { metalness: 0.9 }),
    threshold: std(0xa88a68, 0.6),
    ceiling: std(0xffffff, 1, { side: THREE.BackSide, emissive: 0xe8e6e2, emissiveIntensity: 0.55 }),
    ground: std(0xd7d3cb, 1),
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

/** A box in the room, given as a rectangle on the plan */
const boxAt = (parent: THREE.Object3D, r: Rect, y0: number, y1: number, m: THREE.Material) =>
  box(parent, r.x, r.x + r.w, y0, y1, r.y, r.y + r.h, m);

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
  const furnishings = new THREE.Group();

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
      // A stretch of wall from the floor, with a skirting board along its inner face
      const solid = (a: number, b: number, top: number) => {
        part(r, s, wall(a, b), 0, top, wm, true);
        part(r, s, byWall(r, s, a, b, inn, inn + 1.5), 0, 8, m.skirting, false);
      };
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
        if (a - at > 0.5) solid(at, a, WALL_H);
        if (g.kind === "door") {
          part(r, s, wall(a, b), DOOR_H, WALL_H, wm, false);
          // The frame: linings across the wall's depth and a casing round the opening on this side
          part(r, s, wall(a, a + 2), 0, DOOR_H, m.casing, false);
          part(r, s, wall(b - 2, b), 0, DOOR_H, m.casing, false);
          part(r, s, wall(a, b), DOOR_H - 2, DOOR_H, m.casing, false);
          const c0 = Math.max(start, a - 7);
          const c1 = Math.min(end, b + 7);
          part(r, s, byWall(r, s, c0, a, inn, inn + 1.5), 0, DOOR_H + 7, m.casing, false);
          part(r, s, byWall(r, s, b, c1, inn, inn + 1.5), 0, DOOR_H + 7, m.casing, false);
          part(r, s, byWall(r, s, c0, c1, inn, inn + 1.5), DOOR_H, DOOR_H + 7, m.casing, false);
          const [lo, hi] = along(s) ? [r.x, r.x + r.w] : [r.y, r.y + r.h];
          const outside =
            g.own &&
            !neighbours(plan.rooms, r, s).some((n) =>
              along(s) ? n.x < b && a < n.x + n.w : n.y < b && a < n.y + n.h,
            ) &&
            a >= lo - 1 &&
            b <= hi + 1;
          if (outside) {
            // The front door: shut, in the middle of the wall, with a handle on each side
            part(r, s, byWall(r, s, a + 2, b - 2, mid - 3, mid + 3), 0, DOOR_H - 2, m.entrance, true);
            for (const [d0, d1] of [
              [mid + 3, mid + 6],
              [mid - 6, mid - 3],
            ])
              part(r, s, byWall(r, s, b - 18, b - 6, d0, d1), 98, 101, m.handle, false);
          } else if (g.own) {
            // The leaf stands open into the room, on its hinge at the opening's start
            const len = Math.max(20, b - a - 6);
            const leaf = byWall(r, s, a + 2, a + 6, inn, inn + len);
            part(r, s, leaf, 0, DOOR_H - 2, m.door, true);
            // Two raised panels on each face
            for (const [f0, f1] of [
              [a + 1.6, a + 2],
              [a + 6, a + 6.4],
            ])
              for (const [y0, y1] of [
                [18, 92],
                [108, DOOR_H - 18],
              ])
                part(r, s, byWall(r, s, f0, f1, inn + 12, inn + len - 12), y0, y1, m.doorPanel, false);
            // Lever handles on both faces, by the leaf's free edge
            for (const [h0, h1] of [
              [a - 0.5, a + 2],
              [a + 6, a + 8.5],
            ])
              part(r, s, byWall(r, s, h0, h1, inn + len - 14, inn + len - 4), 98, 100.5, m.handle, false);
            // A threshold under the doorway, over to the next room
            const reach = Math.max(out, ...neighbours(plan.rooms, r, s).map((n) => gapTo(r, n, s)));
            if (reach > 0.5) boxAt(root, byWall(r, s, a, b, -reach, 0), 0, 0.6, m.threshold);
          }
        } else {
          solid(a, b, SILL);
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
      if (end - at > 0.5) solid(at, end, WALL_H);
    }

    for (const i of r.items) {
      furnishings.add(furniture(r, i));
      obstacles.push(footprint(i));
    }

    const sprite = labelSprite(label(r));
    sprite.position.set(r.x + r.w / 2, WALL_H + 40, r.y + r.h / 2);
    owned.push(sprite.material.map!, sprite.material);
    root.add(sprite);
    labels.push(sprite);
  }

  // All the furniture as one mesh per material: hundreds of parts, a few draw calls
  const merged = mergeByMaterial(furnishings);
  merged.meshes.forEach((mesh) => root.add(mesh));
  owned.push(...merged.owned);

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
