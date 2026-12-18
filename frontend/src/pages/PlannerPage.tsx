import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePlannerT } from "../i18n-planner";
import { PlanCanvas, type Mode, type Pt, type Selection } from "../planner/PlanCanvas";
import {
  footprint,
  newItem,
  openingRect,
  problems,
  rotate,
  suggest,
  wallLength,
  type Problem,
  type Variant,
} from "../planner/layout";
import { FurnitureIcon } from "../planner/FurnitureIcon";
import { buildPreset, PRESET_IDS, presetArea, presetLivingRooms, type PresetId } from "../planner/presets";
import { loadImage, usePlanStore } from "../planner/store";
import {
  emptyPlan,
  FURNITURE,
  HANDY,
  RECIPES,
  ROOM_TYPES,
  uid,
  type FurnitureType,
  type Item,
  type Opening,
  type Plan,
  type Room,
  type RoomType,
  type Side,
} from "../planner/types";

// three.js is big: the 3D tab loads it only when opened
const View3D = lazy(() => import("../planner/View3D"));

/**
 * The furniture planner: trace the flat over a picture of its plan, then let the site suggest
 * where furniture goes in each room and adjust it by hand.
 */
export function PlannerPage() {
  const p = usePlannerT();
  const { plan, setPlan, image, setImage, saved } = usePlanStore();
  const [mode, setMode] = useState<Mode>("plan");
  const [show3d, setShow3d] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [selection, setSelection] = useState<Selection>(null);
  const [history, setHistory] = useState<Plan[]>([]);
  const [fitKey, setFitKey] = useState(0);
  const [scalePts, setScalePts] = useState<Pt[]>([]);
  const [imageError, setImageError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Fit once the saved plan has loaded (it may come from the account a moment later)
  const roomsCount = plan.rooms.length;
  const fitted = useRef(false);
  useEffect(() => {
    if (!fitted.current && (roomsCount || plan.image)) {
      fitted.current = true;
      setFitKey((k) => k + 1);
    }
  }, [roomsCount, plan.image]);

  /** An undo point before a change; gestures call it once at their start. */
  const begin = () => {
    setHistory((h) => [...h.slice(-49), plan]);
  };
  const change = (next: Plan) => setPlan(next);
  const commit = (next: Plan) => {
    begin();
    setPlan(next);
  };
  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setPlan(last);
  };

  const empty = !plan.rooms.length && !image;
  const openPreset = (id: PresetId) => {
    if (!empty && !window.confirm(image ? `${p.presetConfirm} ${p.presetImageNote}` : p.presetConfirm)) return;
    commit(buildPreset(id));
    setImage(null);
    setSelection(null);
    setShowPresets(false);
    setMode("furniture");
    setScalePts([]);
    setShow3d(true);
    setFitKey((k) => k + 1);
  };

  const room = plan.rooms.find((r) => r.id === selection?.room) ?? null;
  const updateRoom = (id: string, fn: (r: Room) => Room) =>
    commit({ ...plan, rooms: plan.rooms.map((r) => (r.id === id ? fn(r) : r)) });

  const issues = useMemo(() => {
    const all = new Map<string, Problem>();
    for (const r of plan.rooms) for (const [k, v] of problems(r)) all.set(k, v);
    return all;
  }, [plan.rooms]);

  async function upload(file: File | undefined) {
    if (!file) return;
    setImageError(false);
    try {
      const img = await loadImage(file);
      // Until the scale is set, take the picture as 12 m wide: about a flat
      commit({ ...plan, image: { w: img.w, h: img.h, cmPerPx: plan.image?.cmPerPx ?? 1200 / img.w } });
      setImage(img.url);
      setFitKey((k) => k + 1);
      setMode("scale");
      setScalePts([]);
    } catch {
      setImageError(true);
    }
  }

  /** Two points and a real length: everything drawn grows or shrinks to true size. */
  function applyScale(realCm: number) {
    const [a, b] = scalePts;
    const drawn = Math.hypot(a.x - b.x, a.y - b.y);
    if (!drawn || !realCm) return;
    const k = realCm / drawn;
    const r5 = (v: number) => Math.round(v / 5) * 5;
    commit({
      ...plan,
      image: plan.image ? { ...plan.image, cmPerPx: plan.image.cmPerPx * k } : null,
      rooms: plan.rooms.map((r) => ({
        ...r,
        x: r5(r.x * k),
        y: r5(r.y * k),
        w: r5(r.w * k),
        h: r5(r.h * k),
        openings: r.openings.map((o) => ({ ...o, offset: r5(o.offset * k) })),
        items: r.items.map((i) => ({ ...i, x: r5(i.x * k), y: r5(i.y * k) })),
      })),
    });
    setScalePts([]);
    setMode("plan");
    setFitKey((n) => n + 1);
  }

  function deleteSelection() {
    if (!selection) return;
    if (selection.kind === "room") {
      commit({ ...plan, rooms: plan.rooms.filter((r) => r.id !== selection.room) });
      setSelection(null);
    } else if (selection.kind === "item") {
      updateRoom(selection.room, (r) => ({ ...r, items: r.items.filter((i) => i.id !== selection.id) }));
      setSelection({ kind: "room", room: selection.room });
    } else {
      updateRoom(selection.room, (r) => ({ ...r, openings: r.openings.filter((o) => o.id !== selection.id) }));
      setSelection({ kind: "room", room: selection.room });
    }
  }

  // Delete and Backspace remove what's selected; Ctrl/Cmd+Z undoes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, select, textarea");
      if (typing) return;
      if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        e.preventDefault();
        deleteSelection();
      } else if (e.key === "z" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        undo();
      } else if (e.key === "Escape") {
        setSelection(null);
        setScalePts([]);
        if (mode === "scale") setMode("plan");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const roomLabel = (r: Room) => r.name || p.rooms[r.type];

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">{p.title}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{p.intro}</p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex gap-1 rounded-full bg-subtle p-1 text-sm">
          {(
            [
              ["plan", p.stepPlan],
              ["furniture", p.stepFurniture],
            ] as [Mode, string][]
          ).map(([m, label]) => {
            const on = !show3d && (mode === m || (m === "plan" && mode === "scale"));
            return (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setShow3d(false);
                  setMode(m);
                  setScalePts([]);
                  if (selection && selection.kind !== "room") setSelection({ kind: "room", room: selection.room });
                }}
                className={`rounded-full px-4 py-1.5 ${on ? "bg-bg text-fg shadow-sm" : "text-muted hover:text-fg"}`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={show3d}
            onClick={() => {
              setShow3d(true);
              setScalePts([]);
              if (mode === "scale") setMode("plan");
            }}
            className={`rounded-full px-4 py-1.5 ${show3d ? "bg-bg text-fg shadow-sm" : "text-muted hover:text-fg"}`}
          >
            {p.step3d}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <ToolButton onClick={() => setShowPresets(!showPresets)} active={showPresets} disabled={empty}>
            {p.presets}
          </ToolButton>
          <ToolButton onClick={undo} disabled={!history.length}>
            {p.undo}
          </ToolButton>
          <ToolButton
            onClick={() => {
              if (!window.confirm(p.clearConfirm)) return;
              commit(emptyPlan());
              setImage(null);
              setSelection(null);
              setFitKey((k) => k + 1);
            }}
            disabled={empty}
          >
            {p.clearPlan}
          </ToolButton>
        </div>
      </div>

      {(showPresets || empty) && (
        <Presets onPick={openPreset} onClose={empty ? undefined : () => setShowPresets(false)} />
      )}

      {show3d ? (
        <div className="mt-4">
          <p className="mb-3 text-sm leading-relaxed text-muted">{p.view3dIntro}</p>
          <Suspense fallback={<p className="py-10 text-sm text-muted">{p.loading3d}</p>}>
            <View3D plan={plan} roomLabel={roomLabel} texts={p} />
          </Suspense>
        </div>
      ) : (
        <>
          {mode !== "furniture" && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  void upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-full bg-fg px-4 py-2 text-bg hover:opacity-90"
              >
                {image ? p.replaceImage : p.upload}
              </button>
              <ToolButton
                onClick={() => {
                  setMode(mode === "scale" ? "plan" : "scale");
                  setScalePts([]);
                }}
                active={mode === "scale"}
              >
                {p.scale}
              </ToolButton>
              {image && (
                <ToolButton
                  onClick={() => {
                    commit({ ...plan, image: null });
                    setImage(null);
                  }}
                >
                  {p.removeImage}
                </ToolButton>
              )}
            </div>
          )}
          {imageError && <p className="mt-2 text-sm text-warn">{p.imageError}</p>}

          <p className="mt-4 text-sm leading-relaxed text-muted">
            {mode === "scale"
              ? p.scaleHelp
              : mode === "plan"
                ? plan.rooms.length || image
                  ? p.drawHelp
                  : p.emptyHelp
                : p.pickRoom}
          </p>

          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="h-[58vh] min-h-80 lg:h-[70vh]">
              <PlanCanvas
                plan={plan}
                image={image}
                mode={mode}
                selection={selection}
                onSelect={setSelection}
                onBegin={begin}
                onChange={change}
                scalePoints={scalePts}
                onScalePoint={(pt) => setScalePts((cur) => (cur.length >= 2 ? [pt] : [...cur, pt]))}
                issues={issues}
                roomLabel={roomLabel}
                itemLabel={(t) => p.furniture[t]}
                fitKey={fitKey}
                texts={p}
              />
            </div>

            <aside className="min-w-0 space-y-6">
              {mode === "scale" && (
                <ScalePanel ready={scalePts.length === 2} onApply={applyScale} onCancel={() => setMode("plan")} />
              )}
              {mode === "plan" && room && (
                <RoomPanel
                  key={room.id}
                  room={room}
                  selected={selection?.kind === "opening" ? selection.id : null}
                  onSelectOpening={(id) => setSelection({ kind: "opening", room: room.id, id })}
                  onChange={(fn) => updateRoom(room.id, fn)}
                  onDelete={() => {
                    commit({ ...plan, rooms: plan.rooms.filter((r) => r.id !== room.id) });
                    setSelection(null);
                  }}
                />
              )}
              {mode === "furniture" && room && (
                <FurniturePanel
                  room={room}
                  item={selection?.kind === "item" ? (room.items.find((i) => i.id === selection.id) ?? null) : null}
                  issues={issues}
                  onChange={(fn) => updateRoom(room.id, fn)}
                  onSelectItem={(id) =>
                    setSelection(id ? { kind: "item", room: room.id, id } : { kind: "room", room: room.id })
                  }
                  onDelete={deleteSelection}
                />
              )}
              {mode !== "scale" && !room && plan.rooms.length > 0 && <p className="text-sm text-muted">{p.pickRoom}</p>}
              <p className="text-xs leading-relaxed text-muted">{saved === "account" ? p.saved : p.savedLocal}</p>
            </aside>
          </div>
        </>
      )}

      <p className="mt-10 rounded-xl bg-subtle px-4 py-3.5 text-sm leading-relaxed text-muted">{p.disclaimer}</p>
    </div>
  );
}

function ToolButton({
  children,
  onClick,
  disabled,
  active,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`underline-offset-4 hover:text-fg hover:underline disabled:text-muted disabled:no-underline disabled:opacity-50 ${
        active ? "text-accent underline" : "text-fg"
      }`}
    >
      {children}
    </button>
  );
}

