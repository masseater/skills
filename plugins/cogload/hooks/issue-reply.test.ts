import type { On } from "claude-code";
import { expect, test } from "claude-code/testing";
import type { Engine as TestEngine } from "claude-code/testing";

import { BODY_REQUEST } from "./issue-reply.ts";
import { awaited, runTest } from "./kit.test.support.ts";
import { Array as Arr, Effect, String as Str, pipe } from "./vendor/effect.js";

const quietSession = (on: On): void => {
  on("command.list", () => ({ value: [] }));
  on("tool.call", () => ({ result: {} }));
  on("session.messages", () => ({ value: [] }));
};

const bash = (command: string): { readonly tool: string; readonly command: string } => ({
  tool: "Bash",
  command,
});

const asksForBody = (context: readonly string[] | undefined): boolean =>
  pipe(
    context ?? [],
    Arr.some((line) => Str.includes(BODY_REQUEST)(line)),
  );

test("a reply posted with gh api asks to fold it into the issue body", (engine: TestEngine, on: On) => {
  quietSession(on);

  return runTest(
    Effect.gen(function* replied() {
      const result = yield* awaited(() =>
        engine.tool.call(bash("gh api repos/o/r/issues/368/comments -F body=@c.md --jq .html_url")),
      );

      expect(asksForBody(result.context)).toBe(true);
    }),
  );
});

test("gh issue comment, gh pr comment and the GitHub MCP comment tool count as replies", (engine: TestEngine, on: On) => {
  quietSession(on);

  return runTest(
    Effect.gen(function* otherWays() {
      const cli = yield* awaited(() => engine.tool.call(bash('gh issue comment 3 --body "more"')));

      expect(asksForBody(cli.context)).toBe(true);

      const pr = yield* awaited(() => engine.tool.call(bash('gh pr comment 5 --body "more"')));

      expect(asksForBody(pr.context)).toBe(true);

      const mcp = yield* awaited(() =>
        engine.tool.call({
          tool: "mcp__github__add_issue_comment",
          owner: "o",
          repo: "r",
          issue_number: 3,
          body: "more",
        }),
      );

      expect(asksForBody(mcp.context)).toBe(true);
    }),
  );
});

test("reading comments, editing the body, deleting a reply or opening an issue is not a reply", (engine: TestEngine, on: On) => {
  quietSession(on);

  return runTest(
    Effect.gen(function* notReplies() {
      const commands = [
        "gh api repos/o/r/issues/368/comments --jq '.[].body'",
        "gh api -X GET repos/o/r/issues/368/comments -f per_page=100",
        "gh api -X PATCH repos/o/r/issues/368 -F body=@new.md",
        "gh api -X DELETE repos/o/r/issues/comments/7",
        "gh api repos/o/r/issues -f title=t -F body=@b.md",
      ];
      const results = yield* Effect.all(
        pipe(
          commands,
          Arr.map((command) => awaited(() => engine.tool.call(bash(command)))),
        ),
        { concurrency: 1 },
      );

      expect(
        pipe(
          results,
          Arr.some((result) => asksForBody(result.context)),
        ),
      ).toBe(false);
    }),
  );
});

test("a reply that failed does not ask", (engine: TestEngine, on: On) => {
  on("command.list", () => ({ value: [] }));
  on("tool.call", () => ({ result: "HTTP 404", isError: true }));
  on("session.messages", () => ({ value: [] }));

  return runTest(
    Effect.gen(function* failed() {
      const result = yield* awaited(() =>
        engine.tool.call(bash("gh api repos/o/r/issues/1/comments -f body=x")),
      );

      expect(asksForBody(result.context)).toBe(false);
    }),
  );
});
