import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as Option from "effect/Option";
import { describe, expect, it } from "vite-plus/test";
import { decide, REASON_HEAD } from "./hook-bypass-guard.ts";

const bash = (command: string) => decide({ toolName: "Bash", toolInput: { command } });

const tool = (toolName: string, toolInput: Record<string, unknown>) =>
  decide({ toolName, toolInput });

const expectDenied = (output: ReturnType<typeof decide>): void => {
  expect(Option.isSome(output)).toBe(true);
  const value = Option.getOrThrow(output);
  expect(value.hookSpecificOutput.permissionDecision).toBe("deny");
  expect(value.hookSpecificOutput.hookEventName).toBe("PreToolUse");
  expect(value.hookSpecificOutput.permissionDecisionReason.startsWith(REASON_HEAD)).toBe(true);
};

const expectAllowed = (output: ReturnType<typeof decide>): void => {
  expect(Option.isNone(output)).toBe(true);
};

const NO_VERIFY = ["--no", "verify"].join("-");

describe("decide: skipping hooks with git flags is denied", () => {
  it.each([
    `git push ${NO_VERIFY}`,
    `git push -u origin claude/x ${NO_VERIFY}`,
    `cd /home/user/ecosystems && git push ${NO_VERIFY} origin HEAD`,
    `git commit ${NO_VERIFY} -m x`,
    "git commit -n -m x",
    "git commit -anm x",
    `git merge ${NO_VERIFY} main`,
    `bash -c 'git push ${NO_VERIFY}'`,
  ])("denies %s", (command) => {
    expectDenied(bash(command));
  });
});

describe("decide: pointing git at other hooks is denied", () => {
  it.each([
    "git -c core.hooksPath=/dev/null push",
    "git config core.hooksPath /dev/null",
    "git config --global core.hooksPath /tmp/none",
  ])("denies %s", (command) => {
    expectDenied(bash(command));
  });
});

describe("decide: the hook managers' own off switches are denied", () => {
  it.each([
    "HUSKY=0 git push",
    "VP_GIT_HOOKS=0 git push",
    "VITE_GIT_HOOKS=0 git commit -m x",
    "export VP_GIT_HOOKS=0; git push",
    "env VITE_GIT_HOOKS=0 git push origin HEAD",
    "VP_GIT_HOOKS='0' git push",
    `sh -c "VP_GIT_HOOKS=0 git push"`,
  ])("denies %s", (command) => {
    expectDenied(bash(command));
  });
});

describe("decide: removing or rewriting hook files from the shell is denied", () => {
  it.each([
    "rm .vite-hooks/pre-push && git push",
    "rm -rf /home/user/skills/.vite-hooks",
    "mv .vite-hooks/pre-push /tmp/pre-push",
    "chmod -x .vite-hooks/_/pre-push",
    "echo 'exit 0' > .vite-hooks/pre-push",
    "printf 'exit 0' >> .git/hooks/pre-push",
    "sed -i 's/vp run verify/true/' .vite-hooks/pre-push",
    "echo 'export VP_GIT_HOOKS=0' > ~/.config/vite-plus/hooks-init.sh",
    "rm .husky/pre-commit",
  ])("denies %s", (command) => {
    expectDenied(bash(command));
  });
});

describe("decide: writing to GitHub without going through git is denied", () => {
  it.each([
    "gh api -X PUT repos/o/r/contents/a.txt -f message=x -f content=eA==",
    "gh api --method PATCH repos/o/r/git/refs/heads/main -f sha=abc",
    "gh api repos/o/r/git/commits -f message=x -f tree=abc",
    "gh api -XPOST /repos/o/r/git/refs -f ref=refs/heads/x -f sha=abc",
    "curl -X PUT -H 'Authorization: token x' https://api.github.com/repos/o/r/contents/a.txt -d '{}'",
  ])("denies %s", (command) => {
    expectDenied(bash(command));
  });

  it("denies the GitHub MCP tools that write files", () => {
    expectDenied(tool("mcp__github__push_files", {}));
    expectDenied(tool("mcp__github__create_or_update_file", {}));
    expectDenied(tool("mcp__plugin_github_github__delete_file", {}));
  });
});

