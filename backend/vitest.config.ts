import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    coverage: {
      reporter: ["text", "html"],
      include: ["src/services/**", "src/middlewares/**"],
      exclude: ["**/*.test.ts"],
    },
    setupFiles: ["tests/setup.ts"],
    testTimeout: 15_000,
    // Integration tests share a single MySQL test DB; serialize them.
    fileParallelism: false,
    pool: "forks",
    forks: { singleFork: true },
  },
});
