import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Advice } from "./api";

const KEY = "life-advice:saved";

function readSaved(): Advice[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

type SavedApi = {
  saved: Advice[];
  isSaved: (id: number) => boolean;
  toggle: (advice: Advice) => void;
};

const SavedContext = createContext<SavedApi | null>(null);

/** Saved advice lives in localStorage and stays in sync across tabs. */
export function SavedProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState<Advice[]>(readSaved);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === KEY && setSaved(readSaved());
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback((advice: Advice) => {
    setSaved((prev) => {
      const next = prev.some((a) => a.id === advice.id)
        ? prev.filter((a) => a.id !== advice.id)
        : [advice, ...prev];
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
