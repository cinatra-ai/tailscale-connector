// Regression coverage for the toast-dedup fix (epic cinatra-ai/cinatra#1107,
// sub-issue S12): `TailscaleConnectForm` used to render a `friendlyError`
// destructive `<Alert>` duplicating every error already surfaced via
// `useNotify().addNotification(...)`. The banner was deleted outright.
//
// Check the banner and notification branches across both auth modes.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const formSource = readFileSync(
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "../tailscale-connect-form.tsx",
  ),
  "utf8",
);

describe("TailscaleConnectForm toast dedup (S12)", () => {
  it("has no remaining friendlyError state or inline error banner", () => {
    expect(formSource).not.toMatch(/friendlyError/);
  });

  it("keeps the persistent (non-error-outcome) alerts", () => {
    // Token-expiry notice and the OAuth-disconnect reminder are persistent
    // state, not transient error feedback — the issue keeps them.
    expect(formSource).toMatch(/expiryNotice/);
    expect(formSource).toMatch(/Disconnecting removes the connection from Nango/);
  });

  it("every failed-outcome branch (`!result.ok` / `!saved.ok` / `!session.ok`) still calls addNotification", () => {
    const failureBranchRe = /^( +)if\s*\(!\w+\.ok\)\s*{([\s\S]*?)^\1}/gm;
    const branches = [...formSource.matchAll(failureBranchRe)];
    expect(branches.length).toBeGreaterThanOrEqual(4);
    for (const [, , body] of branches) {
      expect(body).toMatch(/addNotification\(/);
    }
  });

  it("the OAuth Connect-UI 'error' event surfaces a toast (previously silent)", () => {
    const errorEventRe = /onError\(\)\s*{([\s\S]*?)\n {10}}/;
    const match = formSource.match(errorEventRe);
    expect(match).not.toBeNull();
    expect(match?.[1]).toMatch(/addNotification\(/);
  });

  it("the outer catch (dialog failed to open) surfaces a toast (previously silent)", () => {
    const catchRe = /} catch {([\s\S]*?)connectUI\?\.close\(\);\n {6}} finally/;
    const match = formSource.match(catchRe);
    expect(match).not.toBeNull();
    expect(match?.[1]).toMatch(/addNotification\(/);
  });
});
