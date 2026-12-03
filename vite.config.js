import { defineConfig } from "vite";

export default defineConfig({
  // Opened on the iPad and phone over the tailnet while building.
  server: { host: "0.0.0.0", allowedHosts: [".ts.net"] },
  preview: { host: "0.0.0.0", allowedHosts: [".ts.net"] },
  test: { include: ["tests/*.test.js"] },
});
