import { fileURLToPath } from "node:url";

import { secretsOf } from "@r_masseater/msch/config";
import { markdownOf } from "@r_masseater/msch/lint";
import { defineConfig } from "vite-plus";

export default defineConfig({
  commitlint: { extends: [fileURLToPath(import.meta.resolve("@commitlint/config-conventional"))] },
  h56m: secretsOf({ paths: [String.raw`(^|/)render-instructions\.spec\.ts$`] }),
  y8: markdownOf({
    docs: { skills: { usecases: ["ユースケース"] } },
  }),
  test: {
    testTimeout: 60_000,
    exclude: ["**/node_modules/**", "plugins/*/hooks/*.test.{ts,tsx}"],
  },
  run: {
    tasks: {
      msch: { command: "msch", cache: false },
      test: { command: "vp test run" },
      verify: { command: [], dependsOn: ["msch"] },
      ci: { command: [], dependsOn: ["verify", "test"] },
    },
  },
});
