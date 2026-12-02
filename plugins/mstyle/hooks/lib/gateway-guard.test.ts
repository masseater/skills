import { describe, expect, it } from "vite-plus/test";

import { decide, GATEWAY_HEADER, REASON } from "./gateway-guard.ts";

const url =
  "https://api.cloudflare.com/client/v4/accounts/a/ai/run/@cf/black-forest-labs/flux-2-klein-9b";

const denied = {
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "deny",
    permissionDecisionReason: REASON,
  },
};

const bash = (command: string) => decide({ toolName: "Bash", toolInput: { command } });

const write = (file_path: string, content: string) =>
  decide({ toolName: "Write", toolInput: { file_path, content } });

const edit = (file_path: string, new_string: string) =>
  decide({ toolName: "Edit", toolInput: { file_path, new_string } });

describe("decide: real REST calls without cf-aig-gateway-id are denied", () => {
  it("denies a curl of the endpoint", () => {
    expect(bash(`curl -X POST ${url}`)).toEqual(denied);
    expect(bash(`cd /tmp && curl -s -X POST ${url}`)).toEqual(denied);
    expect(bash(`TOKEN=x\ncurl -X POST ${url}`)).toEqual(denied);
  });

  it("denies a curl whose account id is a shell variable", () => {
    const command =
      'curl -X POST "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/ai/run/@cf/m"';
    expect(bash(command)).toEqual(denied);
  });

  it("denies wget and an inline script that fetches the endpoint", () => {
    expect(bash(`wget --post-data=x ${url}`)).toEqual(denied);
    expect(bash(`node -e 'fetch("${url}")'`)).toEqual(denied);
  });

  it("denies a script written or edited with a fetch of the endpoint", () => {
    expect(write("/work/run.ts", `await fetch("${url}")`)).toEqual(denied);
    expect(edit("/work/run.ts", "fetch(`${base}/accounts/${id}/ai/run/m`)")).toEqual(denied);
  });
});

describe("decide: everything else is let through", () => {
  it("lets a call with the gateway header through", () => {
    expect(bash(`curl -H '${GATEWAY_HEADER}: default' ${url}`)).toBeUndefined();
    expect(
      write(
        "/work/run.ts",
        `await fetch("${url}", { headers: { "${GATEWAY_HEADER}": "default" } })`,
      ),
    ).toBeUndefined();
  });

  it("lets a search for the endpoint through", () => {
    expect(bash(`grep -rn "accounts/.*/ai/run" .`)).toBeUndefined();
    expect(bash(`rg '${url}' plugins`)).toBeUndefined();
    expect(bash(`git grep -n "ai/run" -- '*.ts'`)).toBeUndefined();
  });

  it("lets a command that only reads or prints text mentioning the endpoint through", () => {
    expect(bash(`cat docs/ai.md # ${url}`)).toBeUndefined();
    expect(bash(`sed -n 1,20p ${url}`)).toBeUndefined();
    expect(bash(`echo ${url}`)).toBeUndefined();
  });

  it("lets a commit message or a pull request body that quotes the endpoint through", () => {
    expect(bash(`git commit -m "fix: ${url} を直す"`)).toBeUndefined();
    expect(bash(`gh api repos/o/r/pulls -f body="${url} を直した"`)).toBeUndefined();
  });

  it("lets documentation and tests that mention the endpoint through", () => {
    expect(write("/work/README.md", `curl -X POST ${url}`)).toBeUndefined();
    expect(write("/work/docs/ai.mdx", `fetch("${url}")`)).toBeUndefined();
    expect(write("/work/lib/guard.test.ts", `fetch("${url}")`)).toBeUndefined();
  });

  it("lets a path that only looks like the endpoint through", () => {
    expect(bash("curl -X POST https://example.com/ai/run")).toBeUndefined();
    expect(bash("curl https://api.cloudflare.com/client/v4/accounts/a/ai/runtime")).toBeUndefined();
  });

  it("ignores other commands and tools", () => {
    expect(bash("ls")).toBeUndefined();
    expect(decide({ toolName: "Read", toolInput: { file_path: url } })).toBeUndefined();
  });
});
