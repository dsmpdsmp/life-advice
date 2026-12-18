import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * Building blocks for the 3D furniture: materials with textures drawn on a canvas (nothing is
 * downloaded), and shapes placed by their extents in centimetres. Geometry is cached by size and
 * shared; a finished set of furniture is merged into one mesh per material, so hundreds of
 * small parts cost a few draw calls.
 */

export const std = (color: number, roughness = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

/** A small, repeatable random sequence, so the same plan always looks the same */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
export const hash = (text: string) =>
  [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261);

export function canvasTexture(draw: (c: CanvasRenderingContext2D, s: number) => void, size = 512, srgb = true) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!, size);
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Shapes get UVs in metres (see boxUV): `repeat` says how many tiles fit in a metre */
const tiled = (t: THREE.Texture, perMetre: number) => {
  t.repeat.set(perMetre, perMetre);
  return t;
};

/* ---------- Textures ---------- */

/** Wood grain, pale, so a material's colour can tint it into any species. It runs up the
    fronts and sides (the texture is turned a quarter), as on real doors and panels. */
const grainTexture = () => {
  const t = canvasTexture((c, s) => {
    const r = rng(11);
    c.fillStyle = "#e4d2b8";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 110; i++) {
      const y = r() * s;
      const amp = 0.8 + r() * 2.5;
      const light = r() < 0.45;
      c.strokeStyle = light ? `rgba(255,246,232,${0.1 + r() * 0.12})` : `rgba(125,85,50,${0.05 + r() * 0.09})`;
      c.lineWidth = 0.6 + r() * 2;
      const waves = 1 + Math.floor(r() * 2);
      c.beginPath();
      for (let x = 0; x <= s; x += 16) {
        const yy = y + Math.sin((x / s) * Math.PI * 2 * waves + i) * amp;
        if (x === 0) c.moveTo(x, yy);
        else c.lineTo(x, yy);
      }
      c.stroke();
    }
    for (let ring = 6; ring > 0; ring--) {
      c.strokeStyle = `rgba(110,72,42,${0.03 + ring * 0.01})`;
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(s * 0.3, s * 0.62, ring * 5, ring * 1.4, 0, 0, Math.PI * 2);
      c.stroke();
    }
  });
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI / 2;
  return t;
};

/** A woven fabric: fine threads with a little noise; grey, tinted by the material */
const weaveTexture = () =>
  canvasTexture(
    (c, s) => {
      const r = rng(5);
      const img = c.createImageData(s, s);
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          const warp = (x + (y % 4 < 2 ? 0 : 2)) % 4 < 2 ? 10 : -10;
          const v = 205 + warp + (r() - 0.5) * 30;
          const k = (y * s + x) * 4;
          img.data[k] = img.data[k + 1] = img.data[k + 2] = v;
          img.data[k + 3] = 255;
        }
      c.putImageData(img, 0, 0);
    },
    128,
  );

/** A flat-woven rug: stripes and a zigzag, tinted by the material */
const rugTexture = () =>
  canvasTexture((c, s) => {
    const r = rng(3);
    c.fillStyle = "#e9e4da";
    c.fillRect(0, 0, s, s);
    const bands = [0.08, 0.1, 0.42, 0.44, 0.56, 0.58, 0.9, 0.92];
    c.fillStyle = "#6d6660";
    for (const b of bands) c.fillRect(0, b * s, s, 0.012 * s);
    c.strokeStyle = "#8a7f74";
    c.lineWidth = s * 0.018;
    for (const mid of [0.26, 0.74]) {
      c.beginPath();
      for (let x = 0; x <= s; x += s / 16) c.lineTo(x, (mid + ((x / (s / 16)) % 2 ? 0.07 : -0.07)) * s);
      c.stroke();
    }
    const img = c.getImageData(0, 0, s, s);
    for (let k = 0; k < img.data.length; k += 4) {
      const n = (r() - 0.5) * 26;
      img.data[k] += n;
      img.data[k + 1] += n;
      img.data[k + 2] += n;
    }
    c.putImageData(img, 0, 0);
  });

