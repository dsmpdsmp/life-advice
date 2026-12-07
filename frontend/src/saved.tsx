import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { send } from "./api";
import { useAuth } from "./auth";

/**
 * Only ids are stored, so saved guides show up in whatever language
 * the site is switched to.
 */
const KEY = "life-advice:saved-ids";
/** Earlier versions stored whole guide objects here. */
const LEGACY_KEY = "life-advice:saved-guides";
/** Which account the local list mirrors; absent when it was saved while signed out. */
const OWNER_KEY = "life-advice:saved-owner";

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

function writeSaved(ids: number[]) {
  localStorage.setItem(KEY, JSON.stringify(ids));
  localStorage.removeItem(LEGACY_KEY);
}

type SavedApi = {
  /** Most recently saved first. */
  ids: number[];
  isSaved: (id: number) => boolean;
  toggle: (id: number) => void;
  /** True when the list lives in the account rather than only in this browser. */
  synced: boolean;
};

const SavedContext = createContext<SavedApi | null>(null);

/**
 * Saved guides. Signed out, they live in localStorage. On sign-in, the browser's list
 * is added to the account and from then on the account is the source, mirrored locally.
 * On sign-out the local copy is cleared, so the next person on this computer starts empty.
 */
export function SavedProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [ids, setIds] = useState<number[]>(readSaved);
  const syncedFor = useRef<number | null>(null);

  // Other tabs
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setIds(readSaved());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const idsRef = useRef(ids);
  idsRef.current = ids;

  const replace = useCallback((next: number[]) => {
    writeSaved(next);
    setIds(next);
  }, []);

  useEffect(() => {
    if (user === undefined) return; // still checking the session
    if (userId !== null && syncedFor.current !== userId) {
      syncedFor.current = userId;
      // A list saved while signed out is added to the account once. After that the local
      // copy only mirrors the account, so a guide removed on another device stays removed.
      const owned = localStorage.getItem(OWNER_KEY) === String(userId);
      const request = owned
        ? send<{ ids: number[] }>("GET", "/me/saved")
        : send<{ ids: number[] }>("POST", "/me/saved/merge", { ids: readSaved() });
      request
        .then((r) => {
          localStorage.setItem(OWNER_KEY, String(userId));
          replace(r.ids);
        })
        .catch(() => (syncedFor.current = null));
    } else if (userId === null && (syncedFor.current !== null || localStorage.getItem(OWNER_KEY))) {
      syncedFor.current = null;
      localStorage.removeItem(OWNER_KEY);
      replace([]);
    }
  }, [user, userId, replace]);

  const toggle = useCallback(
    (id: number) => {
      const removing = idsRef.current.includes(id);
      replace(removing ? idsRef.current.filter((x) => x !== id) : [id, ...idsRef.current]);
      if (userId === null) return;
      send(removing ? "DELETE" : "PUT", `/me/saved/${id}`).catch(() =>
        // Put back what the account really has
        send<{ ids: number[] }>("GET", "/me/saved")
          .then((r) => replace(r.ids))
          .catch(() => undefined),
      );
    },
    [userId, replace],
  );

  const value = useMemo(
    () => ({ ids, toggle, isSaved: (id: number) => ids.includes(id), synced: userId !== null }),
    [ids, toggle, userId],
  );

  return <SavedContext value={value}>{children}</SavedContext>;
}

export function useSaved() {
  const ctx = useContext(SavedContext);
  if (!ctx) throw new Error("useSaved must be used inside SavedProvider");
  return ctx;
}
