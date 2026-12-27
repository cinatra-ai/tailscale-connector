// The sentence a person reads in the tunnel field when this instance has no
// Funnel URL (cinatra#4519). The host draws it as it is and knows neither the
// causes nor their codes.
//
// Only one cause goes away by reconnecting: a tailnet that is not resolved.
// It has no code of its own, so the sentence for it names both possible causes.
// Every sentence offers the way that always works: paste a URL.

import {
  DEV_TAILSCALE_IDENTITY_CONFLICT_CODE,
  DEV_TAILSCALE_UNREGISTERED_CODE,
} from "./tailscale-hostname.mjs";

const PASTE_HINT =
  "Paste an externally reachable HTTPS URL below — for example a Funnel you already run on this host.";

/** The sentence for the code of `getTailscaleFunnelUrlPreviewReason()`. */
export function funnelUrlPreviewNotice(reason: string | null): string {
  switch (reason) {
    case DEV_TAILSCALE_UNREGISTERED_CODE:
      return (
        "This instance has no sanctioned Tailscale identity, so no Funnel URL " +
        "is derived for it. A sanctioned identity is what earns an instance " +
        "its own Tailscale node: a registered clone, a schema-isolated " +
        "worktree, or a checkout that explicitly declares itself the dev " +
        "main. This one is none of those, and reconnecting the connector " +
        `will not change that. ${PASTE_HINT} ` +
        "To get an auto-derived URL instead, take the case that matches this " +
        "checkout. If it is your single canonical main install, declare it: " +
        "add CINATRA_DEV_MAIN_DATABASE=<host:port/database> to .env.local " +
        "(that value is this instance's own database endpoint), then " +
        "restart. If you run several instances from this machine, run this " +
        "one as a clone or a worktree instead."
      );
    case DEV_TAILSCALE_IDENTITY_CONFLICT_CODE:
      return (
        "This instance sets conflicting Tailscale identity signals, so no Funnel " +
        `URL is derived for it. Reconnecting the connector will not change that. ${PASTE_HINT} ` +
        "To get an auto-derived URL instead, declare exactly one of clone, worktree or main."
      );
    default:
      return (
        "No Funnel URL is available for this instance. The tailnet may not be " +
        "resolved yet, or this instance may have no sanctioned Tailscale identity — " +
        `reconnecting the connector does not help in the second case. ${PASTE_HINT}`
      );
  }
}