/** White subway tiles for a kitchen backsplash */
const subwayTexture = () =>
  canvasTexture((c, s) => {
    const r = rng(9);
    c.fillStyle = "#c9c6c0";
    c.fillRect(0, 0, s, s);
    const th = s / 8;
    const tw = s / 4;
    for (let row = 0; row < 8; row++)
      for (let col = -1; col < 5; col++) {
        const x = col * tw + (row % 2 ? tw / 2 : 0);
        const l = 94 + r() * 4;
        c.fillStyle = `hsl(40, 10%, ${l}%)`;
        c.fillRect(x + 2, row * th + 2, tw - 4, th - 4);
      }
  });

/** Quartz worktop: pale with specks */
const speckTexture = () =>
  canvasTexture((c, s) => {
    const r = rng(21);
    c.fillStyle = "#ebe7e0";
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < 0.6 ? `rgba(120,115,108,${0.2 + r() * 0.4})` : `rgba(255,255,255,${0.5 + r() * 0.5})`;
      const d = 0.8 + r() * 2.2;
      c.fillRect(r() * s, r() * s, d, d);
    }
  });

/** What's on the TV: a soft picture, so the screen reads as a screen */
const screenTexture = () =>
  canvasTexture((c, s) => {
    const g = c.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, "#2b4a6b");
    g.addColorStop(0.55, "#b98a6a");
    g.addColorStop(0.62, "#3a4f5e");
    g.addColorStop(1, "#1b2630");
    c.fillStyle = g;
    c.fillRect(0, 0, s, s);
    c.fillStyle = "rgba(255,235,200,0.9)";
    c.beginPath();
    c.arc(s * 0.68, s * 0.5, s * 0.07, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#1e2b33";
    c.beginPath();
    c.moveTo(0, s * 0.6);
    for (let x = 0; x <= s; x += s / 10) c.lineTo(x, s * (0.5 + Math.sin(x / 40) * 0.04 + (x / s) * 0.05));
    c.lineTo(s, s);
    c.lineTo(0, s);
    c.fill();
  });

/* ---------- Materials ---------- */

const fabric = (color: number, map: THREE.Texture, rough = 0.95) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    map,
    sheen: 0.6,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.5),
  });

