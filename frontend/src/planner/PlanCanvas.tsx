import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { footprint, local, openingRect, overlaps, wallLength, type Problem } from "./layout";
import { uid, type FurnitureType, type Item, type Opening, type Plan, type Rect, type Room, type Side } from "./types";

/*
 * The plan as a drawing: the uploaded picture underneath, rooms as rectangles with their doors
 * and windows, furniture on top. Units are centimetres. One finger or the mouse draws, moves and
 * resizes; two fingers or the wheel zoom; dragging empty space pans when not drawing.
 */

export type Selection =
  | { kind: "room"; room: string }
  | { kind: "item"; room: string; id: string }
  | { kind: "opening"; room: string; id: string }
  | null;

export type Mode = "plan" | "furniture" | "scale";
export type Pt = { x: number; y: number };

const SNAP = 5;
const MIN_ROOM = 50;
const snap = (v: number) => Math.round(v / SNAP) * SNAP;

type View = { x: number; y: number; w: number };
type Corner = "nw" | "ne" | "sw" | "se";
type Drag =
  | { t: "pan"; cx: number; cy: number; view: View; moved: boolean }
  | { t: "draw"; start: Pt }
  | { t: "room"; id: string; start: Pt; orig: Room }
  | { t: "corner"; id: string; corner: Corner; orig: Room }
  | { t: "item"; room: string; id: string; start: Pt; orig: Item }
  | { t: "opening"; room: string; id: string }
  | { t: "pinch"; d0: number; view: View; mid: Pt };

/** A point on a wall: `a` cm along the opening, `b` cm into the room. */
function onWall(room: Rect, o: Pick<Opening, "side" | "offset">, a: number, b: number): Pt {
  switch (o.side) {
    case "n":
      return { x: room.x + o.offset + a, y: room.y + b };
    case "s":
      return { x: room.x + o.offset + a, y: room.y + room.h - b };
    case "w":
      return { x: room.x + b, y: room.y + o.offset + a };
    case "e":
      return { x: room.x + room.w - b, y: room.y + o.offset + a };
  }
}

/** Everything drawn: rooms and the picture. */
function bounds(plan: Plan): Rect | null {
  const rects: Rect[] = plan.rooms.map((r) => r);
  if (plan.image)
    rects.push({ x: 0, y: 0, w: plan.image.w * plan.image.cmPerPx, h: plan.image.h * plan.image.cmPerPx });
  if (!rects.length) return null;
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...rects.map((r) => r.x + r.w)) - x,
    h: Math.max(...rects.map((r) => r.y + r.h)) - y,
  };
}

/** Moves a value onto the nearest of `targets` when it's within `thr` cm. */
function snapTo(v: number, targets: number[], thr: number) {
  let best = v;
  let d = thr;
  for (const t of targets) {
    if (Math.abs(t - v) < d) {
      d = Math.abs(t - v);
      best = t;
    }
  }
  return best;
}

