import { defineConfig } from "@playwright/test";
export default defineConfig({
  webServer: {
    command: "npm run dev -- --port 5180 --strictPort",
    url: "http://localhost:5180",
  },
  use: {
    baseURL: "http://localhost:5180",
    timezoneId: "Asia/Seoul",
    locale: "ko-KR",
  },
  workers: 2,
  timeout: 35000,
  expect: { timeout: 3500 },
  projects: ["chromium", "firefox", "webkit"].map((browserName) => ({
    name: browserName,
    use: {
      browserName,
      launchOptions:
        browserName === "chromium"
          ? { executablePath: process.env.CHROMIUM_PATH }
          : {},
    },
  })),
});
