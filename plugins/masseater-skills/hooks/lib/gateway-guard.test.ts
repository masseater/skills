import { describe, expect, it } from "vite-plus/test";
import { decide, REASON } from "./gateway-guard.ts";

const url = "https://api.cloudflare.com/client/v4/accounts/a/ai/run/@cf/black-forest-labs/flux-2-klein-9b";

const denied = {
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: REASON,
  },
};

describe("decide", () => {
  it("denies a Bash call of /ai/run without the gateway header", () => {
    expect(decide({ toolName: "Bash", toolInput: { command: `curl -X POST ${url}` } })).toEqual(denied);
  });

  it("denies a script written without the gateway header", () => {
    expect(decide({ toolName: "Write", toolInput: { content: `await fetch("${url}")` } })).toEqual(denied);
    expect(decide({ toolName: "Edit", toolInput: { new_string: `post("${url}")` } })).toEqual(denied);
  });

  it("lets a call with the gateway header through", () => {
    const command = `curl -H 'cf-aig-gateway-id: default' ${url}`;
    expect(decide({ toolName: "Bash", toolInput: { command } })).toBeUndefined();
  });

  it("ignores text that does not call /ai/run and other tools", () => {
    expect(decide({ toolName: "Bash", toolInput: { command: "ls" } })).toBeUndefined();
    expect(decide({ toolName: "Read", toolInput: { file_path: url } })).toBeUndefined();
  });
});
