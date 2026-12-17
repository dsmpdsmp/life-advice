import { useEffect } from "react";
import { api, imageUrl, send } from "./api";
import { useAuth } from "./auth";
import { useI18n, type Lang } from "./i18n";
import { cacheGet, flushOutbox, useOffline } from "./offline";
import { RENOVATION, useRenovationProgress, useRenovationSync } from "./renovation";
import { useSaved } from "./saved";

/** How old a saved copy of a guide may be before it is fetched again in the background. */
const FRESH_MS = 12 * 60 * 60 * 1000;

/** Fetches a guide (and its pictures) so it opens without a connection later. */
async function keepGuide(lang: Lang, id: number) {
  const saved = await cacheGet(`/guides/${id}?lang=${lang}`);
  if (saved && Date.now() - saved.t < FRESH_MS) return;
  const guide = await api.guide(lang, id);
  // The service worker keeps pictures; the request alone is enough to store them
  for (const img of guide.images ?? []) await fetch(imageUrl(img.id)).catch(() => undefined);
}

/**
 * Quiet work the whole site needs, mounted once in the layout: keeps renovation ticks in the
 * account, sends changes made offline once the connection is back, and stores saved guides
 * and the renovation plan for offline reading.
 */
export function useBackgroundWork() {
  const { user } = useAuth();
  const { lang } = useI18n();
  const { ids } = useSaved();
  const { done } = useRenovationProgress();
  const offline = useOffline();
  useRenovationSync();

  // Changes made without a connection go out once it's back
  const signedIn = !!user;
  useEffect(() => {
    if (!signedIn || offline) return;
    void flushOutbox((method, path, body) => send(method, path, body));
  }, [signedIn, offline]);

  // Saved guides, and the renovation plan for someone who is in the middle of one
  const inRenovation = done.size > 0;
  const key = ids.join(",");
  useEffect(() => {
    if (offline) return;
    let stop = false;
    const timer = window.setTimeout(async () => {
      try {
        const wanted = key ? key.split(",").map(Number) : [];
        if (inRenovation) {
          const list = await api.guides(lang, { category: RENOVATION, limit: 100 });
          wanted.push(...list.items.map((g) => g.id));
        }
        for (const id of new Set(wanted)) {
          if (stop) return;
          await keepGuide(lang, id).catch(() => undefined);
        }
      } catch {
        // offline or the server is busy: next visit tries again
      }
    }, 1500);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [lang, key, inRenovation, offline]);
}
