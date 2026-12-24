import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve("src"),
      // The real package throws outside a server bundle.
      "server-only": path.resolve("tests/unit/empty.ts"),
    },
  },
  test: { include: ["tests/unit/**/*.test.ts"], testTimeout: 20_000 },
});
