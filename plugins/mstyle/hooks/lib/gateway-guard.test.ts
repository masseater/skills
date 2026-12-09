import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { GATEWAY_HEADER, REASON, gatewayGuard } from "./gateway-guard.ts";
import { denial } from "./tool-call.ts";
import type { HookOutput } from "./tool-call.ts";

/** @hime5 mstyle.hooks.lib.gateway-guard.test.url */
const url =
  "https://api.cloudflare.com/client/v4/accounts/a/ai/run/@cf/black-forest-labs/flux-2-klein-9b";

/** @hime5 mstyle.hooks.lib.gateway-guard.test.denied */
const denied = Option.some(denial(REASON));

const bash = (command: string): Option.Option<HookOutput> =>
  gatewayGuard({ toolName: "Bash", toolInput: { command } });

const write = (file: string, content: string): Option.Option<HookOutput> =>
  gatewayGuard({ toolName: "Write", toolInput: { file_path: file, content } });

describe("gatewayGuard: real REST calls without cf-aig-gateway-id are denied", () => {
  it("denies a curl of the endpoint", () => {
    expect(bash(`curl -X POST ${url}`)).toStrictEqual(denied);
    expect(bash(`cd /tmp && curl -s -X POST ${url}`)).toStrictEqual(denied);
    expect(bash(`TOKEN=x\ncurl -X POST ${url}`)).toStrictEqual(denied);
  });

  it("denies a curl whose account id is a shell variable", () => {
    const command =
      'curl -X POST "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/ai/run/@cf/m"';

    expect(bash(command)).toStrictEqual(denied);
  });

  it("denies wget and an inline script that fetches the endpoint", () => {
    expect(bash(`wget --post-data=x ${url}`)).toStrictEqual(denied);
    expect(bash(`node -e 'fetch("${url}")'`)).toStrictEqual(denied);
  });
});

describe("gatewayGuard: everything else is let through", () => {
  it("lets a call with the gateway header through", () => {
    expect(bash(`curl -H '${GATEWAY_HEADER}: default' ${url}`)).toStrictEqual(Option.none());
  });

  it("lets a search for the endpoint through", () => {
    expect(bash(`grep -rn "accounts/.*/ai/run" .`)).toStrictEqual(Option.none());
    expect(bash(`rg '${url}' plugins`)).toStrictEqual(Option.none());
    expect(bash(`git grep -n "ai/run" -- '*.ts'`)).toStrictEqual(Option.none());
  });

  it("lets a command that only reads or prints text mentioning the endpoint through", () => {
    expect(bash(`cat docs/ai.md # ${url}`)).toStrictEqual(Option.none());
    expect(bash(`sed -n 1,20p ${url}`)).toStrictEqual(Option.none());
    expect(bash(`echo ${url}`)).toStrictEqual(Option.none());
  });

  it("lets a commit message or a pull request body that quotes the endpoint through", () => {
    expect(bash(`git commit -m "fix: ${url} を直す"`)).toStrictEqual(Option.none());
    expect(bash(`gh api repos/o/r/pulls -f body="${url} を直した"`)).toStrictEqual(Option.none());
  });

  it("leaves code written to files to the lint of msch", () => {
    expect(write("/work/run.ts", `await fetch("${url}")`)).toStrictEqual(Option.none());
    expect(write("/work/README.md", `curl -X POST ${url}`)).toStrictEqual(Option.none());
  });

  it("lets a path that only looks like the endpoint through", () => {
    expect(bash("curl -X POST https://example.com/ai/run")).toStrictEqual(Option.none());
    expect(bash("curl https://api.cloudflare.com/client/v4/accounts/a/ai/runtime")).toStrictEqual(
      Option.none(),
    );
  });

  it("ignores other commands and tools", () => {
    expect(bash("ls")).toStrictEqual(Option.none());
    expect(gatewayGuard({ toolName: "Read", toolInput: { file_path: url } })).toStrictEqual(
      Option.none(),
    );
  });
});
