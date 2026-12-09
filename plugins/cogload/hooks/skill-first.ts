import { isPagePublish } from "./artifact-publish.ts";
import { commandNames, pluginName, readAtom, updateAtom } from "./engine.ts";
import type { Engine } from "./engine.ts";
import { fieldsOf } from "./tool-input.ts";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";

/** @hime5 cogload.hooks.skill-first.figure-request */
export const FIGURE_REQUEST =
  /インフォグラフィック|図示|図解|図にし|図で|図を[作描書出]|構成図|概念図|フロー図|関係図|ダイアグラム|infographic|diagram|flowchart/iu;

/** @hime5 cogload.hooks.skill-first.ui-file */
const UI_FILE = /\.(?:tsx|jsx|vue|svelte|html|css)$/u;
/** @hime5 cogload.hooks.skill-first.svg-file */
const SVG_FILE = /\.svg$/u;
/** @hime5 cogload.hooks.skill-first.slides-build */
const SLIDES_BUILD = /gitbook-slides\/scripts\/build\.ts/u;

/** @hime5 cogload.hooks.skill-first.rules */
export const RULES = [
  { skill: "stop-describing-ui", path: UI_FILE },
  { skill: "cognitive-load", path: UI_FILE },
  { skill: "infographic", path: SVG_FILE },
  { skill: "cognitive-load", path: SVG_FILE },
] as const;

/** @hime5 cogload.hooks.skill-first.figure-skill */
export const FIGURE_SKILL = "infographic";

/** @hime5 cogload.hooks.skill-first.figure-file */
export const FIGURE_FILE = /\.(?:html|svg|tsx|jsx|vue|svelte)$/u;

/** @hime5 cogload.hooks.skill-first.drawn-figure */
export const DRAWN_FIGURE = /<svg\b[\s\S]*<(?:text|marker)\b/iu;

/** @hime5 cogload.hooks.skill-first.command-rules */
export const COMMAND_RULES = [
  { skill: "slide-content", command: SLIDES_BUILD },
  { skill: "infographic", command: SLIDES_BUILD },
  { skill: "gitbook-slides", command: SLIDES_BUILD },
  { skill: "cognitive-load", command: SLIDES_BUILD },
] as const;

/** @hime5 cogload.hooks.skill-first.target */
interface Target {
  readonly filePath?: string | undefined;
  readonly command?: string | undefined;
  readonly content?: string | undefined;
  readonly publish?: boolean | undefined;
}

const matching = (value: string | undefined, pattern: RegExp): boolean =>
  pipe(
    Option.fromNullishOr(value),
    Option.exists((text) => pattern.test(text)),
  );

const isFigureAsked = (target: Target, asked: boolean): boolean =>
  asked && (target.publish === true || matching(target.filePath, FIGURE_FILE));

const requiredSkills = (target: Target, asked: boolean): readonly string[] => {
  const byPath = pipe(
    RULES,
    Arr.filter((rule) => matching(target.filePath, rule.path)),
  );
  const byCommand = pipe(
    COMMAND_RULES,
    Arr.filter((rule) => matching(target.command, rule.command)),
  );
  const isFigure = matching(target.content, DRAWN_FIGURE) || isFigureAsked(target, asked);
  const figure = Option.toArray(Option.liftPredicate(FIGURE_SKILL, () => isFigure));
  return pipe(
    [...byPath, ...byCommand],
    Arr.map((rule): string => rule.skill),
    Arr.appendAll(figure),
    Arr.dedupe,
  );
};

const nameOf = (skill: string): string => pipe(Str.split(skill, ":"), Arr.lastNonEmpty);

export const recordSkill = (skill: string): Effect.Effect<void, never, Engine> =>
  Effect.asVoid(updateAtom("skills", (list) => [...Arr.dedupe(Arr.append(list, nameOf(skill)))]));

const loadRequest = (name: string, missing: readonly string[], action: string): string => {
  const skills = pipe(
    missing,
    Arr.map((skill) => `\`${skill}\``),
    Arr.join(" and "),
  );
  return `${name}: load ${skills} with the Skill tool, follow them, then ${action} again.`;
};

const denial = Effect.fn("denial")(function* denial(target: Target, action: string) {
  const done = yield* readAtom("skills");
  const asked = yield* readAtom("figureAsked");
  const required = pipe(
    requiredSkills(target, asked),
    Arr.filter((skill) => !Arr.contains(done, skill)),
  );
  if (Arr.isReadonlyArrayEmpty(required)) {
    return Option.none<string>();
  }
  const names = yield* commandNames();
  const installed = pipe(
    names,
    Arr.map((name) => nameOf(name)),
  );
  const missing = pipe(
    required,
    Arr.filter((skill) => Arr.contains(installed, skill)),
  );
  const name = yield* pluginName();
  return pipe(
    Option.liftPredicate(missing, (skills) => Arr.isReadonlyArrayNonEmpty(skills)),
    Option.map((skills) => loadRequest(name, skills, action)),
  );
});

const figureContext = (name: string): string =>
  `${name}: the person asked for a figure. Load \`${FIGURE_SKILL}\` with the Skill tool before you design or write it. Writes and publishes are refused until you have.`;

export const figurePrompt = Effect.fn("figurePrompt")(function* figurePrompt(text: string) {
  if (!FIGURE_REQUEST.test(text)) {
    return Option.none<string>();
  }
  yield* updateAtom("figureAsked", () => true);
  const done = yield* readAtom("skills");
  if (Arr.contains(done, FIGURE_SKILL)) {
    return Option.none<string>();
  }
  const name = yield* pluginName();
  return Option.some(figureContext(name));
});

const fileAction = (verb: string, filePath: string | undefined): string =>
  `${verb} ${filePath ?? "the file"}`;

export const toolDenial = (
  tool: string,
  input: unknown,
): Effect.Effect<Option.Option<string>, never, Engine> => {
  const { file_path: filePath, new_string: edited, content, command } = fieldsOf(input);
  if (tool === "Artifact" && isPagePublish(input)) {
    return denial({ publish: true }, "publish");
  }
  if (tool === "Edit") {
    return denial({ filePath, content: edited }, fileAction("make this edit to", filePath));
  }
  if (tool === "Write") {
    return denial({ filePath, content }, fileAction("write", filePath));
  }
  if (tool === "Bash") {
    return denial({ command }, "run this command");
  }
  return Effect.succeedNone;
};
