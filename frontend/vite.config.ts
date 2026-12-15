import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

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
  return config;
});