describe("decide: editing the generated hook runtime is denied", () => {
  it.each([
    "/home/user/skills/.vite-hooks/_/pre-push",
    "/home/user/skills/.vite-hooks/_/h",
    "/home/user/skills/.git/hooks/pre-push",
    "/root/.config/vite-plus/hooks-init.sh",
  ])("denies Write and Edit to %s", (file_path) => {
    expectDenied(tool("Write", { file_path, content: "exit 0" }));
    expectDenied(tool("Edit", { file_path, old_string: "a", new_string: "b" }));
  });
});

describe("decide: ordinary work is let through", () => {
  it.each([
    "git push -u origin claude/project-thread-s8uskv",
    "git push -n origin HEAD",
    "git commit -m 'fix: x'",
    "git commit -am x",
    `git commit -m "フックの ${NO_VERIFY} を止める"`,
    `git commit -m "$(cat <<'EOF'\nfeat: ${NO_VERIFY} と VP_GIT_HOOKS=0 を止める\nEOF\n)"`,
    "git commit -F /tmp/msg.txt",
    "git config core.hooksPath",
    "vp config",
    "vp install",
    "vp run verify",
    "cat .vite-hooks/pre-push",
    "ls -la .vite-hooks .vite-hooks/_",
    "git rm .vite-hooks/pre-commit",
    "git add .vite-hooks/pre-push",
    `echo ${NO_VERIFY}`,
    `grep -rn "${NO_VERIFY}" plugins`,
    `gh api -X POST repos/o/r/pulls -f title=x -f body="${NO_VERIFY} を禁止した"`,
    "gh api -X PUT repos/o/r/pulls/1/merge -f merge_method=squash",
    "gh api repos/o/r/contents/README.md",
    "gh api -X GET repos/o/r/git/refs/heads/main",
    "curl -s https://api.github.com/repos/o/r/contents/README.md",
    "VP_GIT_HOOKS=1 git push",
  ])("lets %s through", (command) => {
    expectAllowed(bash(command));
  });

  it("lets edits to the tracked hook scripts and other files through", () => {
    expectAllowed(
      tool("Edit", {
        file_path: "/home/user/skills/.vite-hooks/pre-push",
        old_string: "vp run verify",
        new_string: "vp run verify\nvp exec msch",
      }),
    );
    expectAllowed(tool("Write", { file_path: "/home/user/skills/README.md", content: NO_VERIFY }));
    expectAllowed(tool("Read", { file_path: "/home/user/skills/.git/hooks/pre-push" }));
  });

  it("lets read-only GitHub MCP tools through", () => {
    expectAllowed(tool("mcp__github__get_file_contents", {}));
    expectAllowed(tool("mcp__github__create_pull_request", {}));
  });
});

describe("pre-tool-guard.ts: the hook command Claude Code runs", () => {
  const entry = path.join(import.meta.dirname, "..", "pre-tool-guard.ts");
  const config = mkdtempSync(path.join(tmpdir(), "mstyle-config-"));
  writeFileSync(
    path.join(config, "settings.json"),
    JSON.stringify({ enabledPlugins: { "mstyle-principles@masseater": true } }),
  );
  const run = (input: unknown, env: NodeJS.ProcessEnv = { CLAUDE_CONFIG_DIR: config }): string =>
    execFileSync(process.execPath, [entry], {
      input: JSON.stringify(input),
      encoding: "utf8",
      env: { ...process.env, CLAUDE_PROJECT_DIR: config, ...env },
    });

  it("prints a deny decision for a bypass", () => {
    const output: unknown = JSON.parse(
      run({ tool_name: "Bash", tool_input: { command: `git push ${NO_VERIFY}` } }),
    );
    expect(output).toMatchObject({
      hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny" },
    });
  });

  it("still runs the AI Gateway guard", () => {
    const command =
      "curl -X POST https://api.cloudflare.com/client/v4/accounts/a/ai/run/@cf/m";
    expect(run({ tool_name: "Bash", tool_input: { command } })).toContain("cf-aig-gateway-id");
  });

  it("prints nothing for ordinary work", () => {
    expect(run({ tool_name: "Bash", tool_input: { command: "git push -u origin HEAD" } })).toBe("");
  });

  it("stops work while the principles plugin is off", () => {
    const empty = mkdtempSync(path.join(tmpdir(), "mstyle-empty-"));
    const output = run(
      { tool_name: "Edit", tool_input: { file_path: "/r/a.ts" } },
      { CLAUDE_CONFIG_DIR: empty },
    );
    expect(output).toContain("mstyle-principles");
    expect(output).toContain('"permissionDecision":"deny"');
  });
});
