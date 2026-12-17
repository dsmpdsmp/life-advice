import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * Offline support for the website (README, "Работа без интернета"): a service worker keeps
 * the site's own files and step pictures, so pages open without a connection. Guide texts
 * are kept by src/offline.ts, which also works in the mobile apps, where service workers don't.
 */
const pwa = (mode: string) =>
  VitePWA({
    // The apps carry the site's files inside them already
    disable: mode === "mobile",
    registerType: "autoUpdate",
    // A separate registerSW.js file: the site's CSP forbids inline scripts
    injectRegister: "script",
    includeAssets: ["favicon.svg", "theme.js", "apple-touch-icon.png"],
    manifest: {
      name: "life advice",
      short_name: "life advice",
      description: "Пошаговые инструкции для дома",
      lang: "ru",
      start_url: "/",
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#ffffff",
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    workbox: {
      globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
      // Any page address opens the app shell; the API is never answered from here
      navigateFallback: "/index.html",
      navigateFallbackDenylist: [/^\/api\//],
      runtimeCaching: [
        {
          // Step pictures never change under their address
          urlPattern: ({ url }) => url.pathname.startsWith("/api/images/"),
          handler: "CacheFirst",
          options: { cacheName: "step-images", expiration: { maxEntries: 400 } },
        },
        {
          urlPattern: ({ url }) => url.origin === "https://fonts.googleapis.com" || url.origin === "https://fonts.gstatic.com",
          handler: "StaleWhileRevalidate",
          options: { cacheName: "fonts", expiration: { maxEntries: 20 } },
        },
      ],
    },
  });

const config = {
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": process.env.API_URL ?? "http://localhost:3000",
    },
  },
};

export default defineConfig(({ mode }) => {
  // The mobile apps need the published site's address (frontend/.env.mobile), or they can't reach the API.
  if (mode === "mobile") {
    const url = loadEnv(mode, process.cwd(), "VITE_").VITE_SERVER_URL ?? "";
    if (!/^https:\/\/[^/]+/.test(url)) {
      throw new Error("Set VITE_SERVER_URL=https://<your site> in frontend/.env.mobile (see .env.mobile.example)");
    }
  }
  return { ...config, plugins: [...config.plugins, pwa(mode)] };
});
