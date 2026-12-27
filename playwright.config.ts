import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 30000,
  workers: 1,
  use: {
    baseURL: process.env.SITE || "http://localhost:4297/story-dice/",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: process.env.SITE
    ? undefined
    : {
        command: "npx vite preview --port 4297",
        url: "http://localhost:4297/story-dice/",
        reuseExistingServer: true,
      },
});
