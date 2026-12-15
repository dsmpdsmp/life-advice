import type { CapacitorConfig } from "@capacitor/cli";

// iOS and Android apps around the same React site. Build them with `npm run build:mobile`
// (see README, "Мобильное приложение").
const config: CapacitorConfig = {
  appId: "kz.lifeadvice.app",
  appName: "life advice",
  webDir: "dist",
  plugins: {
    // API requests go through the phone's native HTTP stack: no CORS, and the login cookie
    // is kept by the system like in a browser.
    CapacitorHttp: { enabled: true },
    CapacitorCookies: { enabled: true },
  },
};

export default config;
