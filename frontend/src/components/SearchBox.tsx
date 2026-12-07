import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import { useI18n } from "../i18n";
import { SearchIcon } from "./icons";

export function SearchBox({ initial = "", autoFocus = false }: { initial?: string; autoFocus?: boolean }) {
  const { t } = useI18n();
  const [value, setValue] = useState(initial);
  const navigate = useNavigate();

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form role="search" onSubmit={submit} className="relative">
      <label htmlFor="search" className="sr-only">
        {t.searchLabel}
      </label>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted" />
      <input
        id="search"
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus={autoFocus}
        placeholder={t.searchPlaceholder}
        autoComplete="off"
        className="h-12 w-full rounded-lg border border-line bg-bg pr-4 pl-11 text-base placeholder:text-muted focus:border-fg focus:outline-none"
      />
    </form>
  );
}
