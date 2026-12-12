import type { On } from "claude-code";
import { expect, test } from "claude-code/testing";
import type { Engine as TestEngine } from "claude-code/testing";

import { awaited, commandOf, runTest } from "./kit.test.support.js";
import { COMMAND_RULES, FIGURE_SKILL, RULES } from "./skill-first.js";
import { Array as Arr, Effect, String as Str, pipe } from "./vendor/effect.js";

const [{ skill: UI_SKILL }] = RULES;
/** @hime5 cogload.hooks.skill-first.test.ui-write */
const UI_WRITE = { tool: "Write", file_path: "/app/login.tsx", content: "" } as const;
/** @hime5 cogload.hooks.skill-first.test.page */
const PAGE = "/tmp/page.html";

const installed = (on: On, names: readonly string[]): void => {
  on("command.list", () => ({
    value: pipe(
      names,
      Arr.map((name) => commandOf(name)),
    ),
  }));
  on("tool.call", () => ({ result: {} }));
};

const loadSkill = (engine: TestEngine, skill: string): Effect.Effect<unknown> =>
  awaited(() => engine.tool.call({ tool: "Skill", skill }));

test("an edit to a UI file is refused until its skill has been loaded", (engine: TestEngine, on: On) => {
  installed(on, [`some-plugin:${UI_SKILL}`]);
  on("skill.prompt", (_host, event) => ({ text: event.text }));

  return runTest(
    Effect.gen(function* uiEdit() {
      const refused = yield* awaited(() => engine.tool.call(UI_WRITE));

      expect(refused.deny).toContain(UI_SKILL);

      yield* awaited(() =>
        engine.skill.prompt({
          skill: `some-plugin:${UI_SKILL}`,
          text: "",
          frontmatter: {},
          source: "plugin",
        }),
      );
      const allowed = yield* awaited(() => engine.tool.call(UI_WRITE));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

test("an edit to another file passes", (engine: TestEngine, on: On) => {
  installed(on, [`some-plugin:${UI_SKILL}`]);

  return runTest(
    Effect.gen(function* otherEdit() {
      const allowed = yield* awaited(() =>
        engine.tool.call({
          tool: "Edit",
          file_path: "/app/login.ts",
          old_string: "a",
          new_string: "b",
        }),
      );

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

test("an edit passes where the skill is not installed", (engine: TestEngine, on: On) => {
  installed(on, []);

  return runTest(
    Effect.gen(function* notInstalled() {
      const allowed = yield* awaited(() => engine.tool.call(UI_WRITE));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

test("a skill loaded through the Skill tool counts when skill.prompt never reaches the mod", (engine: TestEngine, on: On) => {
  installed(on, [`some-plugin:${UI_SKILL}`]);

  return runTest(
    Effect.gen(function* skillTool() {
      yield* loadSkill(engine, `some-plugin:${UI_SKILL}`);
      const allowed = yield* awaited(() => engine.tool.call(UI_WRITE));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

/** @hime5 cogload.hooks.skill-first.test.slide-skills */
const SLIDE_SKILLS = pipe(
  COMMAND_RULES,
  Arr.map((rule) => rule.skill),
  Arr.dedupe,
);
/** @hime5 cogload.hooks.skill-first.test.build */
const BUILD = "node /plugins/cogload/skills/gitbook-slides/scripts/build.ts deck out --pdf";

const missingFrom = (deny: string | undefined): readonly string[] =>
  pipe(
    SLIDE_SKILLS,
    Arr.filter((skill) => !Str.includes(skill)(deny ?? "")),
  );

test("building a slide deck is refused until the slide skills have been loaded", (engine: TestEngine, on: On) => {
  installed(
    on,
    pipe(
      SLIDE_SKILLS,
      Arr.map((skill) => `cogload:${skill}`),
    ),
  );

  return runTest(
    Effect.gen(function* slideBuild() {
      const refused = yield* awaited(() => engine.tool.call({ tool: "Bash", command: BUILD }));

      expect(missingFrom(refused.deny)).toEqual([]);

      yield* Effect.all(
        pipe(
          SLIDE_SKILLS,
          Arr.map((skill) => loadSkill(engine, `cogload:${skill}`)),
        ),
        { concurrency: 1 },
      );
      const allowed = yield* awaited(() => engine.tool.call({ tool: "Bash", command: BUILD }));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

test("other commands pass", (engine: TestEngine, on: On) => {
  installed(on, []);

  return runTest(
    Effect.gen(function* otherCommand() {
      const allowed = yield* awaited(() => engine.tool.call({ tool: "Bash", command: "ls" }));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

/** @hime5 cogload.hooks.skill-first.test.labeled */
const LABELED = '<svg viewBox="0 0 10 10"><text x="1" y="1">a</text></svg>';
/** @hime5 cogload.hooks.skill-first.test.labeled-write */
const LABELED_WRITE = { tool: "Write", file_path: "/app/notes.md", content: LABELED } as const;

test("a page that draws an SVG with labels is refused until the infographic skill has been loaded", (engine: TestEngine, on: On) => {
  installed(on, [`cogload:${FIGURE_SKILL}`]);

  return runTest(
    Effect.gen(function* labeledWrite() {
      const refused = yield* awaited(() => engine.tool.call(LABELED_WRITE));

      expect(refused.deny).toContain(FIGURE_SKILL);

      yield* loadSkill(engine, `cogload:${FIGURE_SKILL}`);
      const allowed = yield* awaited(() => engine.tool.call(LABELED_WRITE));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});

const submitting = (on: On): void => {
  on("prompt.submit", (_host, event) => ({ text: event.text, context: event.context }));
};

/** @hime5 cogload.hooks.skill-first.test.page-write */
const PAGE_WRITE = { tool: "Write", file_path: PAGE, content: "<div></div>" } as const;
/** @hime5 cogload.hooks.skill-first.test.page-publish */
const PAGE_PUBLISH = { tool: "Artifact", file_path: PAGE } as const;

test("asking for a figure refuses the page write and the publish until the infographic skill has been loaded", (engine: TestEngine, on: On) => {
  installed(on, [`cogload:${FIGURE_SKILL}`]);
  submitting(on);

  return runTest(
    Effect.gen(function* figureRequest() {
      const submitted = yield* awaited(() =>
        engine.prompt.submit({
          text: "構成をインフォグラフィックで見たい",
          wait: false,
          origin: { kind: "composer" },
        }),
      );

      expect(Arr.join(submitted.context ?? [], "")).toContain(FIGURE_SKILL);

      const write = yield* awaited(() => engine.tool.call(PAGE_WRITE));

      expect(write.deny).toContain(FIGURE_SKILL);

      const publish = yield* awaited(() => engine.tool.call(PAGE_PUBLISH));

      expect(publish.deny).toContain(FIGURE_SKILL);

      yield* loadSkill(engine, `cogload:${FIGURE_SKILL}`);
      const after = yield* awaited(() => engine.tool.call(PAGE_PUBLISH));

      expect(after.deny).toBeUndefined();
    }),
  );
});

test("a prompt without a figure request leaves page writes alone", (engine: TestEngine, on: On) => {
  installed(on, [`cogload:${FIGURE_SKILL}`]);
  submitting(on);

  return runTest(
    Effect.gen(function* plainRequest() {
      yield* awaited(() =>
        engine.prompt.submit({
          text: "ログイン画面を直して",
          wait: false,
          origin: { kind: "composer" },
        }),
      );
      const allowed = yield* awaited(() => engine.tool.call(PAGE_PUBLISH));

      expect(allowed.deny).toBeUndefined();
    }),
  );
});
