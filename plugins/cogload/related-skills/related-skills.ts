import { addContext, defineHook, runHookWithServices } from "@r_masseater/agent-effect-plugins";
import type { InputOf } from "@r_masseater/agent-effect-plugins";
import { Array as Arr, Clock, Effect, Option, Schema, String as Str, pipe } from "effect";
import { Digest } from "effect/crypto";

import type { Hit, Listed, Query, RelatedInput, SessionView, Keyed } from "./lib/index.ts";
import {
  findSkills,
  listedName,
  matchListing,
  skillRoots,
  startIndexing,
  readShown,
  recordShown,
  stateDirectory,
  RelatedInputSchema,
  contextOf,
  isQueriedFile,
  pick,
  queryOf,
  readSessionFile,
  keyed,
  missing,
  pickSemantic,
  readVectors,
} from "./lib/index.ts";

/** @hime5 cogload.related-skills.related-skills.query-timeout-millis */
const QUERY_TIMEOUT_MILLIS = 3000;
/** @hime5 cogload.related-skills.related-skills.none */
const NONE = 0;

const taggedError = Schema.TaggedError;

class ModelServerFailed extends taggedError<ModelServerFailed, { readonly brand: unique symbol }>()(
  "ModelServerFailed",
  { reason: Schema.String },
) {}

const fromServer = <Value>(run: () => Promise<Value>): Effect.Effect<Value, ModelServerFailed> =>
  Effect.tryPromise({
    try: run,
    catch: (cause) => ModelServerFailed.make({ reason: String(cause) }),
  });

/** @hime5 cogload.related-skills.related-skills.search */
interface Search {
  readonly skills: readonly Listed[];
  readonly keyed: readonly Keyed<Listed>[];
  readonly query: Query;
  readonly directory: string;
  readonly skip: (skill: Listed) => boolean;
}

type Vectors = Effect.Success<ReturnType<typeof readVectors>>;

const readyFor = (search: Search, vectors: Vectors): boolean =>
  search.query.trigger === "prompt" &&
  vectors.size > NONE &&
  Arr.isReadonlyArrayEmpty(missing(search.keyed, vectors));

const semantic = Effect.fn("semantic")(function* semantic(search: Search) {
  const vectors = yield* readVectors(search.directory);
  if (!readyFor(search, vectors)) {
    return Option.none<readonly Hit<Listed>[]>();
  }
  const server = yield* fromServer(() => import("@r_masseater/masseater-utils/model-server"));
  const state = yield* fromServer(() => server.status({}));
  if (!state.running) {
    return Option.none<readonly Hit<Listed>[]>();
  }
  const embedded = yield* fromServer(() =>
    server.embed({
      texts: [server.asQuery(search.query.text)],
      timeoutMillis: QUERY_TIMEOUT_MILLIS,
    }),
  );
  return pipe(
    Arr.head(embedded),
    Option.map((vector) => pickSemantic(search.keyed, vectors, { vector, skip: search.skip })),
  );
});

const listedSkills = Effect.fn("listedSkills")(function* listedSkills(
  cwd: string,
  view: SessionView,
) {
  const roots = yield* skillRoots(cwd);
  const all = yield* findSkills(roots);
  const found = pipe(
    all,
    Arr.filter((skill) => skill.invocable),
  );
  if (Arr.isReadonlyArrayNonEmpty(view.listed)) {
    return matchListing(found, view.listed);
  }
  return pipe(
    found,
    Arr.map((skill): Listed => ({ ...skill, listed: listedName(skill) })),
  );
});

const hitsFor = Effect.fn("hitsFor")(function* hitsFor(search: Search) {
  const found = yield* semantic(search).pipe(Effect.orElseSucceed(() => Option.none()));
  return Option.getOrElse(found, () => pick(search.skills, search.query, search.skip));
});

const orDefault = (value: string, fallback: string): string =>
  pipe(
    Option.liftPredicate(value, Str.isNonEmpty),
    Option.getOrElse(() => fallback),
  );

