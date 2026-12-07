import { useState } from "react";
import { Link } from "react-router";
import type { Advice } from "../api";
import { useSaved } from "../saved";
import { BookmarkIcon, LinkIcon, ShuffleIcon } from "./icons";

type Props = {
  advice: Advice;
  label: string;
  onNext?: () => void;
  loadingNext?: boolean;
};

/** Big featured advice with actions: next, save, copy link. */
export function AdviceCard({ advice, label, onNext, loadingNext }: Props) {
  const { isSaved, toggle } = useSaved();
  const [copied, setCopied] = useState(false);
  const saved = isSaved(advice.id);

  async function copyLink() {
    const url = `${location.origin}/advice/${advice.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Ссылка на совет", url);
    }
  }

  return (
    <article className="rounded-3xl border border-forest-700 bg-forest-850 p-6 sm:p-10">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-mint-400">{label}</span>
        <span className="text-forest-600" aria-hidden>
          ·
        </span>
        <Link to={`/topics/${advice.category.slug}`} className="text-sage-400 hover:text-sage-200">
          {advice.category.name}
        </Link>
      </div>

      <h1
        key={advice.id}
        className="mt-5 text-3xl leading-tight font-semibold text-balance text-sage-50 sm:text-4xl"
        style={{ animation: "fade-in 400ms ease-out" }}
      >
        {advice.text}
      </h1>
      {advice.details && (
        <p key={`d${advice.id}`} className="mt-4 max-w-2xl text-lg leading-relaxed text-sage-200/80">
          {advice.details}
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {onNext && (
          <button
            type="button"
            onClick={onNext}
            disabled={loadingNext}
            className="inline-flex items-center gap-2 rounded-xl bg-mint-400 px-5 py-2.5 font-semibold text-mint-950 transition-colors hover:bg-mint-300 disabled:opacity-70"
          >
            <ShuffleIcon className="size-5" />
            Ещё совет
          </button>
        )}
        <button
          type="button"
          onClick={() => toggle(advice)}
          aria-pressed={saved}
          className="inline-flex items-center gap-2 rounded-xl border border-forest-600 px-5 py-2.5 font-medium text-sage-200 transition-colors hover:border-sage-400 hover:text-sage-50"
        >
          <BookmarkIcon className="size-5" filled={saved} />
          {saved ? "Сохранено" : "Сохранить"}
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-medium text-sage-400 transition-colors hover:text-sage-50"
        >
          <LinkIcon className="size-5" />
          {copied ? "Ссылка скопирована" : "Поделиться"}
        </button>
      </div>
    </article>
  );
}