function makeKit() {
  const grain = tiled(grainTexture(), 1.4);
  const weave = tiled(weaveTexture(), 9);
  const rug = tiled(rugTexture(), 0.9);
  const screen = screenTexture();
  const wood = (color: number, rough = 0.55) => std(color, rough, { map: grain });
  return {
    oak: wood(0xe2c39a),
    ash: wood(0xf3e7d6, 0.5),
    walnut: wood(0x7a5640, 0.5),
    painted: std(0xf3f2ee, 0.45),
    paintedGrey: std(0x8d918f, 0.5),
    paintedSage: std(0xa9b59f, 0.5),
    inside: std(0xd9d4cc, 0.7),
    shadowGap: std(0x2a2826, 0.9),
    fabricGrey: fabric(0x8b9199, weave),
    fabricBeige: fabric(0xcdbda3, weave),
    fabricGreen: fabric(0x7d9280, weave),
    fabricBlue: fabric(0x5d7594, weave),
    fabricDark: fabric(0x45484d, weave),
    accentMustard: fabric(0xc99a3c, weave),
    accentTerracotta: fabric(0xb76a4d, weave),
    accentCream: fabric(0xeee6d8, weave),
    linen: fabric(0xf3f0ea, weave, 1),
    duvet: fabric(0xe8ecef, weave, 1),
    throw: fabric(0x9c7a5e, weave, 1),
    towel: fabric(0xe9e4dc, weave, 1),
    rug: std(0xffffff, 1, { map: rug }),
    bathMat: fabric(0xb9c4c8, weave, 1),
    steel: std(0xd4d7da, 0.28, { metalness: 0.9 }),
    chrome: std(0xf2f4f5, 0.08, { metalness: 1 }),
    brass: std(0xc9a560, 0.3, { metalness: 0.9 }),
    blackMetal: std(0x2b2c2f, 0.45, { metalness: 0.5 }),
    plastic: std(0xe9e8e4, 0.35),
    rubber: std(0x232324, 0.8),
    black: std(0x161718, 0.3),
    porcelain: new THREE.MeshPhysicalMaterial({ color: 0xfbfbfa, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 }),
    appliance: std(0xe7e9ea, 0.3, { metalness: 0.35 }),
    quartz: std(0xffffff, 0.3, { map: tiled(speckTexture(), 1.2) }),
    subway: std(0xffffff, 0.2, { map: tiled(subwayTexture(), 1.6) }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdcecf2,
      roughness: 0.04,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    smoked: new THREE.MeshPhysicalMaterial({ color: 0x20262b, roughness: 0.08, transparent: true, opacity: 0.85 }),
    mirror: std(0xd3e0e6, 0.06, { metalness: 0.6 }),
    screen: std(0x0b0d10, 0.18, { map: screen, emissiveMap: screen, emissive: 0xffffff, emissiveIntensity: 0.45 }),
    screenOff: std(0x0d1014, 0.12, { metalness: 0.3 }),
    lampShade: std(0xf6eedf, 0.9, { emissive: 0xffd9a0, emissiveIntensity: 0.35 }),
    led: std(0xffffff, 0.5, { emissive: 0xfff1dc, emissiveIntensity: 1 }),
    leaf: std(0x4f7d4c, 0.7, { side: THREE.DoubleSide }),
    leafDark: std(0x3a6140, 0.7, { side: THREE.DoubleSide }),
    soil: std(0x3b2f26, 1),
    terracotta: std(0xb96b4a, 0.85),
    ceramic: std(0xeeeae2, 0.35),
    ceramicDark: std(0x3f4a52, 0.35),
    paper: std(0xf6f3ec, 0.9),
    candle: std(0xf4efe4, 0.6, { emissive: 0x332211 }),
    fruit: [0xd9542e, 0xe2b43c, 0x8fb04a].map((c) => std(c, 0.45)),
    covers: [0x8c3b2e, 0x2f5d7c, 0xc9a43b, 0x4f6f52, 0xd8d2c4, 0x6b4c7a, 0x2b2b2b, 0xb9785a, 0x7c8a99].map((c) =>
      std(c, 0.75),
    ),
    clothes: [0x384a5e, 0x8a5a44, 0x6b6f72, 0xc2b59a, 0x2d2f33, 0x7e8f6d].map((c) => fabric(c, weave)),
    shoes: [0x2b2522, 0x7a5236, 0xe9e6e1, 0x3c4b63].map((c) => std(c, 0.6)),
  };
}
let kitCache: ReturnType<typeof makeKit> | null = null;
export const kit = () => (kitCache ??= makeKit());
export type Kit = ReturnType<typeof makeKit>;

/* ---------- Shapes ---------- */

/** UVs from the surface's position, in metres, so textures keep their scale on any size */
function boxUV(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    const [u, v] =
      ax >= ay && ax >= az
        ? [pos.getZ(i), pos.getY(i)]
        : ay >= az
          ? [pos.getX(i), pos.getZ(i)]
          : [pos.getX(i), pos.getY(i)];
    uv[i * 2] = u / 100;
    uv[i * 2 + 1] = v / 100;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

const cache = new Map<string, THREE.BufferGeometry>();
const cached = (key: string, make: () => THREE.BufferGeometry) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = boxUV(make())));
  return g;
};
const q = (n: number) => Math.round(n * 10) / 10;

type Parent = THREE.Object3D;
type Mat = THREE.Material;

function add(parent: Parent, geo: THREE.BufferGeometry, m: Mat) {
  const mesh = new THREE.Mesh(geo, m);
  parent.add(mesh);
  return mesh;
}

