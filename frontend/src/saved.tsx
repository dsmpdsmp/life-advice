import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

/**
 * Only ids are stored, so saved guides show up in whatever language
 * the site is switched to.
 */
const KEY = "life-advice:saved-ids";
/** Earlier versions stored whole guide objects here. */
const LEGACY_KEY = "life-advice:saved-guides";

function readSaved(): number[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const ids = JSON.parse(raw);
      return Array.isArray(ids) ? ids.filter((n) => Number.isInteger(n)) : [];
    }
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) ?? "[]");
    return Array.isArray(legacy) ? legacy.map((g) => g?.id).filter((n) => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

type SavedApi = {
  /** Most recently saved first. */
  ids: number[];
  isSaved: (id: number) => boolean;
  toggle: (id: number) => void;
};

const SavedContext = createContext<SavedApi | null>(null);

/** Saved guides live in localStorage and stay in sync across tabs. */
export function SavedProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>(readSaved);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setIds(readSaved());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback((id: number) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      localStorage.setItem(KEY, JSON.stringify(next));
      localStorage.removeItem(LEGACY_KEY);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ids, toggle, isSaved: (id: number) => ids.includes(id) }), [ids, toggle]);

  return <SavedContext value={value}>{children}</SavedContext>;
}

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used inside SavedProvider");
  return ctx;
}
