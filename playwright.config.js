export default {
  webServer: {
    command: "npm run dev -- --port 5180 --strictPort",
    url: "http://localhost:5180",
  },
  use: {
    baseURL: "http://localhost:5180",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
};