/** A box by its extents; `r` rounds its edges */
export function box(p: Parent, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: Mat, r = 0) {
  const w = q(Math.max(Math.abs(x1 - x0), 0.1));
  const h = q(Math.max(Math.abs(y1 - y0), 0.1));
  const d = q(Math.max(Math.abs(z1 - z0), 0.1));
  const rr = q(Math.min(r, w / 2 - 0.05, h / 2 - 0.05, d / 2 - 0.05));
  const geo =
    rr > 0.1
      ? cached(`r${w}|${h}|${d}|${rr}`, () => new RoundedBoxGeometry(w, h, d, rr > 3 ? 3 : 2, rr))
      : cached(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
  const mesh = add(p, geo, m);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return mesh;
}

/** An upright cylinder (or cone) standing on y0; `top` is the top radius, `sz` stretches it into an oval */
export function cyl(
  p: Parent,
  x: number,
  z: number,
  y0: number,
  y1: number,
  r: number,
  m: Mat,
  o: { top?: number; sz?: number; seg?: number } = {},
) {
  const h = q(Math.max(y1 - y0, 0.1));
  const top = q(o.top ?? r);
  const seg = o.seg ?? (r > 6 ? 32 : 16);
  const geo = cached(`c${q(r)}|${top}|${h}|${seg}`, () => new THREE.CylinderGeometry(top, q(r), h, seg));
  const mesh = add(p, geo, m);
  mesh.position.set(x, y0 + h / 2, z);
  if (o.sz) mesh.scale.z = o.sz;
  return mesh;
}

/** A round bar between two points */
export function rod(p: Parent, a: [number, number, number], b: [number, number, number], r: number, m: Mat) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const geo = cached(`c${q(r)}|${q(r)}|${q(len)}|10`, () => new THREE.CylinderGeometry(q(r), q(r), q(len), 10));
  const mesh = add(p, geo, m);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return mesh;
}

export function sphere(p: Parent, x: number, y: number, z: number, r: number, m: Mat, s: [number, number, number] = [1, 1, 1]) {
  const geo = cached(`s${q(r)}`, () => new THREE.SphereGeometry(q(r), r > 5 ? 20 : 12, r > 5 ? 14 : 8));
  const mesh = add(p, geo, m);
  mesh.position.set(x, y, z);
  mesh.scale.set(...s);
  return mesh;
}

/** A shape turned around an upright axis: [radius, height] points from the bottom up */
export function lathe(p: Parent, x: number, y0: number, z: number, profile: [number, number][], m: Mat, sz = 1, seg = 32) {
  const key = `l${seg}|${profile.map(([a, b]) => `${q(a)},${q(b)}`).join(";")}`;
  const geo = cached(key, () => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg));
  const mesh = add(p, geo, m);
  mesh.position.set(x, y0, z);
  mesh.scale.z = sz;
  return mesh;
}

/** A ring; it lies flat (in x-z) unless turned */
export function torus(p: Parent, x: number, y: number, z: number, R: number, r: number, m: Mat, arc = Math.PI * 2) {
  const geo = cached(`t${q(R)}|${q(r)}|${q(arc)}`, () => new THREE.TorusGeometry(q(R), q(r), 10, 36, arc));
  const mesh = add(p, geo, m);
  mesh.position.set(x, y, z);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

/** A flat rectangle facing +z with the whole texture on it (a TV picture) */
export function picture(p: Parent, x0: number, x1: number, y0: number, y1: number, z: number, m: Mat) {
  const geo = cached(`p${q(x1 - x0)}|${q(y1 - y0)}`, () => new THREE.PlaneGeometry(q(x1 - x0), q(y1 - y0)));
  // boxUV gave it metres: put the whole picture back on it
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  if (!geo.userData.fitted) {
    for (let i = 0; i < uv.count; i++) uv.setXY(i, i % 2, i < 2 ? 1 : 0);
    geo.userData.fitted = true;
  }
  const mesh = add(p, geo, m);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
  return mesh;
}

/* ---------- Merging ---------- */

/** Everything under `group` as one mesh per material; returns the meshes and what to dispose */
export function mergeByMaterial(group: THREE.Object3D) {
  group.updateMatrixWorld(true);
  const lists = new Map<Mat, THREE.BufferGeometry[]>();
  group.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    // Rounded boxes come without an index and the rest with one: merge them all unindexed
    const source = mesh.geometry;
    const geo = (source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(mesh.matrixWorld);
    const m = mesh.material as Mat;
    if (!lists.has(m)) lists.set(m, []);
    lists.get(m)!.push(geo);
  });
  const meshes: THREE.Mesh[] = [];
  const owned: THREE.BufferGeometry[] = [];
  for (const [m, geos] of lists) {
    const merged = mergeGeometries(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    owned.push(merged);
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = !(m as THREE.MeshStandardMaterial).transparent;
    mesh.receiveShadow = true;
    meshes.push(mesh);
  }
  return { meshes, owned };
}
