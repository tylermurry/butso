import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "/butso/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Butso • Story Dice",
        short_name: "Butso",
        theme_color: "#103532",
        background_color: "#103532",
        display: "standalone",
        icons: [192, 512].map((n) => ({
          src: "icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6000000,
        globPatterns: ["**/*.{js,css,html,woff2,webp,mp3,png,svg}"],
      },
    }),
  ],
});
