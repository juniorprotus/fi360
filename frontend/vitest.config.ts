import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  define: {
    "process.env.NEXT_PUBLIC_API_URL": JSON.stringify("http://127.0.0.1:5000"),
    "process.env.NEXT_PUBLIC_FI360_DEPLOYMENT_ENV": JSON.stringify("test"),
    "process.env.NEXT_PUBLIC_STAGING_API_URL": JSON.stringify(""),
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    clearMocks: true,
    include: ["src/**/*.test.{js,jsx,ts,tsx}"],
  },
});
