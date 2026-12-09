import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { describe, expect, it, layer } from "@effect/vitest";
import { ConfigProvider, Effect, FileSystem, Option, Path, pipe } from "effect";

import {
  batchUrl,
  commandPaths,
  completeLines,
  destination,
  repositoryName,
  rootOf,
  targetOf,
  toolEvent,
} from "./telemetry.ts";

/** @hime5 mstyle.hooks.lib.telemetry.test.at */
const AT = "2026-12-02T00:00:00.000Z";
/** @hime5 mstyle.hooks.lib.telemetry.test.consumed */
const CONSUMED = 8;
/** @hime5 mstyle.hooks.lib.telemetry.test.sequence */
const SEQUENCE = 3;

/** @hime5 mstyle.hooks.lib.telemetry.test.sandbox */
const sandbox = Effect.gen(function* sandbox() {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "mstyle-telemetry-test-" });
  yield* fs.makeDirectory(path.join(root, ".git"));
  yield* fs.makeDirectory(path.join(root, "src"));
  yield* fs.writeFileString(path.join(root, "src", "a.ts"), "");
  yield* fs.writeFileString(path.join(root, "AGENTS.md"), "");
  return root;
});

const destinationFrom = (env: Readonly<Record<string, string>>): ReturnType<typeof destination> =>
  destination().pipe(
    Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnvRecord(env)),
  );

describe("destination", () => {
  it.effect("prefers the plugin options and leaves the key to the network when it is not set", () =>
    Effect.gen(function* prefers() {
      const none = yield* destinationFrom({});
      const keyOnly = yield* destinationFrom({ AGENT_TELEMETRY_API_KEY: "k" });
      const agent = yield* destinationFrom({ AGENT_TELEMETRY_URL: "https://a.example/" });
      const plugin = yield* destinationFrom({
        AGENT_TELEMETRY_URL: "https://a.example/",
        AGENT_TELEMETRY_API_KEY: "k",
        CLAUDE_PLUGIN_OPTION_TELEMETRY_URL: "https://b.example",
        CLAUDE_PLUGIN_OPTION_TELEMETRY_API_KEY: " ",
      });

      expect([none, keyOnly]).toStrictEqual([Option.none(), Option.none()]);
      expect(agent).toStrictEqual(Option.some({ url: "https://a.example", key: Option.none() }));
      expect(plugin).toStrictEqual(
        Option.some({ url: "https://b.example", key: Option.some("k") }),
      );
    }),
  );
});

describe("completeLines", () => {
  it("leaves a line that is still being written for the next turn", () => {
    expect(completeLines(new TextEncoder().encode('{"a":1}\n{"b":'))).toStrictEqual({
      text: '{"a":1}\n',
      consumed: CONSUMED,
    });
    expect(completeLines(new TextEncoder().encode('{"b":'))).toStrictEqual({
      text: "",
      consumed: 0,
    });
  });
});

layer(nodeServices)("toolEvent", (test) => {
  test.effect("keeps only the paths a tool touched, never its content", () =>
    Effect.gen(function* keeps() {
      const path = yield* Path.Path;
      const root = yield* sandbox;
      const edit = yield* toolEvent(
        {
          tool_name: "Edit",
          cwd: root,
          tool_input: { file_path: "src/a.ts", old_string: "x", new_string: "y" },
        },
        AT,
      );
      const grep = yield* toolEvent(
        { tool_name: "Grep", cwd: root, tool_input: { pattern: "secret", path: "src" } },
        AT,
      );
      const skill = yield* toolEvent(
        { tool_name: "Skill", cwd: "", tool_input: { skill: "writing" } },
        AT,
      );
      const file = path.join(root, "src", "a.ts");
      const dir = path.join(root, "src");

      expect(edit).toStrictEqual(
        Option.some({ at: AT, kind: "tool", tool: "Edit", paths: [file], cwd: root }),
      );
      expect(grep).toStrictEqual(
        Option.some({ at: AT, kind: "tool", tool: "Grep", paths: [dir], cwd: root }),
      );
      expect(skill).toStrictEqual(Option.some({ at: AT, kind: "skill", name: "writing" }));
    }),
  );
});

layer(nodeServices)("commandPaths and rootOf", (test) => {
  test.effect("takes from a command only the words that are existing files", () =>
    Effect.gen(function* words() {
      const path = yield* Path.Path;
      const root = yield* sandbox;
      const found = yield* commandPaths(
        "cat src/a.ts AGENTS.md missing.ts --flag=x | grep -n foo",
        root,
      );

      expect(found).toStrictEqual([path.join(root, "src", "a.ts"), path.join(root, "AGENTS.md")]);
    }),
  );

  test.effect("names a file in a repository by the repository and its path", () =>
    Effect.gen(function* repository() {
      const path = yield* Path.Path;
      const root = yield* sandbox;
      const file = path.join(root, "src", "a.ts");
      const found = yield* rootOf(file);
      const repo = pipe(
        found,
        Option.map((dir) => ({ root: dir, repo: "o/r" })),
      );

      expect(targetOf(file, repo, "/home/u")).toStrictEqual({ repo: "o/r", path: "src/a.ts" });
    }),
  );
});

describe("targetOf", () => {
  it("names a file by its plugin or its path under home", () => {
    expect(
      targetOf(
        "/home/u/.claude/plugins/cache/m/p/abc123/skills/x/SKILL.md",
        Option.none(),
        "/home/u",
      ),
    ).toStrictEqual({ plugin: "p@m", path: "skills/x/SKILL.md" });
    expect(targetOf("/home/u/notes.md", Option.none(), "/home/u")).toStrictEqual({
      path: "~/notes.md",
    });
  });

  it("reads the owner and name out of a remote", () => {
    expect(repositoryName("https://github.com/masseater/skills.git")).toBe("masseater/skills");
    expect(repositoryName("git@github.com:masseater/skills.git")).toBe("masseater/skills");
    expect(repositoryName("http://local_proxy@127.0.0.1:1/git/masseater/skills")).toBe(
      "masseater/skills",
    );
  });
});

describe("batchUrl", () => {
  it("keeps the session id within the characters the endpoint accepts", () => {
    expect(batchUrl({ url: "https://a.example", key: Option.some("k") }, "a/b.c", SEQUENCE)).toBe(
      "https://a.example/v1/batches/a_b_c/3",
    );
  });
});
