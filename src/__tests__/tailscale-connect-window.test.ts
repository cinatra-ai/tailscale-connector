// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useConnectWindow, type ConnectWindowInput } from "@cinatra-ai/sdk-ui/connect-window";
import { TailscaleConnectForm } from "../tailscale-connect-form";

const { notify, session, save } = vi.hoisted(() => ({
  notify: vi.fn(),
  session: vi.fn(),
  save: vi.fn(),
}));
vi.mock("@cinatra-ai/sdk-ui/connect-window", () => ({ useConnectWindow: vi.fn() }));
vi.mock("@cinatra-ai/sdk-ui", () => ({ useNotify: () => ({ addNotification: notify }) }));
vi.mock("../tailscale-setup-actions", () => ({
  createTailscaleOAuthConnectSessionAction: session,
  saveTailscaleOAuthConnectionAction: save,
  clearTailscaleConnectionAction: vi.fn(),
  saveTailscaleConnectionAction: vi.fn(),
}));
vi.mock("@cinatra-ai/design-primitives", () => ({
  Alert: "div", AlertDescription: "div", Badge: "span", Button: "button",
  CardContent: "div", CardFooter: "footer", Field: "div", FieldDescription: "div",
  FieldLabel: "label", InputGroup: "div", InputGroupAddon: "span", InputGroupInput: "input",
}));

const connect = { setSessionToken: vi.fn(), close: vi.fn() };
const open = vi.fn(async (_input: ConnectWindowInput) => connect);
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.clearAllMocks();
  vi.mocked(useConnectWindow).mockReturnValue(open);
  session.mockResolvedValue({ ok: true, token: "session-token" });
  save.mockResolvedValue({ ok: true, status: { connected: true, authMode: "oauth" } });
  root = createRoot(document.body.appendChild(document.createElement("div")));
});

afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function clickConnect() {
  act(() => root.render(createElement(TailscaleConnectForm, {
    initialStatus: { connected: false },
    defaultCloneTag: " tag:clone ",
    oauthEnabled: true,
    oauthBaseUrl: "https://connect.example.com",
    oauthApiUrl: "https://api.example.com",
  })));
  const button = document.querySelector<HTMLButtonElement>("footer button")!;
  expect(button.textContent).toBe("Connect OAuth client");
  await act(async () => button.click());
  return button;
}

describe("Tailscale OAuth connect window", () => {
  it("passes both URLs and applies the session token after opening", async () => {
    await clickConnect();
    expect(open.mock.calls[0][0].settings).toEqual({
      baseURL: "https://connect.example.com",
      apiURL: "https://api.example.com",
    });
    expect(open).toHaveBeenCalledBefore(session);
    expect(session).toHaveBeenCalledBefore(connect.setSessionToken);
    expect(connect.setSessionToken).toHaveBeenCalledWith("session-token");
    expect(connect.close).not.toHaveBeenCalled();
  });

  it("disables OAuth without a window", async () => {
    vi.mocked(useConnectWindow).mockReturnValue(null);
    expect((await clickConnect()).disabled).toBe(true);
    expect(session).not.toHaveBeenCalled();
  });

  it("saves the connection id and trimmed tag and closes on connection", async () => {
    await clickConnect();
    await act(async () => {
      await open.mock.calls[0][0].onConnected({ providerConfigKey: "tailscaleOauth", connectionId: "conn" });
    });
    expect(save).toHaveBeenCalledWith({ connectionId: "conn", cloneTag: "tag:clone" });
    expect(connect.close).toHaveBeenCalledOnce();
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ kind: "success" }));
  });

  it("reports a generic error without saving or closing", async () => {
    await clickConnect();
    open.mock.calls[0][0].onError("provider detail");
    expect(notify).toHaveBeenCalledWith({
      title: "Tailscale OAuth connection failed",
      body: "Tailscale OAuth connection did not complete.",
      kind: "error",
    });
    expect(save).not.toHaveBeenCalled();
    expect(connect.close).not.toHaveBeenCalled();
  });

  it("does nothing when the window closes", async () => {
    await clickConnect();
    open.mock.calls[0][0].onClosed();
    expect(save).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(connect.close).not.toHaveBeenCalled();
  });

  it("closes without applying a token if session creation fails", async () => {
    session.mockResolvedValueOnce({ ok: false, error: "unavailable" });
    await clickConnect();
    expect(connect.close).toHaveBeenCalledOnce();
    expect(connect.setSessionToken).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ body: "unavailable" }));
  });
});
