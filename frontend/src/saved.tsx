import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { GuideSummary } from "./api";

const KEY = "life-advice:saved-guides";

function readSaved(): GuideSummary[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

type SavedApi = {
  saved: GuideSummary[];
  isSaved: (id: number) => boolean;
  toggle: (guide: GuideSummary) => void;
};

const SavedContext = createContext<SavedApi | null>(null);

/** Saved guides live in localStorage and stay in sync across tabs. */
export function SavedProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<GuideSummary[]>(readSaved);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === KEY && setSaved(readSaved());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback((guide: GuideSummary) => {
    setSaved((prev) => {
      const next = prev.some((a) => a.id === guide.id)
        ? prev.filter((a) => a.id !== guide.id)
        : [guide, ...prev];
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ saved, toggle, isSaved: (id: number) => saved.some((a) => a.id === id) }),
    [saved, toggle],
  );

  return <SavedContext value={value}>{children}</SavedContext>;
}

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used inside SavedProvider");
  return ctx;
}
