import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildFlat, WALL_T } from "./models3d";
import type { Plan, Rect, Room } from "./types";

/*
 * The 3D view of the flat. "orbit" looks at it from above like a doll's house: the walls between
 * the camera and a room drop down so the furniture stays in sight. "walk" puts you inside at eye
 * height: keys or the on-screen stick to move, drag to look around; walls and furniture stop you.
 */

export type ViewMode = "orbit" | "walk";
export type Viewer = {
  setMode: (mode: ViewMode) => void;
  goToRoom: (id: string) => void;
  /** Moves the view into another element (the full-screen frame and back) */
  attach: (el: HTMLElement) => void;
  focus: () => void;
  /** The on-screen stick: x to the right, y forward, each -1…1 */
  setStick: (x: number, y: number) => void;
  dispose: () => void;
};

const EYE = 160;
/** How close to a wall or a piece of furniture you can stand */
const BODY = 22;
const SPEED = 150;

const MOVE_KEYS: Record<string, [number, number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
const TURN_KEYS: Record<string, number> = { ArrowLeft: 1, ArrowRight: -1, KeyQ: 1, KeyE: -1 };

const hits = (x: number, z: number, r: Rect) => {
  const cx = Math.max(r.x, Math.min(x, r.x + r.w));
  const cz = Math.max(r.y, Math.min(z, r.y + r.h));
  return (x - cx) ** 2 + (z - cz) ** 2 < BODY * BODY;
};

export function createViewer(
  el: HTMLElement,
  plan: Plan,
  options: { dark: boolean; label: (r: Room) => string; mode: ViewMode },
): Viewer {
  // Throws when the browser has no WebGL; the page shows a note then
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  let host = el;
  const canvas = renderer.domElement;
  // Focusable, so the keys move you only while the view has focus
  canvas.tabIndex = 0;
  canvas.style.outline = "none";
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.dark ? 0x1d1f23 : 0xeceef0);
  // A soft studio room for reflections: chrome, glass and glaze need something to mirror
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envMap;
  scene.environmentIntensity = 0.35;
  const flat = buildFlat(plan, options.label);
  scene.add(flat.root);

  const { bounds } = flat;
  const cx = bounds.x + bounds.w / 2;
  const cz = bounds.y + bounds.h / 2;
  const size = Math.max(bounds.w, bounds.h, 300);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9bcae, 1.4), new THREE.AmbientLight(0xffffff, 0.25));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.8);
  sun.position.set(cx - size * 0.35, size * 1.4, cz + size * 0.55);
  sun.target.position.set(cx, 0, cz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const reach = size * 0.85;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: size * 4 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 1;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(55, 1, 5, size * 20);
  camera.rotation.order = "YXZ";
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.maxPolarAngle = Math.PI / 2 - 0.08;
  controls.minDistance = 120;
  controls.maxDistance = size * 4;
  controls.screenSpacePanning = false;

  const overview = (target: { x: number; z: number }, span: number) => {
    controls.target.set(target.x, 60, target.z);
    camera.position.set(target.x - span * 0.12, span * 0.75 + 150, target.z + span * 0.68 + 100);
    controls.update();
  };
  overview({ x: cx, z: cz }, size);

  /* ---------- Walking ---------- */
  const me = { x: cx, z: cz, yaw: 0, pitch: -0.08, placed: false };
  // For end-to-end checks of the walk view: stand anywhere from the dev tools
  if (import.meta.env.DEV) (window as unknown as { __walk: typeof me }).__walk = me;
  const keys = new Set<string>();
  const stick = { x: 0, y: 0 };

  const blocked = (x: number, z: number) => flat.obstacles.some((r) => hits(x, z, r));

  /** A free spot in the room: by its door looking in, or the free point nearest its middle */
  const spotIn = (room: Room) => {
    const mid = { x: room.x + room.w / 2, z: room.y + room.h / 2 };
    const tries: { x: number; z: number }[] = [];
    for (const o of room.openings.filter((o) => o.kind === "door")) {
      const along = o.offset + o.width / 2;
      // Past the open leaf, so it isn't right in front of you
      const into = WALL_T + Math.max(45, o.width);
      tries.push(
        {
          n: { x: room.x + along, z: room.y + into },
          s: { x: room.x + along, z: room.y + room.h - into },
          w: { x: room.x + into, z: room.y + along },
          e: { x: room.x + room.w - into, z: room.y + along },
        }[o.side],
      );
    }
    tries.push(mid);
    for (let d = 20; d < Math.max(room.w, room.h); d += 20)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        tries.push({ x: mid.x + Math.cos(a) * d, z: mid.z + Math.sin(a) * d });
      }
    const inside = (p: { x: number; z: number }) =>
      p.x > room.x + WALL_T &&
      p.x < room.x + room.w - WALL_T &&
      p.z > room.y + WALL_T &&
      p.z < room.y + room.h - WALL_T;
    const at = tries.find((p) => inside(p) && !blocked(p.x, p.z)) ?? mid;
    // Look across the room: towards its middle, or along its longer side from the middle
    const look =
      Math.hypot(mid.x - at.x, mid.z - at.z) > 30
        ? mid
        : room.w > room.h
          ? { x: at.x + 1, z: at.z }
          : { x: at.x, z: at.z - 1 };
    return { ...at, yaw: Math.atan2(-(look.x - at.x), -(look.z - at.z)) };
  };

  const placeIn = (room: Room) => {
    const s = spotIn(room);
    Object.assign(me, { x: s.x, z: s.z, yaw: s.yaw, pitch: -0.08, placed: true });
  };

  const roomAt = (x: number, z: number) =>
    plan.rooms.find((r) => x >= r.x && x <= r.x + r.w && z >= r.y && z <= r.y + r.h);

  let mode: ViewMode = options.mode;
  const applyMode = () => {
    const walking = mode === "walk";
    controls.enabled = !walking;
    flat.ceilings.forEach((c) => (c.visible = walking));
    flat.labels.forEach((l) => (l.visible = !walking));
    camera.fov = walking ? 70 : 55;
    camera.near = walking ? 5 : 10;
    camera.updateProjectionMatrix();
    if (walking && !me.placed) {
      const t = controls.target;
      const start =
        roomAt(t.x, t.z) ?? plan.rooms.find((r) => r.type === "hallway") ?? plan.rooms.find((r) => r.type === "living");
      if (start ?? plan.rooms[0]) placeIn((start ?? plan.rooms[0])!);
    }
    if (!walking && me.placed) {
      // Back to the overview over the room you were in
      const r = roomAt(me.x, me.z);
      overview({ x: me.x, z: me.z }, r ? Math.max(r.w, r.h) * 1.3 : size);
      me.placed = false;
    }
  };

  /* ---------- Input ---------- */
  let drag: { id: number; x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => {
    if (mode !== "walk" || drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const k = e.pointerType === "touch" ? 0.007 : 0.005;
    me.yaw += (e.clientX - drag.x) * k;
    me.pitch = Math.max(-1.2, Math.min(1.2, me.pitch + (e.clientY - drag.y) * k));
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) drag = null;
  };
  const onKey = (e: KeyboardEvent) => {
    if (mode !== "walk") return;
    if (!(e.code in MOVE_KEYS) && !(e.code in TURN_KEYS) && e.code !== "ShiftLeft" && e.code !== "ShiftRight") return;
    e.preventDefault();
    if (e.type === "keydown") keys.add(e.code);
    else keys.delete(e.code);
  };
  const onBlur = () => keys.clear();
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("keydown", onKey);
  canvas.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);

  const resize = () => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  /* ---------- Every frame ---------- */
  let last = performance.now();
  let frame = 0;
  const tick = () => {
    frame = requestAnimationFrame(tick);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const walking = mode === "walk";

    if (walking) {
      let fwd = stick.y;
      let side = stick.x;
      let turn = 0;
      for (const k of keys) {
        if (MOVE_KEYS[k]) {
          side += MOVE_KEYS[k][0];
          fwd += MOVE_KEYS[k][1];
        }
        turn += TURN_KEYS[k] ?? 0;
      }
      // The arrows turn; A and D step sideways
      me.yaw += turn * 1.8 * dt;
      const len = Math.hypot(fwd, side);
      if (len > 0.05) {
        const run = keys.has("ShiftLeft") || keys.has("ShiftRight") ? 2 : 1;
        const step = (SPEED * run * dt * Math.min(len, 1)) / len;
        const sin = Math.sin(me.yaw);
        const cos = Math.cos(me.yaw);
        const dx = (-sin * fwd + cos * side) * step;
        const dz = (-cos * fwd - sin * side) * step;
        // Slide along whatever is in the way; if you start inside something, you can still walk out
        const stuck = blocked(me.x, me.z);
        if (stuck || !blocked(me.x + dx, me.z)) me.x += dx;
        if (stuck || !blocked(me.x, me.z + dz)) me.z += dz;
      }
      camera.position.set(me.x, EYE, me.z);
      camera.rotation.set(me.pitch, me.yaw, 0);
    } else {
      controls.update();
    }

    // The cut-away: walls between the camera and their room go down to a low strip
    const p = camera.position;
    for (const part of flat.parts) {
      let target = part.height;
      if (!walking) {
        // Down when the camera is beyond the wall, or the wall stands between the camera and what it looks at
        const ns = part.side === "n" || part.side === "s";
        const cam = (ns ? p.z : p.x) - part.line;
        const aim = (ns ? controls.target.z : controls.target.x) - part.line;
        const outward = part.side === "n" || part.side === "w" ? -1 : 1;
        const beyond = cam * outward > 0 || cam * aim < 0;
        if (beyond) target = part.base > 0 ? 0 : Math.min(part.height, 18);
      }
      if (Math.abs(part.shown - target) > 0.2) {
        part.shown += (target - part.shown) * Math.min(1, dt * 9);
        if (Math.abs(part.shown - target) <= 0.2) part.shown = target;
        part.mesh.visible = part.shown > 0.5;
        // Parts above the floor shrink towards the ceiling, like a lintel tucking away
        part.mesh.scale.y = Math.max(part.shown, 0.01);
        if (part.base > 0) part.mesh.position.y = part.base + part.height - part.shown;
      }
    }

    renderer.render(scene, camera);
  };
  applyMode();
  tick();

  return {
    setMode(next) {
      if (next === mode) return;
      mode = next;
      keys.clear();
      drag = null;
      applyMode();
    },
    goToRoom(id) {
      const room = plan.rooms.find((r) => r.id === id);
      if (!room) return;
      if (mode === "walk") placeIn(room);
      else overview({ x: room.x + room.w / 2, z: room.y + room.h / 2 }, Math.max(room.w, room.h) * 1.3);
    },
    attach(next) {
      if (next === host) return;
      host = next;
      host.appendChild(canvas);
      observer.disconnect();
      observer.observe(host);
      resize();
    },
    focus() {
      canvas.focus({ preventScroll: true });
    },
    setStick(x, y) {
      stick.x = x;
      stick.y = y;
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
      canvas.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      controls.dispose();
      flat.dispose();
      envMap.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
