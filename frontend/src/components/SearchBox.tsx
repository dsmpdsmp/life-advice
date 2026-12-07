import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router";
import { api, type GuideSummary } from "../api";
import { useI18n } from "../i18n";
import { SearchIcon } from "./icons";

const MIN_CHARS = 2;
const DELAY_MS = 150;
const LIMIT = 6;

type Suggestions = { q: string; items: GuideSummary[]; total: number };

/**
 * Search field with live suggestions: while typing, the best-matching guides appear
 * under the field. Arrows move through them, Enter opens the highlighted guide
 * (or the full results page when none is highlighted), Escape closes the list.
 */
export function SearchBox({ initial = "", autoFocus = false }: { initial?: string; autoFocus?: boolean }) {
  const { t, lang, duration } = useI18n();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [data, setData] = useState<Suggestions | null>(null);
  const navigate = useNavigate();
  const listId = useId();
  const boxRef = useRef<HTMLFormElement>(null);

  const q = value.trim();
  const ready = q.length >= MIN_CHARS;

  // Fetch suggestions a moment after typing stops; answers for an older query are ignored.
  useEffect(() => {
    if (!ready || !open) return;
    let stale = false;
    const timer = setTimeout(() => {
      api
        .guides(lang, { q, limit: LIMIT })
        .then((r) => !stale && setData({ q, items: r.items, total: r.total }))
        .catch(() => !stale && setData(null));
    }, DELAY_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q, lang, ready, open]);

  // Close when clicking anywhere outside the search box
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const items = ready && data ? data.items : [];
  const shown = open && ready && data !== null;
  const current = data?.q === q;

  function close() {
    setOpen(false);
    setActive(-1);
  }

  function go(path: string) {
    close();
    navigate(path);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (shown && active >= 0 && items[active]) return go(`/guides/${items[active].id}`);
    if (q) go(`/search?q=${encodeURIComponent(q)}`);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (shown) e.preventDefault();
      return close();
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!shown) return setOpen(true);
    if (!items.length) return;
    const step = e.key === "ArrowDown" ? 1 : -1;
    // -1 means "nothing highlighted": the typed text itself
    setActive((i) => ((i + 1 + step + items.length + 1) % (items.length + 1)) - 1);
  }

  return (
    <form ref={boxRef} role="search" onSubmit={submit} className="relative">
      <label htmlFor="search" className="sr-only">
        {t.searchLabel}
      </label>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
      <input
        id="search"
        type="search"
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => ready && setOpen(true)}
        onKeyDown={onKeyDown}
        autoFocus={autoFocus}
        placeholder={t.searchPlaceholder}
        autoComplete="off"
        maxLength={200}
        className="h-12 w-full rounded-lg border border-line bg-bg pr-4 pl-11 text-base transition-colors duration-200 placeholder:text-muted focus:border-fg focus:outline-none"
      />

      {shown && (
        <div
          className={`absolute inset-x-0 top-full z-20 mt-1.5 origin-top animate-pop overflow-hidden rounded-lg border border-line bg-bg shadow-lg transition-opacity duration-200 ${current ? "" : "opacity-70"}`}
        >
          {items.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">{t.suggestNone}</p>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label={t.searchLabel}>
                {items.map((g, i) => (
                  <li key={g.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                    <Link
                      to={`/guides/${g.id}`}
                      onClick={close}
                      onPointerMove={() => setActive(i)}
                      className={`flex items-baseline gap-4 px-4 py-2.5 transition-colors duration-150 ${i === active ? "bg-subtle" : ""}`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{g.title}</span>
                        <span className="block truncate text-sm text-muted">{g.category.name}</span>
                      </span>
                      <span className="shrink-0 text-sm whitespace-nowrap text-muted tabular-nums">
                        {duration(g.minutes)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              {data && data.total > items.length && (
                <Link
                  to={`/search?q=${encodeURIComponent(q)}`}
                  onClick={close}
                  className="block border-t border-line px-4 py-2.5 text-sm text-muted hover:text-fg"
                >
                  {t.suggestAll(data.total)}
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </form>
  );
}
