import { useEffect, useState } from "react";

/** How long each text stays before the next one comes in */
const HOLD_MS = 3500;

/**
 * A heading that cycles through several texts: the current one rises into place while the
 * previous one fades upwards. All texts share one grid cell, so the block is as tall as the
 * longest of them and the page below never jumps; a shorter text sits on the last line, next
 * to the subtitle.
 *
 * - Screen readers and search engines get the first text only, as a plain heading.
 * - Hovering the heading holds the current text; a hidden tab doesn't cycle.
 * - With "reduce motion" switched on in the system, the first text stays put.
 */
export function RotatingTitle({ texts, className = "" }: { texts: string[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // A new language brings new texts: start again from the first
  const first = texts[0];
  useEffect(() => setIndex(0), [first]);

  useEffect(() => {
    if (still || paused || texts.length < 2) return;
    const id = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % texts.length);
    }, HOLD_MS);
    return () => clearInterval(id);
  }, [still, paused, texts.length]);

  const current = still ? 0 : index;
  const previous = (current - 1 + texts.length) % texts.length;

  return (
    <h1 className={className} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <span className="sr-only">{texts[0]}</span>
      <span aria-hidden="true" className="grid">
        {texts.map((text, i) => (
          <span
            key={i}
            className={`col-start-1 row-start-1 self-end transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              i === current
                ? "translate-y-0 opacity-100"
                : i === previous
                  ? "pointer-events-none -translate-y-3 opacity-0"
                  : "pointer-events-none translate-y-3 opacity-0"
            }`}
          >
            {text}
          </span>
        ))}
      </span>
    </h1>
  );
}
