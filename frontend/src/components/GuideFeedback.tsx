import { useState } from "react";
import { send } from "../api";
import { useI18n } from "../i18n";
import { useFeaturesT } from "../i18n-features";
import { Button } from "./form";

const KEY = "life-advice:feedback";
/** The server takes a comment for an hour after the vote. */
const COMMENT_MS = 55 * 60 * 1000;

type Vote = { helpful: boolean; t: number; id?: number; key?: string; commented?: boolean };

function readAll(): Record<string, Vote> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

function save(guideId: number, vote: Vote) {
  const all = readAll();
  all[guideId] = vote;
  // Only the latest few hundred votes are worth remembering
  const entries = Object.entries(all)
    .sort((a, b) => b[1].t - a[1].t)
    .slice(0, 300);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // storage blocked: the vote still counts on the server
  }
}

/** "Did this guide help?" under a guide, with an optional comment after the vote. */
export function GuideFeedback({ guideId }: { guideId: number }) {
  const f = useFeaturesT().feedback;
  const { lang } = useI18n();
  const [vote, setVote] = useState<Vote | undefined>(() => readAll()[guideId]);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  function update(v: Vote) {
    setVote(v);
    save(guideId, v);
  }

  async function answer(helpful: boolean) {
    const v: Vote = { helpful, t: Date.now() };
    update(v);
    try {
      const r = await send<{ id: number; key: string }>("POST", `/guides/${guideId}/feedback`, { helpful, lang });
      update({ ...v, id: r.id, key: r.key });
    } catch {
      // The thanks stays; without an answer from the server there's just no comment box
    }
  }

  async function sendComment(e: React.FormEvent) {
    e.preventDefault();
    if (!vote?.id || !vote.key || !comment.trim()) return;
    setState("busy");
    try {
      await send("PATCH", `/feedback/${vote.id}`, { key: vote.key, comment: comment.trim() });
      update({ helpful: vote.helpful, t: vote.t, commented: true });
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  const canComment = !!vote?.key && !vote.commented && Date.now() - vote.t < COMMENT_MS;

  return (
    <section className="mt-12 border-t border-line pt-8" aria-live="polite">
      {!vote ? (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <h2 className="font-medium">{f.question}</h2>
          <div className="flex gap-2">
            {([true, false] as const).map((h) => (
              <button
                key={String(h)}
                type="button"
                onClick={() => answer(h)}
                className="h-9 rounded-full border border-line px-5 text-sm transition-[background-color,transform] duration-300 hover:bg-subtle active:scale-[0.97]"
              >
                {h ? f.yes : f.no}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="animate-page">
          <p className="font-medium">{vote.commented ? f.sent : f.thanks}</p>
          {canComment && (
            <form onSubmit={sendComment} className="mt-4">
              <label htmlFor="feedback-comment" className="text-sm text-muted">
                {vote.helpful ? f.askYes : f.askNo}
              </label>
              <textarea
                id="feedback-comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder={f.placeholder}
                className="mt-2 block w-full resize-y rounded-xl border border-line bg-bg px-3.5 py-2.5 leading-relaxed outline-none transition-colors duration-300 placeholder:text-muted/70 focus:border-muted"
              />
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <Button type="submit" disabled={state === "busy" || !comment.trim()}>
                  {f.send}
                </Button>
                {state === "failed" && <span className="text-sm text-warn">{f.failed}</span>}
              </div>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
