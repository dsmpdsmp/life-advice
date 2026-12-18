import { useCallback, useEffect, useRef, useState } from "react";
import { send } from "../api";
import { useAuth } from "../auth";
import { SERVER } from "../native";
import { dropQueued, queueChange } from "../offline";
import { emptyPlan, type Plan } from "./types";

/*
 * Where the plan lives: always in this browser (so it works offline and without an account),
 * and, when signed in, in the account too. On sign-in the newer of the two copies wins; a plan
 * drawn while signed out moves into an account that has none.
 */

const KEY = "life-advice:plan";
const IMAGE_KEY = "life-advice:plan-image";
/** Which account the local copy mirrors; absent when it was made while signed out */
const OWNER_KEY = "life-advice:plan-owner";

function readPlan(): Plan {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return p?.v === 1 && Array.isArray(p.rooms) ? (p as Plan) : emptyPlan();
  } catch {
    return emptyPlan();
  }
}

const readImage = () => {
  try {
    return localStorage.getItem(IMAGE_KEY);
  } catch {
    return null;
  }
};

function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // storage full or blocked: the plan stays on this page until it's closed
  }
}

function pushPlan(plan: Plan) {
  const body = { plan };
  return send("PUT", "/me/plan", body)
    .then(() => dropQueued("/me/plan"))
    .catch((err) => {
      if (err?.key === "network") queueChange("PUT", "/me/plan", body);
      throw err;
    });
}

async function pushImage(image: string | null) {
  if (image) await send("PUT", "/me/plan/image", { data: image.slice(image.indexOf(",") + 1) });
  else await send("DELETE", "/me/plan/image");
}

async function fetchImage(): Promise<string | null> {
  const res = await fetch(`${SERVER}/api/me/plan/image`, { credentials: "same-origin" });
  if (!res.ok) return null;
  const blob = await res.blob();
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(typeof r.result === "string" ? r.result : null);
    r.onerror = () => resolve(null);
    r.readAsDataURL(blob);
  });
}

export type SaveState = "local" | "account";

/** The plan, its drawing (a data: URL) and ways to change them. */
export function usePlanStore() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [plan, setPlanState] = useState<Plan>(readPlan);
  const [image, setImageState] = useState<string | null>(readImage);
  const [saved, setSaved] = useState<SaveState>("local");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const synced = useRef<number | null>(null);

  // Sign-in: settle which copy to keep. Sign-out: the account's plan leaves this browser.
  useEffect(() => {
    if (user === undefined) return;
    if (userId === null) {
      synced.current = null;
      if (localStorage.getItem(OWNER_KEY)) {
        [KEY, IMAGE_KEY, OWNER_KEY].forEach((k) => store(k, null));
        setPlanState(emptyPlan());
        setImageState(null);
      }
      setSaved("local");
      return;
    }
    if (synced.current === userId) return;
    synced.current = userId;
    const owned = localStorage.getItem(OWNER_KEY) === String(userId);
    const local = readPlan();
    send<{ plan: Plan | null; hasImage: boolean }>("GET", "/me/plan")
      .then(async (r) => {
        const serverWins = r.plan && (!local.rooms.length || (owned ? r.plan.updatedAt >= local.updatedAt : true));
        if (r.plan && serverWins) {
          const pic = r.hasImage ? await fetchImage() : null;
          store(KEY, JSON.stringify(r.plan));
          store(IMAGE_KEY, pic);
          setPlanState(r.plan);
          setImageState(pic);
        } else if (local.rooms.length || readImage()) {
          await pushPlan(local);
          await pushImage(readImage());
        }
        store(OWNER_KEY, String(userId));
        setSaved("account");
      })
      .catch(() => (synced.current = null));
  }, [user, userId]);

  /** Saves a new version: at once in the browser, a moment later in the account. */
  const setPlan = useCallback(
    (next: Plan) => {
      const stamped = { ...next, updatedAt: Date.now() };
      setPlanState(stamped);
      store(KEY, JSON.stringify(stamped));
      if (userId === null) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        pushPlan(stamped).then(
          () => setSaved("account"),
          () => setSaved("local"),
        );
      }, 800);
    },
    [userId],
  );

  const setImage = useCallback(
    (next: string | null) => {
      setImageState(next);
      store(IMAGE_KEY, next);
      if (userId === null) return;
      // The account needs the plan before its drawing
      pushPlan(readPlan())
        .then(() => pushImage(next))
        .then(
          () => setSaved("account"),
          () => setSaved("local"),
        );
    },
    [userId],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return { plan, setPlan, image, setImage, saved: userId === null ? ("local" as const) : saved };
}

/** A picture from the reader's device, shrunk to 2000 px at most, as a JPEG data: URL. */
export function loadImage(file: File): Promise<{ url: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(src);
      const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.round(img.naturalWidth * k);
      const h = Math.round(img.naturalHeight * k);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx || !w || !h) return reject(new Error("image"));
      // Transparent PNGs get a white sheet under them
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ url: canvas.toDataURL("image/jpeg", 0.85), w, h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(src);
      reject(new Error("image"));
    };
    img.src = src;
  });
}
