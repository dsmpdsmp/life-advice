import { useEffect, useLayoutEffect, useRef, useState } from "react";

/** Typing and erasing pace, ms per letter, and the pauses around them */
const TYPE_MS = 70;
const ERASE_MS = 32;
const HOLD_MS = 2800;
const GAP_MS = 500;

/** Letters fade in for longer than one letter takes to type, so several are always mid-fade */
const EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";
const LETTER_IN = `opacity-100 blur-none duration-700 ${EASE}`;
const LETTER_OUT = `opacity-0 blur-[3px] duration-300 ${EASE}`;

type Phase = "typing" | "holding" | "erasing";
type Caret = { x: number; y: number; h: number; glide: boolean };

/**
 * A heading that types its texts like a typewriter: a text is typed letter by letter, stays a
 * moment with a softly blinking caret, is erased from the end, and the next one is typed.
 *
 * - Letters fade out of a slight blur rather than pop, and the caret glides after them instead
 *   of jumping (it jumps only from line to line).
 * - The whole text is laid out from the start (letters not typed yet are transparent), so lines
 *   never re-wrap while typing. All texts also sit, unseen, in the same grid cell, so the block
 *   is as tall as the longest of them and the page below never jumps.
 * - Screen readers and search engines get the first text only, as a plain heading.
 * - Hovering the heading holds it where it is; a hidden tab doesn't type.
 * - With "reduce motion" switched on in the system, the first text stays put.
 */
export function RotatingTitle({ texts, className = "" }: { texts: string[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(() => [...texts[0]].length);
  const [phase, setPhase] = useState<Phase>("holding");
  const [paused, setPaused] = useState(false);
  const [caret, setCaret] = useState<Caret | null>(null);
  const [width, setWidth] = useState(0);
  const line = useRef<HTMLSpanElement>(null);
  const [still, setStill] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // A new language brings new texts: start again from the first, fully typed
  const first = texts[0];
  useEffect(() => {
    setIndex(0);
    setShown([...first].length);
    setPhase("holding");
  }, [first]);

  const chars = [...(texts[index] ?? "")];

  useEffect(() => {
    if (still || paused || texts.length < 2) return;
    let delay: number;
    let step: () => void;
    if (phase === "typing") {
      delay = shown < chars.length ? TYPE_MS : 0;
      step = () => (shown < chars.length ? setShown(shown + 1) : setPhase("holding"));
    } else if (phase === "holding") {
      delay = HOLD_MS;
      step = () => setPhase("erasing");
    } else if (shown > 0) {
      delay = ERASE_MS;
      step = () => setShown(shown - 1);
    } else {
      delay = GAP_MS;
      step = () => {
        setIndex((index + 1) % texts.length);
        setPhase("typing");
      };
    }
    // In a hidden tab the step waits until the tab is shown again
    const run = () => {
      if (document.hidden) document.addEventListener("visibilitychange", run, { once: true });
      else step();
    };
    const id = setTimeout(run, delay);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", run);
    };
  }, [still, paused, phase, shown, index, chars.length, texts.length]);

  // Lines wrap differently when the heading changes width: place the caret again
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [still]);

  // The caret stands after the last typed letter, or before the first one when none is typed
  useLayoutEffect(() => {
    const box = line.current;
    const letter = box?.querySelector<HTMLElement>(`[data-i="${Math.max(shown - 1, 0)}"]`);
    if (!box || !letter) return setCaret(null);
    const b = box.getBoundingClientRect();
    const r = letter.getBoundingClientRect();
    const next = { x: (shown > 0 ? r.right : r.left) - b.left, y: r.top - b.top, h: r.height };
    setCaret((prev) => ({ ...next, glide: !!prev && Math.abs(prev.y - next.y) < 1 }));
  }, [shown, index, width]);

  if (still) return <h1 className={className}>{texts[0]}</h1>;

  const blink = phase === "holding" || shown === 0;

  return (
    <h1 className={className} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className="sr-only">{texts[0]}</span>
      <span aria-hidden="true" className="grid">
        {texts.map((text, i) => (
          <span key={i} className="invisible col-start-1 row-start-1 self-end">
            {text}
          </span>
        ))}
        <span ref={line} className="relative col-start-1 row-start-1 self-end">
          {chars.map((ch, i) => (
            <span
              key={`${index}-${i}`}
              data-i={i}
              className={`transition-[opacity,filter] ${i < shown ? LETTER_IN : LETTER_OUT}`}
            >
              {ch}
            </span>
          ))}
          {caret && (
            <span
              className={`absolute top-0 left-0 w-[0.07em] rounded-full bg-accent ${
                caret.glide ? "transition-transform duration-150 ease-out" : ""
              } ${blink ? "animate-caret" : ""}`}
              style={{
                transform: `translate(${caret.x + 1}px, ${caret.y + caret.h * 0.14}px)`,
                height: caret.h * 0.8,
              }}
            />
          )}
        </span>
      </span>
    </h1>
  );
}
