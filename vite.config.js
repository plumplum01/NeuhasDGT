import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: { calendar: "index.html", character: "character/index.html" },
    },
  },
});
