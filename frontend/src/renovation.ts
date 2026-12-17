import { useCallback, useEffect, useState } from "react";

/*
 * The flat renovation plan. Each stage is a guide in the "renovation" section (seeded by
 * api/src/content/structure.ts); here is the order they go in and what each one needs done first.
 */

export const RENOVATION = "renovation";

export type Phase = "prep" | "rough" | "finish" | "final";
export const PHASES: Phase[] = ["prep", "rough", "finish", "final"];

type Stage = { slug: string; phase: Phase; after: string[] };

export const STAGES: Stage[] = [
  { slug: "reno-plan", phase: "prep", after: [] },
  { slug: "reno-demolition", phase: "prep", after: ["reno-plan"] },
  { slug: "reno-electrics-rough", phase: "rough", after: ["reno-demolition"] },
  { slug: "reno-plumbing-rough", phase: "rough", after: ["reno-demolition"] },
  { slug: "reno-windows", phase: "rough", after: ["reno-demolition"] },
  { slug: "reno-plaster", phase: "rough", after: ["reno-electrics-rough", "reno-plumbing-rough", "reno-windows"] },
  { slug: "reno-screed", phase: "rough", after: ["reno-plaster"] },
  { slug: "reno-waterproofing", phase: "rough", after: ["reno-screed"] },
  { slug: "reno-ceiling", phase: "finish", after: ["reno-plaster"] },
  { slug: "reno-tile", phase: "finish", after: ["reno-waterproofing"] },
  { slug: "reno-putty", phase: "finish", after: ["reno-ceiling"] },
  { slug: "reno-walls-finish", phase: "finish", after: ["reno-putty"] },
  { slug: "reno-floor", phase: "finish", after: ["reno-walls-finish", "reno-screed"] },
  { slug: "reno-doors", phase: "final", after: ["reno-floor"] },
  { slug: "reno-electrics-finish", phase: "final", after: ["reno-walls-finish", "reno-tile"] },
  { slug: "reno-plumbing-finish", phase: "final", after: ["reno-tile"] },
  { slug: "reno-final", phase: "final", after: ["reno-doors", "reno-electrics-finish", "reno-plumbing-finish"] },
];

const bySlug = new Map(STAGES.map((s) => [s.slug, s]));

export const stageOf = (slug: string) => bySlug.get(slug);
export const stageNumber = (slug: string) => STAGES.findIndex((s) => s.slug === slug) + 1;

/** Marks a stage done together with everything it can't happen without. */
export function markDone(done: Set<string>, slug: string): Set<string> {
  const next = new Set(done);
  const visit = (s: string) => {
    if (next.has(s)) return;
    next.add(s);
    bySlug.get(s)?.after.forEach(visit);
  };
  visit(slug);
  return next;
}

/** Unmarks a stage and every later stage that relies on it. */
export function markUndone(done: Set<string>, slug: string): Set<string> {
  const next = new Set(done);
  const visit = (s: string) => {
    next.delete(s);
    for (const st of STAGES) if (st.after.includes(s) && next.has(st.slug)) visit(st.slug);
  };
  visit(slug);
  return next;
}

/**
 * What can be done now: stages not done yet whose earlier stages all are, in plan order.
 * Stages missing from the site (hidden by an admin) are skipped and don't block others.
 */
export function nextStages(done: Set<string>, present: Set<string>): string[] {
  return STAGES.filter(
    (s) => present.has(s.slug) && !done.has(s.slug) && s.after.every((a) => done.has(a) || !present.has(a)),
  ).map((s) => s.slug);
}

const KEY = "life-advice:renovation";
const EVENT = "life-advice:renovation";

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string" && bySlug.has(s)) : [];
  } catch {
    return [];
  }
}

/** The stages marked done, kept in this browser and shared between open pages and tabs. */
export function useRenovationProgress() {
  const [done, setState] = useState<Set<string>>(() => new Set(read()));

  useEffect(() => {
    const sync = () => setState(new Set(read()));
    window.addEventListener("storage", sync);
    window.addEventListener(EVENT, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const setDone = useCallback((next: Set<string>) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(STAGES.map((s) => s.slug).filter((s) => next.has(s))));
    } catch {
      // Private mode: keep it for this page only
    }
    setState(new Set(next));
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { done, setDone };
}
