import { useEffect, useState } from "react";

/** Typing and erasing pace, ms per letter, and the pauses around them */
const TYPE_MS = 45;
const ERASE_MS = 22;
const HOLD_MS = 2600;
const GAP_MS = 400;

type Phase = "typing" | "holding" | "erasing";

/** A thin caret drawn by a letter's ::after (after it) or ::before (before it, for an empty line) */
const CARET = {
  after:
    "after:absolute after:-right-[0.09em] after:top-[0.14em] after:bottom-[0.04em] after:w-[0.07em] after:rounded-full after:bg-accent",
  before:
    "before:absolute before:-left-[0.05em] before:top-[0.14em] before:bottom-[0.04em] before:w-[0.07em] before:rounded-full before:bg-accent",
};
const BLINK = { after: "after:animate-caret", before: "before:animate-caret" };

/**
 * A heading that types its texts like a typewriter: a text is typed letter by letter, stays a
 * moment with a softly blinking caret, is erased from the end, and the next one is typed.
 *
 * Letters fade in and out rather than pop, and the whole text is laid out from the start (letters
 * not typed yet are transparent), so lines never re-wrap while typing; the caret is drawn by a
 * letter's pseudo-element and takes no room. All texts also sit, unseen, in the same grid cell,
 * so the block is as tall as the longest of them and the page below never jumps.
 *
 * - Screen readers and search engines get the first text only, as a plain heading.
 * - Hovering the heading holds it where it is; a hidden tab doesn't type.
 * - With "reduce motion" switched on in the system, the first text stays put.
 */
export function RotatingTitle({ texts, className = "" }: { texts: string[]; className?: string }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(() => [...texts[0]].length);
  const [phase, setPhase] = useState<Phase>("holding");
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

  if (still) return <h1 className={className}>{texts[0]}</h1>;

  // The caret follows the last typed letter, or stands before the first one when none is typed
  const side = shown > 0 ? "after" : "before";
  const caretOn = shown > 0 ? shown - 1 : 0;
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
        <span className="col-start-1 row-start-1 self-end">
          {chars.map((ch, i) => (
            <span
              key={`${index}-${i}`}
              className={`relative transition-[opacity,filter] ease-out ${
                i < shown ? "opacity-100 blur-none duration-300" : "opacity-0 blur-[2px] duration-200"
              } ${i === caretOn ? `${CARET[side]} ${blink ? BLINK[side] : ""}` : ""}`}
            >
              {ch}
            </span>
          ))}
        </span>
      </span>
    </h1>
  );
}
