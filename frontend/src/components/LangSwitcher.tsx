import { LANGS, LANG_LABELS, useI18n } from "../i18n";

export function LangSwitcher() {
  const { lang, setLang, t } = useI18n();

  return (
    <div role="group" aria-label={t.langLabel} className="flex items-center text-sm">
      {LANGS.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && (
            <span className="px-1 text-line" aria-hidden>
              /
            </span>
          )}
          <button
            type="button"
            lang={l}
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            title={LANG_LABELS[l].name}
            aria-label={LANG_LABELS[l].name}
            className={`py-1 transition-colors duration-300 ${lang === l ? "font-medium text-fg" : "text-muted hover:text-fg"}`}
          >
            {LANG_LABELS[l].short}
          </button>
        </span>
      ))}
    </div>
  );
}
