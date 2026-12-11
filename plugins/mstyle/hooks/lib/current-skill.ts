import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { shaOf } from "./invoked-skills.ts";
import type { Invoked, InvokedState } from "./invoked-skills.ts";
import { BASE_PREFIX, portable, rendered, stripGeneration } from "./skill-body.ts";

/** @hime5 mstyle.hooks.lib.current-skill.first-generation */
const FIRST_GENERATION = 1;
/** @hime5 mstyle.hooks.lib.current-skill.next */
const NEXT = 1;

/** @hime5 mstyle.hooks.lib.current-skill.context-limit */
export const CONTEXT_LIMIT = 9000;

/** @hime5 mstyle.hooks.lib.current-skill.manifest-plugin */
const ManifestPlugin = Schema.Struct({
  name: Schema.String,
  generation: Schema.optionalKey(Schema.Finite),
});
/** @hime5 mstyle.hooks.lib.current-skill.manifest */
const Manifest = Schema.Struct({ plugins: Schema.Array(ManifestPlugin) });
const decodeManifest = Schema.decodeUnknownEffect(Schema.fromJsonString(Manifest));

/** @hime5 mstyle.hooks.lib.current-skill.current */
export interface Current {
  readonly key: string;
  readonly name: string;
  readonly dir: string;
  readonly text: string;
  readonly sha: string;
}

/** @hime5 mstyle.hooks.lib.current-skill.reason */
export type Reason = "compact" | "update";

/** @hime5 mstyle.hooks.lib.current-skill.step */
export interface Step {
  readonly kind: "inject" | "ask";
  readonly reason: Reason;
  readonly skill: Current;
}

/** @hime5 mstyle.hooks.lib.current-skill.synced-path */
interface SyncedPath {
  readonly account: string;
  readonly plugin: string;
  readonly rest: string;
}

export const folderOf = (plugin: string, generation: number): string => {
  if (generation > FIRST_GENERATION) {
    return `${plugin}~g${generation}`;
  }
  return plugin;
};

/** @hime5 mstyle.hooks.lib.current-skill.start-index */
const START_INDEX = 0;
/** @hime5 mstyle.hooks.lib.current-skill.step-value */
const STEP = 1;
/** @hime5 mstyle.hooks.lib.current-skill.synced-offset */
const SYNCED_OFFSET = 1;
/** @hime5 mstyle.hooks.lib.current-skill.account-offset */
const ACCOUNT_OFFSET = 2;
/** @hime5 mstyle.hooks.lib.current-skill.folder-offset */
const FOLDER_OFFSET = 3;
/** @hime5 mstyle.hooks.lib.current-skill.rest-offset */
const REST_OFFSET = 4;

const syncedPathAt = (segments: readonly string[], index: number): Option.Option<SyncedPath> => {
  if (segments[index] !== "plugins" || segments[index + SYNCED_OFFSET] !== "synced") {
    return Option.none();
  }
  const accountSegment = Option.filter(Arr.get(segments, index + ACCOUNT_OFFSET), Str.isNonEmpty);
  const folder = Option.filter(Arr.get(segments, index + FOLDER_OFFSET), Str.isNonEmpty);
  if (Option.isNone(accountSegment) || Option.isNone(folder)) {
    return Option.none();
  }
  const account = Arr.join(segments.slice(START_INDEX, index + FOLDER_OFFSET), "/");
  const rest = Arr.join(segments.slice(index + REST_OFFSET), "/");
  return Option.liftPredicate(
    { account, plugin: stripGeneration(folder.value), rest },
    () => Str.isNonEmpty(account) && Str.isNonEmpty(rest),
  );
};

const syncedPath = (dir: string): Option.Option<SyncedPath> => {
  const segments = Str.split("/")(dir);
  for (let index = STEP; index + REST_OFFSET < segments.length; index += STEP) {
    const matched = syncedPathAt(segments, index);
    if (Option.isSome(matched)) {
      return matched;
    }
  }
  return Option.none();
};

const generationOf = Effect.fn("generationOf")(function* generationOf(synced: SyncedPath) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const manifest = yield* fs
    .readFileString(path.join(synced.account, "manifest.json"))
    .pipe(Effect.flatMap(decodeManifest), Effect.option);
  return pipe(
    manifest,
    Option.flatMap(({ plugins }) =>
      Arr.findFirst(plugins, (entry) => entry.name === synced.plugin),
    ),
    Option.map((entry) => entry.generation ?? FIRST_GENERATION),
  );
});

/** @internal */
export const currentDir = Effect.fn("currentDir")(function* currentDir(dir: string) {
  const path = yield* Path.Path;
  const synced = syncedPath(dir);
  if (Option.isNone(synced)) {
    return dir;
  }
  const generation = yield* generationOf(synced.value);
  return Option.match(generation, {
    onNone: () => dir,
    onSome: (found) =>
      path.join(synced.value.account, folderOf(synced.value.plugin, found), synced.value.rest),
  });
});

