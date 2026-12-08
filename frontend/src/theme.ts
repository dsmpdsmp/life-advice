import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const KEY = "theme";
const root = document.documentElement;
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function stored(): Theme | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

/** Applies a theme; colors cross-fade for a moment instead of snapping. */
function apply(theme: Theme) {
  if (root.dataset.theme === theme) return;
  root.classList.add("theme-switching");
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#121212" : "#ffffff");
  window.setTimeout(() => root.classList.remove("theme-switching"), 500);
}

/**
 * Light or dark. Starts from the visitor's saved choice, otherwise follows the system
 * (public/theme.js sets it before the first paint). Toggling saves the choice.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => (root.dataset.theme === "dark" ? "dark" : "light"));

  // Until the visitor picks a theme, follow the system when it switches (e.g. at sunset)
  useEffect(() => {
    const mq = systemDark();
    const onChange = (e: MediaQueryListEvent) => {
      if (stored()) return;
      const next: Theme = e.matches ? "dark" : "light";
      apply(next);
      setTheme(next);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const toggle = useCallback(() => {
    const next: Theme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the choice just isn't remembered
    }
    apply(next);
    setTheme(next);
  }, []);

  return { theme, toggle };
}