export function PlanCanvas({
  plan,
  image,
  mode,
  selection,
  onSelect,
  onBegin,
  onChange,
  scalePoints,
  onScalePoint,
  issues,
  roomLabel,
  itemLabel,
  fitKey,
  texts,
}: {
  plan: Plan;
  image: string | null;
  mode: Mode;
  selection: Selection;
  onSelect: (s: Selection) => void;
  /** Called once before a gesture changes the plan: the undo point */
  onBegin: () => void;
  onChange: (p: Plan) => void;
  scalePoints: Pt[];
  onScalePoint: (p: Pt) => void;
  issues: Map<string, Problem>;
  roomLabel: (r: Room) => string;
  itemLabel: (t: FurnitureType) => string;
  /** Change it to fit the whole plan into view */
  fitKey: number;
  texts: { zoomIn: string; zoomOut: string; fit: string };
}) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: -50, y: -50, w: 1200 });
  const [draft, setDraft] = useState<Rect | null>(null);
  const drag = useRef<Drag | null>(null);
  const pointers = useRef(new Map<number, Pt>());
  const planRef = useRef(plan);
  planRef.current = plan;

  const vh = size.w ? (view.w * size.h) / size.w : view.w * 0.6;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fit = useCallback(() => {
    if (!size.w) return;
    const b = bounds(planRef.current) ?? { x: 0, y: 0, w: 1000, h: 700 };
    const pad = Math.max(b.w, b.h) * 0.06 + 40;
    const aspect = size.h / size.w;
    const w = Math.max(b.w + 2 * pad, (b.h + 2 * pad) / aspect);
    setView({ x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - (w * aspect) / 2, w });
  }, [size.w, size.h]);

  useEffect(fit, [fitKey, fit]);

  const toPlan = (cx: number, cy: number): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return { x: view.x + ((cx - r.left) / r.width) * view.w, y: view.y + ((cy - r.top) / r.height) * vh };
  };

  const zoom = useCallback(
    (factor: number, at?: Pt) => {
      setView((v) => {
        const h = size.w ? (v.w * size.h) / size.w : v.w * 0.6;
        const p = at ?? { x: v.x + v.w / 2, y: v.y + h / 2 };
        const w = Math.min(Math.max(v.w * factor, 80), 30000);
        const k = w / v.w;
        return { x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w };
      });
    },
    [size.w, size.h],
  );

  // The wheel zooms the plan, not the page
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      setView((v) => {
        const h = (v.w * r.height) / r.width;
        const p = { x: v.x + ((e.clientX - r.left) / r.width) * v.w, y: v.y + ((e.clientY - r.top) / r.height) * h };
        const w = Math.min(Math.max(v.w * Math.exp(e.deltaY * 0.0015), 80), 30000);
        const k = w / v.w;
        return { x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const replaceRoom = (id: string, fn: (r: Room) => Room) =>
    onChange({ ...planRef.current, rooms: planRef.current.rooms.map((r) => (r.id === id ? fn(r) : r)) });

  /** Edges of the other rooms, to line rooms up with their neighbours. */
  const edges = (except?: string) => {
    const rooms = planRef.current.rooms.filter((r) => r.id !== except);
    return {
      xs: rooms.flatMap((r) => [r.x, r.x + r.w]),
      ys: rooms.flatMap((r) => [r.y, r.y + r.h]),
    };
  };
  const thr = view.w / 60;

  function down(e: ReactPointerEvent<SVGSVGElement>) {
    svg.current!.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current = {
        t: "pinch",
        d0: Math.hypot(a.x - b.x, a.y - b.y),
        view,
        mid: toPlan((a.x + b.x) / 2, (a.y + b.y) / 2),
      };
      setDraft(null);
      return;
    }
    if (pointers.current.size > 2) return;
    const p = toPlan(e.clientX, e.clientY);
    const el = (e.target as Element).closest<SVGElement>("[data-kind]");
    const kind = el?.dataset.kind;
    const roomId = el?.dataset.room ?? "";
    const id = el?.dataset.id ?? "";
    const room = planRef.current.rooms.find((r) => r.id === roomId);

    if (mode === "scale") {
      onScalePoint(p);
      return;
    }
    if (mode === "plan" && kind === "corner" && room) {
      onBegin();
      drag.current = { t: "corner", id: room.id, corner: el!.dataset.corner as Corner, orig: room };
    } else if (mode === "plan" && kind === "opening" && room) {
      onSelect({ kind: "opening", room: room.id, id });
      onBegin();
      drag.current = { t: "opening", room: room.id, id };
    } else if (mode === "furniture" && kind === "item" && room) {
      const item = room.items.find((i) => i.id === id)!;
      onSelect({ kind: "item", room: room.id, id });
      onBegin();
      drag.current = { t: "item", room: room.id, id, start: p, orig: item };
    } else if (mode === "plan" && kind === "room" && room) {
      onSelect({ kind: "room", room: room.id });
      onBegin();
      drag.current = { t: "room", id: room.id, start: p, orig: room };
    } else if (mode === "furniture" && room) {
      onSelect({ kind: "room", room: room.id });
      drag.current = { t: "pan", cx: e.clientX, cy: e.clientY, view, moved: false };
    } else if (mode === "plan") {
      drag.current = { t: "draw", start: { x: snap(p.x), y: snap(p.y) } };
    } else {
      drag.current = { t: "pan", cx: e.clientX, cy: e.clientY, view, moved: false };
    }
  }

  function move(e: ReactPointerEvent<SVGSVGElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = drag.current;
    if (!d) return;
    const p = toPlan(e.clientX, e.clientY);
    const r = svg.current!.getBoundingClientRect();

    if (d.t === "pinch") {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const w = Math.min(Math.max((d.view.w * d.d0) / dist, 80), 30000);
      const h = (w * r.height) / r.width;
      const mx = ((a.x + b.x) / 2 - r.left) / r.width;
      const my = ((a.y + b.y) / 2 - r.top) / r.height;
      setView({ x: d.mid.x - mx * w, y: d.mid.y - my * h, w });
    } else if (d.t === "pan") {
      const dx = ((e.clientX - d.cx) / r.width) * d.view.w;
      const dy = ((e.clientY - d.cy) / r.height) * ((d.view.w * r.height) / r.width);
      if (Math.abs(e.clientX - d.cx) + Math.abs(e.clientY - d.cy) > 4) d.moved = true;
      setView({ x: d.view.x - dx, y: d.view.y - dy, w: d.view.w });
    } else if (d.t === "draw") {
      const { xs, ys } = edges();
      const x2 = snapTo(snap(p.x), xs, thr);
      const y2 = snapTo(snap(p.y), ys, thr);
      const x1 = snapTo(d.start.x, xs, thr);
      const y1 = snapTo(d.start.y, ys, thr);
      setDraft({ x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) });
    } else if (d.t === "room") {
      const { xs, ys } = edges(d.id);
      let x = snap(d.orig.x + p.x - d.start.x);
      let y = snap(d.orig.y + p.y - d.start.y);
      const sx = snapTo(x, xs, thr);
      x = sx !== x ? sx : snapTo(x + d.orig.w, xs, thr) - d.orig.w;
      const sy = snapTo(y, ys, thr);
      y = sy !== y ? sy : snapTo(y + d.orig.h, ys, thr) - d.orig.h;
      const dx = x - d.orig.x;
      const dy = y - d.orig.y;
      replaceRoom(d.id, (room) => ({
        ...room,
        x,
        y,
        items: d.orig.items.map((i) => ({ ...i, x: i.x + dx, y: i.y + dy })),
      }));
    } else if (d.t === "corner") {
      const { xs, ys } = edges(d.id);
      const o = d.orig;
      let [x1, y1, x2, y2] = [o.x, o.y, o.x + o.w, o.y + o.h];
      const px = snapTo(snap(p.x), xs, thr);
      const py = snapTo(snap(p.y), ys, thr);
      if (d.corner.includes("w")) x1 = Math.min(px, x2 - MIN_ROOM);
      else x2 = Math.max(px, x1 + MIN_ROOM);
      if (d.corner.includes("n")) y1 = Math.min(py, y2 - MIN_ROOM);
      else y2 = Math.max(py, y1 + MIN_ROOM);
      replaceRoom(d.id, (room) => {
        const next = { ...room, x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
        // Doors and windows keep their place on the plan, and stay on their wall
        const openings = o.openings.map((op) => {
          const shift = op.side === "n" || op.side === "s" ? o.x - x1 : o.y - y1;
          const len = wallLength(next, op.side);
          const width = Math.min(op.width, len);
          return { ...op, width, offset: Math.min(Math.max(op.offset + shift, 0), len - width) };
        });
        return { ...next, openings };
      });
    } else if (d.t === "item") {
      const x = snap(d.orig.x + p.x - d.start.x);
      const y = snap(d.orig.y + p.y - d.start.y);
      replaceRoom(d.room, (room) => ({
        ...room,
        items: room.items.map((i) => (i.id === d.id ? { ...i, x, y } : i)),
      }));
    } else if (d.t === "opening") {
      replaceRoom(d.room, (room) => {
        // The nearest wall takes the opening; it slides along it
        const dists: [Side, number][] = [
          ["n", Math.abs(p.y - room.y)],
          ["s", Math.abs(p.y - room.y - room.h)],
          ["w", Math.abs(p.x - room.x)],
          ["e", Math.abs(p.x - room.x - room.w)],
        ];
        const side = dists.sort((a, b) => a[1] - b[1])[0][0];
        return {
          ...room,
          openings: room.openings.map((o) => {
            if (o.id !== d.id) return o;
            const len = wallLength(room, side);
            const width = Math.min(o.width, len);
            const along = side === "n" || side === "s" ? p.x - room.x : p.y - room.y;
            return { ...o, side, width, offset: Math.min(Math.max(snap(along - width / 2), 0), len - width) };
          }),
        };
      });
    }
  }

  function up(e: ReactPointerEvent<SVGSVGElement>) {
    pointers.current.delete(e.pointerId);
    const d = drag.current;
    if (d?.t === "pinch") {
      // Lifting one finger ends the pinch; the other one doesn't start drawing
      drag.current = null;
      return;
    }
    drag.current = null;
    if (d?.t === "draw") {
      if (draft && draft.w >= MIN_ROOM && draft.h >= MIN_ROOM) {
        onBegin();
        const room: Room = { id: uid(), type: "other", name: "", ...draft, openings: [], items: [] };
        onChange({ ...planRef.current, rooms: [...planRef.current.rooms, room] });
        onSelect({ kind: "room", room: room.id });
      } else onSelect(null);
      setDraft(null);
    } else if (d?.t === "pan" && !d.moved && mode === "furniture") {
      const kept = selection && planRef.current.rooms.some((r) => r.id === selection.room);
      if (!kept) onSelect(null);
    }
  }

  const font = view.w / 55;
  const handle = view.w / 80;
  // Corner handles sit just inside the room, so drawing a neighbour from the shared corner still works
  const inset = handle * 0.8;
  const selectedRoom = selection?.room;

  return (
    <div ref={box} className="relative h-full w-full overflow-hidden rounded-2xl border border-line bg-bg">
      <svg
        ref={svg}
        className="absolute inset-0 h-full w-full touch-none select-none"
        viewBox={`${view.x} ${view.y} ${view.w} ${vh}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        role="img"
      >
        <defs>
          <pattern id="plan-grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path
              d="M 50 0 L 0 0 0 50"
              fill="none"
              stroke="var(--color-line)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </pattern>
        </defs>
        <rect x={view.x} y={view.y} width={view.w} height={vh} fill="url(#plan-grid)" />
        {image && plan.image && (
          <image
            href={image}
            x={0}
            y={0}
            width={plan.image.w * plan.image.cmPerPx}
            height={plan.image.h * plan.image.cmPerPx}
            opacity={mode === "furniture" ? 0.35 : 0.6}
            preserveAspectRatio="none"
            pointerEvents="none"
          />
        )}

        {plan.rooms.map((room) => {
          const selected = room.id === selectedRoom;
          return (
            <g key={room.id}>
              <rect
                data-kind="room"
                data-room={room.id}
                x={room.x}
                y={room.y}
                width={room.w}
                height={room.h}
                fill={selected ? "var(--color-accent)" : "var(--color-subtle)"}
                fillOpacity={selected ? 0.12 : image ? 0.45 : 0.8}
                stroke="var(--color-fg)"
                strokeWidth={8}
                className={mode === "plan" ? "cursor-move" : "cursor-pointer"}
              />
              {room.openings.map((o) => (
                <OpeningMark
                  key={o.id}
                  room={room}
                  o={o}
                  selected={selection?.kind === "opening" && selection.id === o.id}
                  movable={mode === "plan"}
                />
              ))}
            </g>
          );
        })}

        {plan.rooms.map((room) =>
          room.items.map((item) => {
            const fp = footprint(item);
            const name = itemLabel(item.type);
            // As big as fits across the piece, but not tiny
            const size = Math.min(font * 0.8, Math.min(fp.w, fp.h) / 2.5, (fp.w * 0.9) / (name.length * EM));
            const showName = size >= font * 0.4;
            const front = local(item, 0, item.D - Math.min(6, item.D / 5), item.W, Math.min(6, item.D / 5));
            const problem = issues.get(item.id);
            const selected = selection?.kind === "item" && selection.id === item.id;
            return (
              <g
                key={item.id}
                data-kind="item"
                data-room={room.id}
                data-id={item.id}
                className={mode === "furniture" ? "cursor-grab" : ""}
                pointerEvents={mode === "furniture" ? "all" : "none"}
              >
                <title>{name}</title>
                <rect
                  x={fp.x}
                  y={fp.y}
                  width={fp.w}
                  height={fp.h}
                  rx={3}
                  fill="var(--color-bg)"
                  stroke={problem ? "var(--color-warn)" : selected ? "var(--color-accent)" : "var(--color-fg)"}
                  strokeWidth={selected || problem ? 3.5 : 2}
                  strokeDasharray={problem ? "8 5" : undefined}
                />
                <rect {...front} width={front.w} height={front.h} fill="var(--color-fg)" opacity={0.35} />
                {showName && (
                  <text
                    x={fp.x + fp.w / 2}
                    y={fp.y + fp.h / 2}
                    fontSize={size}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="var(--color-fg)"
                    pointerEvents="none"
                  >
                    {name}
                  </text>
                )}
              </g>
            );
          }),
        )}

        {plan.rooms.map((room) => {
          const area = ((room.w * room.h) / 10000).toFixed(1).replace(".", ",");
          const bare = !room.items.length || mode === "plan";
          const name = roomLabel(room);
          const w = Math.max(name.length, bare ? area.length + 3 : 0) * font * EM;
          const at = labelSpot(room, w, bare ? font * 2.4 : font * 1.2);
          // Over the furniture only when there is no free floor for it: then faded and without the area
          const free = at !== null;
          const x = at ? at.x : room.x + room.w / 2;
          const y = at ? at.y : room.y + font * 1.1;
          const f = font * (at?.scale ?? 1);
          const withArea = bare && free;
          return (
            <text
              key={room.id}
              x={x}
              y={withArea ? y - f * 0.6 : y}
              fontSize={f}
              textAnchor="middle"
              dominantBaseline="central"
              fill="var(--color-fg)"
              opacity={free && bare ? 1 : 0.55}
              pointerEvents="none"
            >
              {name}
              {withArea && (
                <tspan x={x} dy={f * 1.25} fontSize={f * 0.8} fill="var(--color-muted)">
                  {area} m²
                </tspan>
              )}
            </text>
          );
        })}

        {mode === "plan" &&
          plan.rooms
            .filter((r) => r.id === selectedRoom)
            .map((r) =>
              (
                [
                  ["nw", r.x + inset, r.y + inset],
                  ["ne", r.x + r.w - inset, r.y + inset],
                  ["sw", r.x + inset, r.y + r.h - inset],
                  ["se", r.x + r.w - inset, r.y + r.h - inset],
                ] as [Corner, number, number][]
              ).map(([c, x, y]) => (
                <circle
                  key={c}
                  data-kind="corner"
                  data-room={r.id}
                  data-corner={c}
                  cx={x}
                  cy={y}
                  r={handle}
                  fill="var(--color-accent)"
                  stroke="var(--color-bg)"
                  strokeWidth={handle / 4}
                  className="cursor-nwse-resize"
                />
              )),
            )}

        {draft && (
          <rect
            x={draft.x}
            y={draft.y}
            width={draft.w}
            height={draft.h}
            fill="var(--color-accent)"
            fillOpacity={0.15}
            stroke="var(--color-accent)"
            strokeWidth={4}
            strokeDasharray="12 8"
            pointerEvents="none"
          />
        )}

        {mode === "scale" && (
          <g pointerEvents="none">
            {scalePoints.length === 2 && (
              <line
                x1={scalePoints[0].x}
                y1={scalePoints[0].y}
                x2={scalePoints[1].x}
                y2={scalePoints[1].y}
                stroke="var(--color-warn)"
                strokeWidth={3}
                vectorEffect="non-scaling-stroke"
              />
            )}
            {scalePoints.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={handle * 0.7} fill="var(--color-warn)" />
            ))}
          </g>
        )}
      </svg>

      <div className="absolute top-2 right-2 flex flex-col gap-1">
        {(
          [
            ["+", texts.zoomIn, () => zoom(1 / 1.4)],
            ["−", texts.zoomOut, () => zoom(1.4)],
            ["⤢", texts.fit, fit],
          ] as [string, string, () => void][]
        ).map(([label, title, fn]) => (
          <button
            key={title}
            type="button"
            onClick={fn}
            title={title}
            aria-label={title}
            className="flex size-9 items-center justify-center rounded-full border border-line bg-bg text-lg leading-none shadow-sm hover:border-fg"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A door (a gap in the wall and its swing) or a window (a frame across the wall). */
function OpeningMark({ room, o, selected, movable }: { room: Room; o: Opening; selected: boolean; movable: boolean }) {
  const at = (a: number, b: number) => onWall(room, o, a, b);
  const p1 = at(0, 0);
  const p2 = at(o.width, 0);
  const color = selected ? "var(--color-accent)" : "var(--color-fg)";
  const hit = (
    <line
      data-kind="opening"
      data-room={room.id}
      data-id={o.id}
      x1={p1.x}
      y1={p1.y}
      x2={p2.x}
      y2={p2.y}
      stroke="transparent"
      strokeWidth={30}
      className={movable ? "cursor-ew-resize" : ""}
      pointerEvents={movable ? "stroke" : "none"}
    />
  );
  if (o.kind === "window") {
    const a = at(0, -5);
    const b = at(o.width, 5);
    const m1 = at(0, 0);
    const m2 = at(o.width, 0);
    return (
      <g>
        <rect
          x={Math.min(a.x, b.x)}
          y={Math.min(a.y, b.y)}
          width={Math.abs(b.x - a.x)}
          height={Math.abs(b.y - a.y)}
          fill="var(--color-bg)"
          stroke={color}
          strokeWidth={selected ? 3 : 1.5}
        />
        <line x1={m1.x} y1={m1.y} x2={m2.x} y2={m2.y} stroke={color} strokeWidth={1.5} />
        {hit}
      </g>
    );
  }
  // The leaf turns on the hinge at the opening's start and swings into the room
  const arc = Array.from({ length: 13 }, (_, i) => {
    const t = (i / 12) * (Math.PI / 2);
    const p = at(o.width * Math.cos(t), o.width * Math.sin(t));
    return `${p.x},${p.y}`;
  });
  const leaf = at(0, o.width);
  return (
    <g>
      <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="var(--color-bg)" strokeWidth={10} />
      <polyline points={arc.join(" ")} fill="none" stroke={color} strokeWidth={1.2} strokeDasharray="5 4" />
      <line x1={p1.x} y1={p1.y} x2={leaf.x} y2={leaf.y} stroke={color} strokeWidth={selected ? 4 : 2.5} />
      {hit}
    </g>
  );
}

/** Average width of a letter, in ems: Cyrillic runs wider than Latin */
const EM = 0.62;

/**
 * Where a room's label goes: the middle of the room if it's free, else the free spot nearest
 * to it, clear of the furniture; null when the furniture leaves no room for it.
 */
function labelSpot(room: Room, w: number, h: number): { x: number; y: number; scale: number } | null {
  if (w > room.w - 8 || h > room.h - 8)
    return room.items.length ? null : { x: room.x + room.w / 2, y: room.y + room.h / 2, scale: 1 };
  const pieces = room.items.map(footprint);
  // Keep off the door swings too, if there is room for that
  const swings = room.openings.filter((o) => o.kind === "door").map((o) => openingRect(room, o, o.width));
  for (const scale of [1, 0.8, 0.65]) {
    const at = spotClear(room, w * scale, h * scale, [...pieces, ...swings]);
    if (at) return { ...at, scale };
  }
  const at = spotClear(room, w, h, pieces);
  return at && { ...at, scale: 1 };
}

function spotClear(room: Room, w: number, h: number, avoid: Rect[]): { x: number; y: number } | null {
  const cx = room.x + room.w / 2;
  const cy = room.y + room.h / 2;
  const clear = (x: number, y: number) => {
    const box = { x: x - w / 2 - 4, y: y - h / 2 - 2, w: w + 8, h: h + 4 };
    return !avoid.some((p) => overlaps(box, p));
  };
  if (clear(cx, cy)) return { x: cx, y: cy };
  let best: { x: number; y: number; d: number } | null = null;
  const step = Math.max(5, Math.min(w, h) / 4);
  for (let y = room.y + 4 + h / 2; y <= room.y + room.h - 4 - h / 2; y += step)
    for (let x = room.x + 4 + w / 2; x <= room.x + room.w - 4 - w / 2; x += step) {
      if (!clear(x, y)) continue;
      const d = Math.hypot(x - cx, (y - cy) * 1.5);
      if (!best || d < best.d) best = { x, y, d };
    }
  return best && { x: best.x, y: best.y };
}
