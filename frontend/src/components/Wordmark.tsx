import type { CSSProperties } from "react";

const NAME = "life advice";

/**
 * The site name in the header, in capitals. On load the letters come into focus one after
 * another and a thin line sweeps under them; on hover the letters lift in a wave and the line
 * draws in. Styles: .wordmark in index.css. Screen readers get the plain name.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`wordmark ${className}`}>
      <span className="sr-only">{NAME}</span>
      <span aria-hidden className="wordmark-letters">
        {[...NAME].map((ch, i) => (
          <span key={i} className="wordmark-letter" style={{ "--i": i } as CSSProperties}>
            {ch === " " ? "\u00a0" : ch}
          </span>
        ))}
      </span>
    </span>
  );
}
