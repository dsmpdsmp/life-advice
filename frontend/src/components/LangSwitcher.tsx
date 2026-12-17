import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { LANGS, LANG_LABELS, useI18n } from "../i18n";
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "./icons";

/**
 * Language menu: a compact "RU ▾" button that opens the list of languages.
 * Arrows move through them, Enter picks one, Escape or a click outside closes.
 */
export function LangSwitcher() {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    // Focus the current language when the menu opens
    itemRefs.current[LANGS.indexOf(lang)]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, lang]);

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function onMenuKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = itemRefs.current.findIndex((el) => el === document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (i + (e.key === "ArrowDown" ? 1 : -1) + LANGS.length) % LANGS.length;
      itemRefs.current[next]?.focus();
    } else if (e.key === "Tab") {
      close(false);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t.langLabel}: ${LANG_LABELS[lang].name}`}
        title={t.langLabel}
        className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-sm max-sm:px-2 transition-colors duration-300 hover:bg-subtle hover:text-fg ${
          open ? "bg-subtle text-fg" : "text-muted"
        }`}
      >
        <GlobeIcon className="size-4 max-sm:hidden" />
        <span className="font-medium">{LANG_LABELS[lang].short}</span>
        <ChevronDownIcon className={`size-3.5 transition-transform max-sm:hidden duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t.langLabel}
          onKeyDown={onMenuKey}
          className="absolute top-full right-0 z-40 mt-2 w-44 origin-top-right animate-pop rounded-xl border border-line bg-bg p-1 shadow-lg"
        >
          {LANGS.map((l, i) => (
            <button
              key={l}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={lang === l}
              lang={l}
              onClick={() => {
                setLang(l);
                close();
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors duration-200 hover:bg-subtle focus:bg-subtle focus:outline-none"
            >
              <span className="w-6 text-xs font-medium text-muted">{LANG_LABELS[l].short}</span>
              <span className="flex-1">{LANG_LABELS[l].name}</span>
              {lang === l && <CheckIcon className="size-4 text-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
