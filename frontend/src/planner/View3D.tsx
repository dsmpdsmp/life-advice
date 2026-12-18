import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import type { usePlannerT } from "../i18n-planner";
import type { Plan, Room } from "./types";
import { createViewer, type Viewer, type ViewMode } from "./viewer3d";

type Texts = ReturnType<typeof usePlannerT>;

/**
 * The planner's 3D tab: the flat as traced, with its furniture. Loaded only when opened, so
 * three.js doesn't weigh on the rest of the site.
 */
export default function View3D({
  plan,
  roomLabel,
  texts: p,
}: {
  plan: Plan;
  roomLabel: (r: Room) => string;
  texts: Texts;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const viewer = useRef<Viewer | null>(null);
  // The frame is drawn again for full screen: the view moves into the new one
  const hostRef = useCallback((el: HTMLDivElement | null) => {
    host.current = el;
    if (el) viewer.current?.attach(el);
  }, []);
  const [mode, setMode] = useState<ViewMode>("orbit");
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const labelRef = useRef(roomLabel);
  labelRef.current = roomLabel;

  useEffect(() => {
    if (!host.current || !plan.rooms.length) return;
    let v: Viewer | null = null;
    try {
      v = createViewer(host.current, plan, {
        dark: document.documentElement.dataset.theme === "dark",
        label: (r) => labelRef.current(r),
        mode: modeRef.current,
      });
    } catch {
      setFailed(true);
      return;
    }
    viewer.current = v;
    return () => {
      v?.dispose();
      viewer.current = null;
    };
  }, [plan]);

  useEffect(() => viewer.current?.setMode(mode), [mode]);

  // Full screen is the page's own (an iPhone can't put a page element in full screen)
  useEffect(() => {
    if (!full) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);

  if (!plan.rooms.length) return <p className="rounded-xl bg-subtle px-4 py-6 text-sm text-muted">{p.empty3d}</p>;
  if (failed) return <p className="rounded-xl bg-subtle px-4 py-6 text-sm text-warn">{p.noWebgl}</p>;

  const go = (id: string) => viewer.current?.goToRoom(id);
  const frame = (
    <div
      className={
        full
          ? "fixed inset-0 z-50 bg-bg"
          : "relative h-[62vh] min-h-80 overflow-hidden rounded-2xl border border-line lg:h-[70vh]"
      }
    >
      <div ref={hostRef} aria-label={p.view3dIntro} className="absolute inset-0" data-view3d />
      <div
        className={`pointer-events-none absolute inset-x-3 flex items-start justify-between gap-2 ${
          full ? "top-[calc(env(safe-area-inset-top)+0.75rem)]" : "top-3"
        }`}
      >
        <div role="tablist" className="pointer-events-auto flex gap-1 rounded-full bg-bg/90 p-1 text-sm shadow-sm">
          {(
            [
              ["orbit", p.orbit],
              ["walk", p.walk],
            ] as [ViewMode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                viewer.current?.focus();
              }}
              className={`rounded-full px-3.5 py-1.5 ${mode === m ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFull(!full)}
          aria-label={full ? p.exitFullscreen : p.fullscreen}
          title={full ? p.exitFullscreen : p.fullscreen}
          className="pointer-events-auto flex size-10 items-center justify-center rounded-full bg-bg/90 shadow-sm hover:text-accent"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {full ? (
              <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
            ) : (
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            )}
          </svg>
        </button>
      </div>
      {full && (
        <RoomButtons
          plan={plan}
          label={roomLabel}
          goTo={p.goTo}
          onGo={go}
          className="absolute inset-x-3 top-[calc(env(safe-area-inset-top)+4rem)] flex-nowrap overflow-x-auto pb-1"
        />
      )}
      {mode === "walk" && (
        <Stick
          label={p.stick}
          onMove={(x, y) => viewer.current?.setStick(x, y)}
          className={full ? "bottom-[calc(env(safe-area-inset-bottom)+1.5rem)]" : "bottom-4"}
        />
      )}
    </div>
  );

  return (
    <div>
      {full ? createPortal(frame, document.body) : frame}
      <RoomButtons plan={plan} label={roomLabel} goTo={p.goTo} onGo={go} className="mt-3" />
      <p className="mt-3 text-sm leading-relaxed text-muted">{mode === "walk" ? p.walkHelp : p.orbitHelp}</p>
      <p className="mt-1 text-xs text-muted">{p.note3d}</p>
    </div>
  );
}

function RoomButtons({
  plan,
  label,
  goTo,
  onGo,
  className,
}: {
  plan: Plan;
  label: (r: Room) => string;
  goTo: string;
  onGo: (id: string) => void;
  className: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 text-sm ${className}`}>
      <span className="mr-1 shrink-0 rounded-full bg-bg/90 px-1 text-muted">{goTo}</span>
      {plan.rooms.map((r) => (
        <button
          key={r.id}
          type="button"
          onClick={() => onGo(r.id)}
          className="shrink-0 rounded-full border border-line bg-bg/90 px-3 py-1 whitespace-nowrap hover:border-fg"
        >
          {label(r)}
        </button>
      ))}
    </div>
  );
}

/** The on-screen stick for walking on a phone (works with a mouse too). */
function Stick({
  label,
  onMove,
  className,
}: {
  label: string;
  onMove: (x: number, y: number) => void;
  className: string;
}) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const base = useRef<HTMLDivElement>(null);
  const R = 44;
  const move = (e: PointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let x = e.clientX - (r.left + r.width / 2);
    let y = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > R) {
      x = (x / d) * R;
      y = (y / d) * R;
    }
    setKnob({ x, y });
    onMove(x / R, -y / R);
  };
  const stop = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div
      ref={base}
      role="application"
      aria-label={label}
      className={`absolute left-4 size-28 touch-none rounded-full border border-line bg-bg/60 shadow-sm backdrop-blur-sm select-none ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.buttons && move(e)}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <div
        className="absolute top-1/2 left-1/2 size-12 rounded-full bg-fg/80 shadow"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}