const inputClass =
  "h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm tabular-nums focus:border-fg focus:outline-none";

function Num({
  label,
  value,
  onCommit,
  min = 0,
}: {
  label: string;
  value: number;
  onCommit: (n: number) => void;
  min?: number;
}) {
  const id = useId();
  const [text, setText] = useState(String(Math.round(value)));
  useEffect(() => setText(String(Math.round(value))), [value]);
  const done = () => {
    const n = Math.round(Number(text.replace(",", ".")));
    if (Number.isFinite(n) && n >= min && n !== Math.round(value)) onCommit(n);
    else setText(String(Math.round(value)));
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs text-muted">
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        value={text}
        inputMode="numeric"
        onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, "").slice(0, 6))}
        onBlur={done}
        onKeyDown={(e) => e.key === "Enter" && done()}
      />
    </div>
  );
}

function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-xs text-muted">
        {label}
      </label>
      <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line p-4">
      <h2 className="mb-3 font-medium">{title}</h2>
      {children}
    </section>
  );
}

function ScalePanel({
  ready,
  onApply,
  onCancel,
}: {
  ready: boolean;
  onApply: (cm: number) => void;
  onCancel: () => void;
}) {
  const p = usePlannerT();
  const [cm, setCm] = useState("");
  const id = useId();
  return (
    <Panel title={p.scale}>
      <p className="text-sm leading-relaxed text-muted">{p.scaleHelp}</p>
      <label htmlFor={id} className="mt-3 mb-1 block text-xs text-muted">
        {p.scaleLength}
      </label>
      <input
        id={id}
        className={inputClass}
        value={cm}
        inputMode="numeric"
        placeholder="420"
        onChange={(e) => setCm(e.target.value.replace(/\D/g, "").slice(0, 5))}
      />
      <div className="mt-3 flex items-center gap-4 text-sm">
        <button
          type="button"
          disabled={!ready || !Number(cm)}
          onClick={() => onApply(Number(cm))}
          className="rounded-full bg-fg px-4 py-2 text-bg hover:opacity-90 disabled:opacity-40"
        >
          {p.scaleApply}
        </button>
        <ToolButton onClick={onCancel}>{p.scaleCancel}</ToolButton>
      </div>
    </Panel>
  );
}

