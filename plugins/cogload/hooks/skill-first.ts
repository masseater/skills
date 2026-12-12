import { isPagePublish } from "./artifact-publish.js";
import { commandNames, pluginName, readAtom, updateAtom } from "./engine.js";
import type { Engine } from "./engine.js";
import { fieldsOf } from "./tool-input.js";
import { Array as Arr, Effect, Option, String as Str, pipe } from "./vendor/effect.js";
import { parseFragment } from "./vendor/parse5.js";

/** @hime5 cogload.hooks.skill-first.figure-keywords */
const FIGURE_KEYWORDS: readonly string[] = [
  "インフォグラフィック",
  "図示",
  "図解",
  "図にし",
  "図で",
  "図を作",
  "図を描",
  "図を書",
  "図を出",
  "構成図",
  "概念図",
  "フロー図",
  "関係図",
  "ダイアグラム",
  "infographic",
  "diagram",
  "flowchart",
];

/** @hime5 cogload.hooks.skill-first.ui-extensions */
const UI_EXTENSIONS: ReadonlySet<string> = new Set([
  ".tsx",
  ".jsx",
  ".vue",
  ".svelte",
  ".html",
  ".css",
]);
/** @hime5 cogload.hooks.skill-first.svg-extensions */
const SVG_EXTENSIONS: ReadonlySet<string> = new Set([".svg"]);
/** @hime5 cogload.hooks.skill-first.figure-extensions */
const FIGURE_EXTENSIONS: ReadonlySet<string> = new Set([
  ".html",
  ".svg",
  ".tsx",
  ".jsx",
  ".vue",
  ".svelte",
]);
/** @hime5 cogload.hooks.skill-first.slides-build */
const SLIDES_BUILD = "gitbook-slides/scripts/build.ts";
/** @hime5 cogload.hooks.skill-first.first-index */
const FIRST_INDEX = 0;

const extensionOf = (filePath: string): string => {
  const base = pipe(filePath, Str.replaceAll("\\", "/"), Str.split("/"), Arr.lastNonEmpty);
  return pipe(
    Str.lastIndexOf(".")(base),
    Option.filter((index) => index > FIRST_INDEX),
    Option.map((index) => Str.slice(index)(base)),
    Option.getOrElse(() => ""),
  );
};

const hasExtension =
  (extensions: ReadonlySet<string>) =>
  (filePath: string): boolean =>
    extensions.has(extensionOf(filePath));

const isUiFile = hasExtension(UI_EXTENSIONS);
const isSvgFile = hasExtension(SVG_EXTENSIONS);
const isFigureFile = hasExtension(FIGURE_EXTENSIONS);

const isSlidesBuildCommand = (command: string): boolean => Str.includes(SLIDES_BUILD)(command);

const isTaggedNode = (
  child: unknown,
): child is { readonly tagName: unknown; readonly childNodes?: unknown } =>
  typeof child === "object" && child !== null && "tagName" in child;

const isLabelTag = (tag: string): boolean => tag === "text" || tag === "marker";

const nodeHasSvgLabel = (
  child: unknown,
  insideSvg: boolean,
  recurse: (nodes: readonly unknown[], inSvg: boolean) => boolean,
): boolean => {
  if (!isTaggedNode(child)) {
    return false;
  }
  const tag = Str.toLowerCase(String(child.tagName));
  if (insideSvg && isLabelTag(tag)) {
    return true;
  }
  return Arr.isArray(child.childNodes) && recurse(child.childNodes, insideSvg || tag === "svg");
};

const hasSvgLabel = (nodes: readonly unknown[], insideSvg: boolean): boolean =>
  pipe(
    nodes,
    Arr.some((child) => nodeHasSvgLabel(child, insideSvg, hasSvgLabel)),
  );

const hasSvgFigureElement = (content: string): boolean => {
  if (!Str.includes("<svg")(Str.toLowerCase(content))) {
    return false;
  }
  const fragment = parseFragment(content);
  return Arr.isArray(fragment.childNodes) && hasSvgLabel(fragment.childNodes, false);
};

/** @hime5 cogload.hooks.skill-first.rules */
export const RULES = [
  { skill: "stop-describing-ui", matches: isUiFile },
  { skill: "cognitive-load", matches: isUiFile },
  { skill: "infographic", matches: isSvgFile },
  { skill: "cognitive-load", matches: isSvgFile },
] as const;

/** @hime5 cogload.hooks.skill-first.figure-skill */
export const FIGURE_SKILL = "infographic";

/** @hime5 cogload.hooks.skill-first.command-rules */
export const COMMAND_RULES = [
  { skill: "slide-content", matches: isSlidesBuildCommand },
  { skill: "infographic", matches: isSlidesBuildCommand },
  { skill: "gitbook-slides", matches: isSlidesBuildCommand },
  { skill: "cognitive-load", matches: isSlidesBuildCommand },
] as const;

/** @hime5 cogload.hooks.skill-first.target */
interface Target {
  readonly filePath?: string | undefined;
  readonly command?: string | undefined;
  readonly content?: string | undefined;
  readonly publish?: boolean | undefined;
}

const matching = (value: string | undefined, predicate: (text: string) => boolean): boolean =>
  pipe(Option.fromNullishOr(value), Option.exists(predicate));

const isFigureAsked = (target: Target, asked: boolean): boolean =>
  asked && (target.publish === true || matching(target.filePath, isFigureFile));

const requiredSkills = (target: Target, asked: boolean): readonly string[] => {
  const byPath = pipe(
    RULES,
    Arr.filter((rule) => matching(target.filePath, rule.matches)),
  );
  const byCommand = pipe(
    COMMAND_RULES,
    Arr.filter((rule) => matching(target.command, rule.matches)),
  );
  const isFigure = matching(target.content, hasSvgFigureElement) || isFigureAsked(target, asked);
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

const isFigureRequest = (text: string): boolean => {
  const lower = Str.toLowerCase(text);
  return pipe(
    FIGURE_KEYWORDS,
    Arr.some((keyword) => Str.includes(keyword)(lower)),
  );
};

export const figurePrompt = Effect.fn("figurePrompt")(function* figurePrompt(text: string) {
  if (!isFigureRequest(text)) {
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
