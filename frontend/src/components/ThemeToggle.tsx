import { useI18n } from "../i18n";
import { useTheme } from "../theme";
import { MoonIcon, SunIcon } from "./icons";

/** Header button: shows the theme you'd switch to (moon in light mode, sun in dark mode). */
export function ThemeToggle() {
  const { t } = useI18n();
  const { theme, toggle } = useTheme();
  const label = theme === "dark" ? t.themeToLight : t.themeToDark;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="flex size-8 items-center justify-center rounded-full text-muted transition-colors duration-300 hover:bg-subtle hover:text-fg"
    >
      {/* key replays the small turn-in each time the icon changes */}
      <span key={theme} className="animate-spin-in">
        {theme === "dark" ? <SunIcon className="size-[18px]" /> : <MoonIcon className="size-[18px]" />}
      </span>
    </button>
  );
}
