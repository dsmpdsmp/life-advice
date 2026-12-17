import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { useFeaturesT } from "../i18n-features";
import { useShopping, type ShopItem } from "../shopping";
import { SavedTabs } from "../components/SavedTabs";
import { Button, TextButton } from "../components/form";
import { CheckIcon } from "../components/icons";
import { Empty } from "../components/ui";

/** The shopping list: grouped by where each item came from, ticked off in the shop. */
export function ShoppingPage() {
  const f = useFeaturesT();
  const { items, add, toggle, remove, clearDone } = useShopping();
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const left = items.filter((i) => !i.done).length;

  // Groups in the order they first appear: each guide, the calculator, own items
  const groups: { key: string; title: string; href?: string; items: ShopItem[] }[] = [];
  for (const i of items) {
    const key = i.source.kind === "guide" ? `g${i.source.id}` : i.source.kind;
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g =
        i.source.kind === "guide"
          ? { key, title: i.source.title, href: `/guides/${i.source.id}`, items: [] }
          : i.source.kind === "calc"
            ? { key, title: f.shop.calc, href: "/calculator", items: [] }
            : { key, title: f.shop.own, items: [] };
      groups.push(g);
    }
    g.items.push(i);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    add([text], { kind: "own" });
    setText("");
  }

  async function share() {
    const body = groups
      .map((g) => [g.title, ...g.items.filter((i) => !i.done).map((i) => `— ${i.text}`)].join("\n"))
      .filter((s) => s.includes("\n"))
      .join("\n\n");
    const content = `${f.shop.title}\n\n${body}`;
    try {
      if (navigator.share) await navigator.share({ title: f.shop.title, text: content });
      else {
        await navigator.clipboard.writeText(content);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {
      // the reader closed the share sheet
    }
  }

  return (
    <div>
      <SavedTabs />
      <h1 className="text-3xl font-semibold tracking-tight">{f.shop.title}</h1>
      <p className="mt-2 text-muted">{items.length > 0 ? f.shop.left(left) : f.shop.note}</p>

      <form onSubmit={submit} className="mt-8 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={f.shop.addPlaceholder}
          aria-label={f.shop.addPlaceholder}
          maxLength={200}
          className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3.5 text-base placeholder:text-muted focus:border-fg focus:outline-none"
        />
        <Button variant="quiet" disabled={!text.trim()}>
          {f.shop.add}
        </Button>
      </form>

      <div className="mt-8">
        {items.length === 0 ? (
          <Empty title={f.shop.emptyTitle}>
            {f.shop.emptyText}{" "}
            <Link to="/calculator" className="text-fg underline underline-offset-4">
              {f.shop.toCalc}
            </Link>
          </Empty>
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <section key={g.key}>
                <h2 className="mb-2 text-sm text-muted">
                  {g.href ? (
                    <Link to={g.href} className="soft-underline">
                      {g.title}
                    </Link>
                  ) : (
                    g.title
                  )}
                </h2>
                <ul className="border-t border-line">
                  {g.items.map((i) => (
                    <li key={i.id} className="group flex items-center gap-3 border-b border-line">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={i.done}
                        onClick={() => toggle(i.id)}
                        className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left"
                      >
                        <span
                          className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-300 ${
                            i.done ? "border-accent bg-accent text-bg" : "border-line"
                          }`}
                        >
                          {i.done && <CheckIcon className="size-3.5 animate-tick" />}
                        </span>
                        <span className={`transition-colors duration-300 ${i.done ? "text-muted line-through" : ""}`}>
                          {i.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(i.id)}
                        aria-label={`${f.shop.remove}: ${i.text}`}
                        title={f.shop.remove}
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-subtle hover:text-fg"
                      >
                        <span aria-hidden className="text-lg leading-none">
                          ×
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-muted">
              <TextButton onClick={share}>{copied ? f.shop.copied : f.shop.share}</TextButton>
              {items.some((i) => i.done) && <TextButton onClick={clearDone}>{f.shop.clearBought}</TextButton>}
            </div>
            <p className="text-sm text-muted">{f.shop.note}</p>
          </div>
        )}
      </div>
    </div>
  );
}
