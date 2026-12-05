import {
  readHookInput,
  runHookWith,
  writeHookOutput,
} from "@r_masseater/masseater-utils/plugin-kit";
import { Array as Arr, Clock, Effect, Option, Schema, String as Str, pipe } from "effect";
import { Digest } from "effect/crypto";

import type { Hit } from "./lib/bm25.ts";
import { findSkills, listedName, matchListing, skillRoots } from "./lib/catalog.ts";
import type { Listed } from "./lib/catalog.ts";
import { startIndexing } from "./lib/indexer.ts";
import { readShown, recordShown, stateDirectory } from "./lib/state.ts";
import { RelatedInputSchema, contextOf, isQueriedFile, pick, queryOf } from "./lib/suggest.ts";
import type { Query, RelatedInput } from "./lib/suggest.ts";
import { readSessionFile } from "./lib/transcript.ts";
import type { SessionView } from "./lib/transcript.ts";
import { keyed, missing, pickSemantic, readVectors } from "./lib/vectors.ts";
import type { Keyed } from "./lib/vectors.ts";

const QUERY_TIMEOUT_MILLIS = 3000;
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

const RelatedOutput = Schema.Struct({
  hookSpecificOutput: Schema.Struct({
    hookEventName: Schema.String,
    additionalContext: Schema.String,
  }),
});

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
    return;
  }
  const names = pipe(
    hits,
    Arr.map((hit) => hit.item.listed),
  );
  yield* recordShown(state.directory, state.session, new Set([...state.shown, ...names]));
  yield* writeHookOutput(RelatedOutput)({
    hookSpecificOutput: {
      hookEventName: input.hook_event_name,
      additionalContext: contextOf(hits, state.view.described),
    },
  });
});

runHookWith({ serviceName: "cogload", services: Digest.layerWebCrypto })(
  Effect.gen(function* relatedSkills() {
    const input = yield* readHookInput(RelatedInputSchema);
    if (input.hook_event_name === "SessionStart") {
      const directory = yield* stateDirectory();
      const now = yield* Clock.currentTimeMillis;
      yield* startIndexing(directory, orDefault(input.cwd, process.cwd()), now);
      return;
    }
    yield* Option.match(queryOf(input), {
      onNone: () => Effect.void,
      onSome: (query) => suggested(input, query),
    });
  }).pipe(Effect.ignore),
);
