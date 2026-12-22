import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "test",
  testMatch: "**/*.spec.ts",
  workers: 2,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3000", actionTimeout: 5000 },
  webServer: {
    command: "npm start -- -H 127.0.0.1",
    url: "http://127.0.0.1:3000",
  },
});