const currentOf = Effect.fn("currentOf")(function* currentOf(key: string, entry: Invoked) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const dir = yield* currentDir(entry.dir);
  const file = yield* fs.readFileString(path.join(dir, "SKILL.md")).pipe(Effect.option);
  if (Option.isNone(file)) {
    return Option.none<Current>();
  }
  const text = rendered(file.value, dir);
  const sha = yield* shaOf(portable(text, dir));
  return Option.some<Current>({ key, name: entry.name, dir, text, sha });
});

const byRecent = Order.mapInput(
  Order.flip(Order.Number),
  ([, entry]: readonly [string, Invoked]) => entry.order,
);

const isStale = (state: InvokedState, skill: Current): boolean =>
  Option.exists(
    Rec.get(state.skills, skill.key),
    (entry) => entry.delivered !== skill.sha && entry.asked !== skill.sha,
  );

/** @internal */
export const staleSkills = Effect.fn("staleSkills")(function* staleSkills(state: InvokedState) {
  const entries = Arr.sortWith(Rec.toEntries(state.skills), (entry) => entry, byRecent);
  const found = yield* Effect.forEach(entries, ([key, entry]) => currentOf(key, entry), {
    concurrency: 1,
  });
  return Arr.filter(Arr.getSomes(found), (skill) => isStale(state, skill));
});

export const blockOf = (skill: Current): string =>
  `<skill-refresh name="${skill.name}" sha="${skill.sha}">\n${BASE_PREFIX}${skill.dir}\n\n${skill.text}\n</skill-refresh>`;

const reasonOf = (state: InvokedState, skill: Current): Reason => {
  const delivered = pipe(
    Rec.get(state.skills, skill.key),
    Option.flatMap((entry) => Option.fromUndefinedOr(entry.delivered)),
  );
  if (Option.isNone(delivered)) {
    return "compact";
  }
  return "update";
};

/** @hime5 mstyle.hooks.lib.current-skill.planned */
interface Planned {
  readonly room: number;
  readonly steps: readonly Step[];
}

const planned =
  (state: InvokedState, limit: number) =>
  (before: Planned, skill: Current): Planned => {
    const size = blockOf(skill).length;
    const reason = reasonOf(state, skill);
    if (size > limit) {
      return { room: before.room, steps: [...before.steps, { kind: "ask", reason, skill }] };
    }
    if (size > before.room) {
      return before;
    }
    return {
      room: before.room - size,
      steps: [...before.steps, { kind: "inject", reason, skill }],
    };
  };

export const planSteps = (
  state: InvokedState,
  stale: readonly Current[],
  limit: number,
): readonly Step[] => {
  const empty: Planned = { room: limit, steps: [] };
  return Arr.reduce(stale, empty, planned(state, limit)).steps;
};

const afterStep = (state: InvokedState, step: Step): InvokedState =>
  pipe(
    Rec.get(state.skills, step.skill.key),
    Option.match({
      onNone: () => state,
      onSome: (entry): InvokedState => {
        if (step.kind === "ask") {
          return {
            ...state,
            skills: Rec.set(state.skills, step.skill.key, { ...entry, asked: step.skill.sha }),
          };
        }
        const order = state.order + NEXT;
        const next: Invoked = { ...entry, dir: step.skill.dir, delivered: step.skill.sha, order };
        return { ...state, order, skills: Rec.set(state.skills, step.skill.key, next) };
      },
    }),
  );

export const afterSteps = (state: InvokedState, steps: readonly Step[]): InvokedState =>
  Arr.reduce(steps, state, afterStep);

/** @hime5 mstyle.hooks.lib.current-skill.preface */
const PREFACE =
  "このセッションで呼び出した skill の最新の本文を載せる（compact で会話から消えたか、呼び出し後に更新された分）。以前の記憶と食い違う箇所はこちらに従うこと。";

const askLine = (names: readonly string[]): string => {
  const listed = pipe(
    names,
    Arr.map((name) => `\`${name}\``),
    Arr.join(", "),
  );
  return `次の skill は更新後の本文が長すぎてここに入らないため、Skill ツールで呼び直して最新の本文を読むこと: ${listed}`;
};

const injectedPart = (steps: readonly Step[]): readonly string[] => {
  const blocks = pipe(
    steps,
    Arr.filter((step) => step.kind === "inject"),
    Arr.map((step) => blockOf(step.skill)),
  );
  if (Arr.isReadonlyArrayEmpty(blocks)) {
    return [];
  }
  return [PREFACE, ...blocks];
};

const askedPart = (steps: readonly Step[]): readonly string[] => {
  const names = pipe(
    steps,
    Arr.filter((step) => step.kind === "ask"),
    Arr.map((step) => step.skill.name),
  );
  if (Arr.isReadonlyArrayEmpty(names)) {
    return [];
  }
  return [askLine(names)];
};

export const contextOf = (steps: readonly Step[]): Option.Option<string> =>
  Option.liftPredicate(
    Arr.join([...injectedPart(steps), ...askedPart(steps)], "\n\n"),
    Str.isNonEmpty,
  );
