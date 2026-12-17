import { useCallback, useEffect, useState } from "react";

/*
 * The shopping list: tools from guides, results from the materials calculator and the
 * reader's own items. Kept in this browser and shared between open tabs.
 */

export type ShopSource = { kind: "guide"; id: number; title: string } | { kind: "calc" } | { kind: "own" };
export type ShopItem = { id: string; text: string; done: boolean; source: ShopSource };

const KEY = "life-advice:shopping";
const EVENT = "life-advice:shopping";
const MAX_ITEMS = 300;

function read(): ShopItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(v)) return [];
    return v.filter(
      (x): x is ShopItem =>
        x && typeof x.id === "string" && typeof x.text === "string" && typeof x.done === "boolean" && x.source,
    );
  } catch {
    return [];
  }
}

function write(items: ShopItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // storage full or blocked
  }
  window.dispatchEvent(new Event(EVENT));
}

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Whether this source already gave that text, so the same tool isn't listed twice. */
const sameSource = (a: ShopSource, b: ShopSource) =>
  a.kind === b.kind && (a.kind !== "guide" || (b.kind === "guide" && a.id === b.id));

export function useShopping() {
  const [items, setItems] = useState<ShopItem[]>(read);

  useEffect(() => {
    const sync = () => setItems(read());
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const update = useCallback((fn: (items: ShopItem[]) => ShopItem[]) => {
    const next = fn(read());
    write(next);
    setItems(next);
  }, []);

  /** Adds texts from one source, skipping what's already on the list from it. */
  const add = useCallback(
    (texts: string[], source: ShopSource) =>
      update((cur) => {
        const fresh = texts
          .map((t) => t.trim())
          .filter(Boolean)
          .filter((t) => !cur.some((i) => sameSource(i.source, source) && same(i.text, t)));
        return [...cur, ...fresh.map((text) => ({ id: newId(), text, done: false, source }))];
      }),
    [update],
  );

  const has = useCallback(
    (text: string, source: ShopSource) => items.some((i) => sameSource(i.source, source) && same(i.text, text)),
    [items],
  );

  return {
    items,
    add,
    has,
    toggle: (id: string) => update((cur) => cur.map((i) => (i.id === id ? { ...i, done: !i.done } : i))),
    remove: (id: string) => update((cur) => cur.filter((i) => i.id !== id)),
    clearDone: () => update((cur) => cur.filter((i) => !i.done)),
  };
}
