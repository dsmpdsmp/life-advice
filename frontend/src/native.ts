import { App } from "@capacitor/app";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";

/**
 * The iOS and Android apps (Capacitor) run this same site from files inside the app,
 * so they can't reach the API by a relative /api path: they call the server at
 * VITE_SERVER_URL, set when the app is built (see README, "Мобильное приложение").
 * In a browser the site keeps talking to its own origin.
 */
export const isNative = Capacitor.isNativePlatform();

export const SERVER = isNative ? (import.meta.env.VITE_SERVER_URL ?? "").replace(/\/+$/, "") : "";

/** A link to the current page that opens on the website, also when shared from the app. */
export function pageUrl(): string {
  return isNative ? SERVER + location.pathname + location.search : location.href;
}

// Status bar icons follow the site's theme: light icons on the dark theme, dark on the light one.
if (isNative) {
  const root = document.documentElement;
  const sync = () =>
    SystemBars.setStyle({
      style: root.dataset.theme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
    }).catch(() => undefined);
  sync();
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  // Android back button: back through the visited pages; on the first page the app goes to the
  // background like other Android apps (without this the button would close or do nothing).
  App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else App.minimizeApp().catch(() => undefined);
  });
}
