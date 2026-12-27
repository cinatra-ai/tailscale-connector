import { defineConfig } from "vitest/config";
import * as path from "node:path";

const repoRoot = path.join(__dirname, "../../..");
const serverOnlyStub = path.join(repoRoot, "tests/__stubs__/server-only.ts");

export default defineConfig({
  resolve: {
    alias: [
      { find: "server-only", replacement: serverOnlyStub },
      {
        find: "@cinatra-ai/design-primitives",
        replacement: path.join(repoRoot, "src/lib/artifacts/host-shared-primitives.ts"),
      },
      // @/ → repo-root src (matches mcp-client-registry-connector (was connector-claude) / connector-gemini imports
      // of `@/lib/nango`, `@/lib/database`, etc. when their tests grow).
      { find: /^@\/(.+)$/, replacement: path.join(repoRoot, "src") + "/$1" },
    ],
  },
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
    exclude: ["**/node_modules/**"],
  },
});