/** @hime5 cogload.related-skills.related-skills.session-state */
interface SessionState {
  readonly cwd: string;
  readonly directory: string;
  readonly session: string;
  readonly view: SessionView;
  readonly skills: readonly Listed[];
  readonly keyed: readonly Keyed<Listed>[];
  readonly shown: ReadonlySet<string>;
}

const sessionOf = Effect.fn("sessionOf")(function* sessionOf(input: RelatedInput) {
  const cwd = orDefault(input.cwd, process.cwd());
  const directory = yield* stateDirectory();
  const session = orDefault(input.session_id, "unknown");
  const view = yield* readSessionFile(input.transcript_path);
  const skills = yield* listedSkills(cwd, view);
  const shown = yield* readShown(directory, session);
  const keyedSkills = yield* keyed(skills);
  return {
    cwd,
    directory,
    session,
    view,
    skills,
    keyed: keyedSkills,
    shown,
  } satisfies SessionState;
});

const indexMissing = Effect.fn("indexMissing")(function* indexMissing(
  state: SessionState,
  query: Query,
) {
  const vectors = yield* readVectors(state.directory);
  const stale = Arr.isReadonlyArrayNonEmpty(missing(state.keyed, vectors));
  if (query.trigger !== "prompt" || !stale) {
    return;
  }
  const now = yield* Clock.currentTimeMillis;
  yield* startIndexing(state.directory, state.cwd, now);
});

const suggested = Effect.fn("suggested")(function* suggested(input: RelatedInput, query: Query) {
  const state = yield* sessionOf(input);
  yield* indexMissing(state, query);
  const skip = (skill: Listed): boolean =>
    isQueriedFile(query, skill) ||
    state.shown.has(skill.listed) ||
    state.view.used.has(skill.listed) ||
    state.view.used.has(skill.name);
  const hits = yield* hitsFor({
    skills: state.skills,
    keyed: state.keyed,
    query,
    directory: state.directory,
    skip,
  });
  if (Arr.isReadonlyArrayEmpty(hits)) {
    return Option.none<string>();
  }
  const names = pipe(
    hits,
    Arr.map((hit) => hit.item.listed),
  );
  yield* recordShown(state.directory, state.session, new Set([...state.shown, ...names]));
  return Option.some(contextOf(hits, state.view.described));
});

/** @hime5 cogload.related-skills.related-skills.on */
const ON = {
  SessionStart: {},
  UserPromptSubmit: {},
  PostToolUse: { matcher: "^(Read|Edit|Write|MultiEdit|NotebookEdit)$" },
} as const;

const decodeRelated = Schema.decodeUnknownEffect(RelatedInputSchema);

const answer = Effect.fn("answer")(function* answer(hook: InputOf<typeof ON>) {
  const input = yield* decodeRelated(hook);
  if (hook.hook_event_name === "SessionStart") {
    const directory = yield* stateDirectory();
    const now = yield* Clock.currentTimeMillis;
    yield* startIndexing(directory, orDefault(input.cwd, process.cwd()), now);
    return {};
  }
  const context = yield* Option.match(queryOf(input), {
    onNone: () => Effect.succeed(Option.none<string>()),
    onSome: (query) => suggested(input, query),
  });
  return Option.match(context, {
    onNone: () => ({}),
    onSome: (text) => addContext(hook.hook_event_name, text),
  });
});

/**
 * @hime5 cogload.related-skills.related-skills.related-skills-hook
 * @internal
 */
export const relatedSkillsHook = defineHook({
  entry: import.meta.url,
  on: ON,
  timeout: 10,
  run: (input) => answer(input).pipe(Effect.orElseSucceed(() => ({}))),
});

if (import.meta.main) {
  runHookWithServices(relatedSkillsHook, {
    serviceName: "cogload",
    services: Digest.layerWebCrypto,
  });
}