function RoomPanel({
  room,
  selected,
  onSelectOpening,
  onChange,
  onDelete,
}: {
  room: Room;
  selected: string | null;
  onSelectOpening: (id: string) => void;
  onChange: (fn: (r: Room) => Room) => void;
  onDelete: () => void;
}) {
  const p = usePlannerT();
  const nameId = useId();
  const [name, setName] = useState(room.name);
  const sides: [Side, string][] = (["n", "e", "s", "w"] as Side[]).map((s) => [s, p.sides[s]]);

  /** A new door or window in the middle of the longest wall that has room for it. */
  const addOpening = (kind: Opening["kind"]) =>
    onChange((r) => {
      const width = kind === "door" ? 80 : 140;
      const order: Side[] = kind === "door" ? ["s", "w", "e", "n"] : ["n", "e", "w", "s"];
      const side = order.find((s) => wallLength(r, s) >= width) ?? "s";
      const len = wallLength(r, side);
      const w = Math.min(width, len);
      return {
        ...r,
        openings: [...r.openings, { id: uid(), kind, side, width: w, offset: Math.round((len - w) / 10) * 5 }],
      };
    });

  const resize = (w: number, h: number) =>
    onChange((r) => ({
      ...r,
      w,
      h,
      openings: r.openings.map((o) => {
        const len = wallLength({ ...r, w, h }, o.side);
        const width = Math.min(o.width, len);
        return { ...o, width, offset: Math.min(o.offset, len - width) };
      }),
    }));

  return (
    <Panel title={`${p.room}: ${room.name || p.rooms[room.type]}`}>
      <div className="grid grid-cols-2 gap-3">
        <Select
          label={p.roomType}
          value={room.type}
          options={ROOM_TYPES.map((t) => [t, p.rooms[t]] as [RoomType, string])}
          onChange={(type) => onChange((r) => ({ ...r, type }))}
        />
        <div className="min-w-0">
          <label htmlFor={nameId} className="mb-1 block text-xs text-muted">
            {p.roomName}
          </label>
          <input
            id={nameId}
            className={inputClass}
            value={name}
            maxLength={60}
            placeholder={p.rooms[room.type]}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name !== room.name && onChange((r) => ({ ...r, name: name.trim() }))}
          />
        </div>
        <Num label={p.widthCm} value={room.w} min={50} onCommit={(w) => resize(w, room.h)} />
        <Num label={p.lengthCm} value={room.h} min={50} onCommit={(h) => resize(room.w, h)} />
      </div>
      <p className="mt-2 text-xs text-muted">{p.area(((room.w * room.h) / 10000).toFixed(1).replace(".", ","))}</p>

      <h3 className="mt-5 mb-2 text-sm text-muted">{p.openings}</h3>
      <ul className="space-y-3">
        {room.openings.map((o) => {
          const len = wallLength(room, o.side);
          const set = (patch: Partial<Opening>) =>
            onChange((r) => ({
              ...r,
              openings: r.openings.map((x) => {
                if (x.id !== o.id) return x;
                const next = { ...x, ...patch };
                const l = wallLength(r, next.side);
                const width = Math.min(next.width, l);
                return { ...next, width, offset: Math.min(next.offset, l - width) };
              }),
            }));
          return (
            <li
              key={o.id}
              onPointerDown={() => onSelectOpening(o.id)}
              className={`rounded-xl border p-3 ${selected === o.id ? "border-accent" : "border-line"}`}
            >
              <div className="mb-2 flex items-center justify-between text-sm">
                <span>{o.kind === "door" ? p.door : p.window}</span>
                <ToolButton
                  onClick={() => onChange((r) => ({ ...r, openings: r.openings.filter((x) => x.id !== o.id) }))}
                >
                  {p.remove}
                </ToolButton>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Select label={p.wall} value={o.side} options={sides} onChange={(side) => set({ side })} />
                <Num
                  label={p.offsetCm}
                  value={o.offset}
                  onCommit={(offset) => set({ offset: Math.min(offset, len) })}
                />
                <Num label={p.openingWidthCm} value={o.width} min={10} onCommit={(width) => set({ width })} />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex gap-4 text-sm">
        <ToolButton onClick={() => addOpening("door")}>{p.addDoor}</ToolButton>
        <ToolButton onClick={() => addOpening("window")}>{p.addWindow}</ToolButton>
      </div>

      <div className="mt-5 border-t border-line pt-3 text-sm">
        <ToolButton onClick={onDelete}>{p.deleteRoom}</ToolButton>
      </div>
    </Panel>
  );
}

function FurniturePanel({
  room,
  item,
  issues,
  onChange,
  onSelectItem,
  onDelete,
}: {
  room: Room;
  item: Item | null;
  issues: Map<string, Problem>;
  onChange: (fn: (r: Room) => Room) => void;
  onSelectItem: (id: string | null) => void;
  onDelete: () => void;
}) {
  const p = usePlannerT();
  const [variants, setVariants] = useState<Variant[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  // New suggestions whenever the room itself changes
  const shape = JSON.stringify([room.type, room.x, room.y, room.w, room.h, room.openings]);
  useEffect(() => {
    setVariants(null);
    setShowAll(false);
  }, [shape, room.type]);

  const roomIssues = room.items.filter((i) => issues.has(i.id));
  // What this kind of room usually has first; the rest of the catalogue behind "more"
  const handy = HANDY[room.type];
  const rest = FURNITURE.filter((t) => !handy.includes(t));
  const add = (type: FurnitureType) => {
    const it = newItem(room, type);
    onChange((r) => ({ ...r, items: [...r.items, it] }));
    onSelectItem(it.id);
  };

  return (
    <>
      <Panel title={room.name || p.rooms[room.type]}>
        {RECIPES[room.type].length ? (
          <>
            <button
              type="button"
              onClick={() => setVariants(suggest(room))}
              className="w-full rounded-full bg-fg px-4 py-2.5 text-sm text-bg hover:opacity-90"
            >
              {p.suggest}
            </button>
            <p className="mt-2 text-xs leading-relaxed text-muted">{p.suggestNote}</p>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-muted">{p.noRecipe}</p>
        )}

        {variants && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {variants.map((v, n) =>
              v.items.length ? (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    onChange((r) => ({ ...r, items: v.items.map((i) => ({ ...i, id: uid() })) }));
                    onSelectItem(null);
                  }}
                  className="group rounded-xl border border-line p-1.5 text-left hover:border-fg"
                  title={p.apply}
                >
                  <Preview room={room} items={v.items} />
                  <span className="mt-1 block text-xs">{p.variant(n + 1)}</span>
                  {v.missing.length > 0 && (
                    <span className="block text-[11px] leading-snug text-warn">
                      {p.missing(v.missing.map((t) => p.furniture[t].toLowerCase()).join(", "))}
                    </span>
                  )}
                </button>
              ) : null,
            )}
          </div>
        )}
        {variants && !variants.some((v) => v.items.length) && (
          <p className="mt-3 text-sm text-warn">{p.noRoomForMain}</p>
        )}

        <div className="mt-5">
          <p className="mb-2 text-xs text-muted">{p.addFurniture}</p>
          <FurniturePicker types={handy} onPick={add} />
          {rest.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowAll(!showAll)}
                aria-expanded={showAll}
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs text-muted hover:text-fg"
              >
                {showAll ? p.lessFurniture : p.moreFurniture(rest.length)}
                <svg
                  viewBox="0 0 24 24"
                  className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              {showAll && <FurniturePicker types={rest} onPick={add} />}
            </>
          )}
        </div>

        {roomIssues.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm text-warn">
            {roomIssues.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onSelectItem(i.id)} className="text-left hover:underline">
                  {p.furniture[i.type]}: {p.problems[issues.get(i.id)!]}
                </button>
              </li>
            ))}
          </ul>
        )}

        {room.items.length > 0 && (
          <div className="mt-4 text-sm">
            <ToolButton
              onClick={() => {
                onChange((r) => ({ ...r, items: [] }));
                onSelectItem(null);
              }}
            >
              {p.clearRoom}
            </ToolButton>
          </div>
        )}
      </Panel>

      {item && (
        <Panel title={p.furniture[item.type]}>
          <div className="grid grid-cols-2 gap-3">
            <Num
              label={p.itemW}
              value={item.W}
              min={5}
              onCommit={(W) =>
                onChange((r) => ({ ...r, items: r.items.map((i) => (i.id === item.id ? { ...i, W } : i)) }))
              }
            />
            <Num
              label={p.itemD}
              value={item.D}
              min={5}
              onCommit={(D) =>
                onChange((r) => ({ ...r, items: r.items.map((i) => (i.id === item.id ? { ...i, D } : i)) }))
              }
            />
          </div>
          <div className="mt-4 flex gap-4 text-sm">
            <ToolButton
              onClick={() => onChange((r) => ({ ...r, items: r.items.map((i) => (i.id === item.id ? rotate(i) : i)) }))}
            >
              {p.rotate}
            </ToolButton>
            <ToolButton onClick={onDelete}>{p.remove}</ToolButton>
          </div>
        </Panel>
      )}

      <Panel title={p.howTo}>
        <ul className="space-y-2 text-sm leading-relaxed">
          {p.tips[room.type].map((tip) => (
            <li key={tip} className="flex gap-2">
              <span className="text-muted" aria-hidden>
                —
              </span>
              {tip}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

/** Ready-made flats to open with one tap, each with a small drawing of its plan. */
function Presets({ onPick, onClose }: { onPick: (id: PresetId) => void; onClose?: () => void }) {
  const p = usePlannerT();
  const plans = useMemo(() => PRESET_IDS.map((id) => [id, buildPreset(id)] as const), []);
  return (
    <section className="mt-4 rounded-2xl border border-line p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">{p.presets}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{p.presetsHint}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 text-sm text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            {p.presetsClose}
          </button>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {plans.map(([id, plan]) => (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            className="group rounded-xl border border-line p-3 text-left transition hover:border-fg focus-visible:border-fg"
          >
            <FlatPreview plan={plan} />
            <span className="mt-2 block text-sm font-medium group-hover:underline">{p.presetNames[id]}</span>
            <span className="block text-xs text-muted">{p.presetMeta(presetLivingRooms(id), presetArea(id))}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/** A whole flat in miniature: rooms with their furniture. */
function FlatPreview({ plan }: { plan: Plan }) {
  const x0 = Math.min(...plan.rooms.map((r) => r.x));
  const y0 = Math.min(...plan.rooms.map((r) => r.y));
  const x1 = Math.max(...plan.rooms.map((r) => r.x + r.w));
  const y1 = Math.max(...plan.rooms.map((r) => r.y + r.h));
  const pad = 20;
  return (
    <svg
      viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`}
      className="aspect-[4/3] w-full"
      aria-hidden
    >
      {plan.rooms.map((room) => (
        <g key={room.id}>
          <rect
            x={room.x}
            y={room.y}
            width={room.w}
            height={room.h}
            fill="var(--color-subtle)"
            stroke="var(--color-fg)"
            strokeWidth={8}
          />
          {room.openings.map((o) => {
            // Straddles the wall line, so it cuts through the stroke
            const r = openingRect(room, o, 9);
            const shift = { n: [0, -9], s: [0, 9], w: [-9, 0], e: [9, 0] }[o.side];
            return (
              <rect
                key={o.id}
                x={r.x + shift[0] / 2}
                y={r.y + shift[1] / 2}
                width={r.w}
                height={r.h}
                fill={o.kind === "door" ? "var(--color-bg)" : "var(--color-accent)"}
              />
            );
          })}
          {room.items.map((i) => {
            const fp = footprint(i);
            return (
              <rect
                key={i.id}
                x={fp.x}
                y={fp.y}
                width={fp.w}
                height={fp.h}
                fill="var(--color-bg)"
                stroke="var(--color-muted)"
                strokeWidth={3}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** Furniture to add, as tiles with an icon: one tap puts the piece in the middle of the room. */
function FurniturePicker({ types, onPick }: { types: readonly FurnitureType[]; onPick: (t: FurnitureType) => void }) {
  const p = usePlannerT();
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-3">
      {types.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onPick(t)}
          title={`${p.add}: ${p.furniture[t].toLowerCase()}`}
          className="flex min-h-[4.75rem] flex-col items-center justify-start gap-1.5 rounded-xl border border-line px-1 pt-2.5 pb-2 text-center text-[11px] leading-tight text-fg transition-colors hover:border-fg hover:bg-subtle focus-visible:border-fg active:scale-[0.97]"
        >
          <FurnitureIcon type={t} className="h-7 w-7 shrink-0 text-muted" />
          <span className="line-clamp-2 break-words hyphens-auto">{p.furniture[t]}</span>
        </button>
      ))}
    </div>
  );
}

/** A small drawing of one suggested layout. */
function Preview({ room, items }: { room: Room; items: Item[] }) {
  const pad = Math.max(room.w, room.h) * 0.04;
  return (
    <svg
      viewBox={`${room.x - pad} ${room.y - pad} ${room.w + pad * 2} ${room.h + pad * 2}`}
      className="aspect-square w-full"
      aria-hidden
    >
      <rect
        x={room.x}
        y={room.y}
        width={room.w}
        height={room.h}
        fill="var(--color-subtle)"
        stroke="var(--color-fg)"
        strokeWidth={Math.max(room.w, room.h) / 60}
      />
      {room.openings.map((o) => {
        if (o.kind !== "door") return null;
        const r = openingRect(room, o, o.width);
        return <rect key={o.id} x={r.x} y={r.y} width={r.w} height={r.h} fill="var(--color-accent)" opacity={0.35} />;
      })}
      {items.map((i) => {
        const fp = footprint(i);
        return (
          <rect
            key={i.id}
            x={fp.x}
            y={fp.y}
            width={fp.w}
            height={fp.h}
            fill="var(--color-bg)"
            stroke="var(--color-fg)"
            strokeWidth={Math.max(room.w, room.h) / 120}
          />
        );
      })}
    </svg>
  );
}
