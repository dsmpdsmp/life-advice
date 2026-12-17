import { useSyncExternalStore } from "react";

/*
 * Offline support for guide texts. Every successful read of guides and sections is kept in
 * IndexedDB; when the network is gone the same request is answered from there. This works
 * the same on the website and in the iOS/Android apps (where service workers don't run).
 * The service worker (vite.config.ts) only keeps the site's own files and pictures.
 */

const DB = "life-advice";
const STORE = "api";
type Entry = { t: number; data: unknown };

let dbPromise: Promise<IDBDatabase | null> | null = null;

function db(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null); // private mode in some browsers
    }
  });
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return db().then(
    (d) =>
      new Promise((resolve) => {
        if (!d) return resolve(undefined);
        const req = fn(d.transaction(STORE, mode).objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(undefined);
      }),
  );
}

export const cacheGet = (key: string) => run<Entry>("readonly", (s) => s.get(key));
export const cachePut = (key: string, data: unknown) =>
  run("readwrite", (s) => s.put({ t: Date.now(), data } satisfies Entry, key));

/** Every kept entry whose key starts with the prefix. */
export async function cacheScan(prefix: string): Promise<{ key: string; entry: Entry }[]> {
  const d = await db();
  if (!d) return [];
  return new Promise((resolve) => {
    const out: { key: string; entry: Entry }[] = [];
    const range = IDBKeyRange.bound(prefix, prefix + "\uffff");
    const req = d.transaction(STORE, "readonly").objectStore(STORE).openCursor(range);
    req.onsuccess = () => {
      const c = req.result;
      if (!c) return resolve(out);
      out.push({ key: String(c.key), entry: c.value as Entry });
      c.continue();
    };
    req.onerror = () => resolve(out);
  });
}

// ---- Connection state ----

/** True when the last request failed for lack of a connection, until one succeeds again. */
let failed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function noteNetwork(ok: boolean) {
  if (failed === !ok) return;
  failed = !ok;
  emit();
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    failed = false;
    emit();
  });
  window.addEventListener("offline", emit);
}

const isOffline = () => failed || (typeof navigator !== "undefined" && navigator.onLine === false);

/** Whether the site is working from saved copies right now. */
export function useOffline() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    isOffline,
    () => false,
  );
}

/** Runs once the connection is back (or right away if it never left). */
export function whenOnline(fn: () => void) {
  if (!isOffline()) return fn();
  const once = () => {
    window.removeEventListener("online", once);
    fn();
  };
  window.addEventListener("online", once);
}

// ---- Changes made without a connection ----

const OUTBOX = "life-advice:outbox";
type Pending = { method: "PUT" | "DELETE"; path: string; body: unknown };

function readOutbox(): Record<string, Pending> {
  try {
    const v = JSON.parse(localStorage.getItem(OUTBOX) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/**
 * Keeps a change that couldn't reach the server (ticked steps, renovation stages) and sends
 * it when the connection is back. A newer change to the same address replaces the older one.
 */
export function queueChange(method: Pending["method"], path: string, body: unknown) {
  const box = readOutbox();
  box[path] = { method, path, body };
  try {
    localStorage.setItem(OUTBOX, JSON.stringify(box));
  } catch {
    // storage full or blocked: the change stays on this page only
  }
}

export function dropQueued(path: string) {
  const box = readOutbox();
  if (!(path in box)) return;
  delete box[path];
  localStorage.setItem(OUTBOX, JSON.stringify(box));
}

/** Sends what was queued; each item leaves the queue once the server has it. */
export async function flushOutbox(sendFn: (method: Pending["method"], path: string, body: unknown) => Promise<unknown>) {
  for (const p of Object.values(readOutbox())) {
    try {
      await sendFn(p.method, p.path, p.body);
      dropQueued(p.path);
    } catch (err) {
      // Still offline: try again later. Refused by the server (signed out, guide deleted): give up on it.
      if ((err as { key?: string })?.key !== "network") dropQueued(p.path);
      else return;
    }
  }
}
