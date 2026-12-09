import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Result,
  Schema,
  String as Str,
} from "effect";
import type { Context } from "effect";
import { Digest } from "effect/crypto";
import ignore from "ignore";

import { choose } from "#hooks/index.ts";
import { admitWith, excluded, failureAdmission, issue } from "#jevgrep/admission.ts";
import type { Admission, Eligible, Env, Refusal } from "#jevgrep/admission.ts";
import { MAX_FILE_BYTES, PRIVATE_KEY, looksBinary } from "#jevgrep/eligibility.ts";
import { makeRuleCache } from "#jevgrep/ignore-rules.ts";
import type { FilesystemPolicy, Snapshot } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-filesystem.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-filesystem.one */
const ONE = 1;

/** @hime5 cc-jev-pruner.jevgrep-filesystem.services */
type Services = FileSystem.FileSystem | Path.Path | Digest.Digest;

/** @hime5 cc-jev-pruner.jevgrep-filesystem.snapshot-result */
export type SnapshotResult = { readonly kind: "ok"; readonly snapshot: Snapshot } | Refusal;

/** @hime5 cc-jev-pruner.jevgrep-filesystem.directory-entry */
export interface DirectoryEntry {
  readonly path: string;
  readonly directory: boolean;
  readonly bytes: number;
}

/** @hime5 cc-jev-pruner.jevgrep-filesystem.directory-page */
export interface DirectoryPage {
  readonly entries: readonly DirectoryEntry[];
  readonly excluded: Readonly<Record<string, number>>;
  readonly issues: readonly string[];
}

/** @hime5 cc-jev-pruner.jevgrep-filesystem.reader */
export interface Reader {
  readonly root: string;
  readonly admit: (path: string, allowMissing: boolean) => Effect.Effect<Admission>;
  readonly readSnapshot: (path: string) => Effect.Effect<SnapshotResult>;
  readonly listDirectory: (path: string) => Effect.Effect<DirectoryPage>;
}

/** @hime5 cc-jev-pruner.jevgrep-filesystem.utf8 */
const UTF8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

const decodedSource = (bytes: Uint8Array): Option.Option<string> =>
  Option.liftThrowable(() => UTF8.decode(bytes))();

const contentRefusal = (bytes: Uint8Array): Result.Result<string, Refusal> => {
  if (looksBinary(bytes)) {
    return Result.fail(excluded("binary"));
  }
  return Option.match(decodedSource(bytes), {
    onNone: () => Result.fail(excluded("invalid_utf8")),
    onSome: (source) =>
      choose<Result.Result<string, Refusal>>(
        PRIVATE_KEY.test(source),
        Result.fail(excluded("private_key")),
        Result.succeed(source),
      ),
  });
};

const snapshotOf = Effect.fn("snapshotOf")(function* snapshotOf(admitted: Eligible) {
  const fs = yield* FileSystem.FileSystem;
  const digest = yield* Digest.Digest;
  if (admitted.size > MAX_FILE_BYTES) {
    return issue("resource_limit");
  }
  const bytes = yield* fs.readFile(admitted.absolute);
  const source = contentRefusal(bytes);
  if (Result.isFailure(source)) {
    return source.failure;
  }
  const contentHash = yield* digest.digestHex(Digest.sha256, bytes);
  return {
    kind: "ok",
    snapshot: { path: admitted.path, source: source.success, contentHash },
  } as const;
});

const readWith = Effect.fn("readWith")(function* readWith(env: Env, input: string) {
  const admitted = yield* admitWith(env, input, false);
  if (admitted.kind !== "eligible") {
    return admitted;
  }
  if (admitted.directory) {
    return excluded("not_file");
  }
  return yield* snapshotOf(admitted).pipe(
    Effect.catchTag("PlatformError", (failure) =>
      failure.pipe(failureAdmission(false), Effect.succeed),
    ),
  );
});

/** @hime5 cc-jev-pruner.jevgrep-filesystem.listing */
interface Listing {
  readonly entries: readonly DirectoryEntry[];
  readonly excluded: Readonly<Record<string, number>>;
  readonly issues: readonly string[];
}

const EMPTY: Listing = { entries: [], excluded: {}, issues: [] };

const counted = (
  counts: Readonly<Record<string, number>>,
  key: string,
): Record<string, number> => ({
  ...counts,
  [key]: Option.getOrElse(Rec.get(counts, key), () => NONE) + ONE,
});

const listed = (listing: Listing, admission: Admission): Listing => {
  if (admission.kind === "eligible") {
    const entry = { path: admission.path, directory: admission.directory, bytes: admission.size };
    return { ...listing, entries: [...listing.entries, entry] };
  }
  if (admission.kind === "excluded") {
    return { ...listing, excluded: counted(listing.excluded, admission.reason) };
  }
  return { ...listing, issues: [...listing.issues, admission.issue] };
};

const listedChildren = Effect.fn("listedChildren")(function* listedChildren(
  env: Env,
  admitted: Eligible,
) {
  const fs = yield* FileSystem.FileSystem;
  const names = yield* fs.readDirectory(admitted.absolute);
  const prefix = choose(Str.isEmpty(admitted.path), "", `${admitted.path}/`);
  let listing = EMPTY;
  for (const name of Arr.sortWith(names, (entry) => entry, Str.Order)) {
    const admission = yield* admitWith(env, `${prefix}${name}`, false);
    listing = listed(listing, admission);
  }
  return listing;
});

const listWith = Effect.fn("listWith")(
  function* listWith(env: Env, input: string) {
    const admitted = yield* admitWith(env, input, false);
    if (admitted.kind === "issue") {
      return { ...EMPTY, issues: [admitted.issue] };
    }
    if (admitted.kind !== "eligible" || !admitted.directory) {
      return EMPTY;
    }
    return yield* listedChildren(env, admitted);
  },
  (effect) =>
    Effect.catchTag(effect, "PlatformError", () =>
      Effect.succeed({ ...EMPTY, issues: ["unreadable"] }),
    ),
);

const resolvedPath = Effect.fn("resolvedPath")(function* resolvedPath(target: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const absolute = path.resolve(target);
  return yield* fs.realPath(absolute).pipe(Effect.orElseSucceed(() => absolute));
});

const taggedError = Schema.TaggedError;

export class RootInvalid extends taggedError<RootInvalid, { readonly brand: unique symbol }>()(
  "RootInvalid",
  { reason: Schema.String },
) {}

/** @internal */
export const makeReader = Effect.fn("makeReader")(function* makeReader(
  root: string,
  policy: FilesystemPolicy,
  protectedPaths: readonly string[],
) {
  const fs = yield* FileSystem.FileSystem;
  const realRoot = yield* resolvedPath(root);
  const info = yield* fs
    .lstat(realRoot)
    .pipe(Effect.mapError(() => RootInvalid.make({ reason: "missing" })));
  if (info.type !== "Directory") {
    return yield* RootInvalid.make({ reason: "not a directory" });
  }
  const guarded = yield* Effect.forEach(protectedPaths, resolvedPath, { concurrency: 1 });
  const env: Env = {
    root: realRoot,
    policy,
    rules: yield* makeRuleCache,
    exclude: Option.liftPredicate(policy.exclude, Arr.isReadonlyArrayNonEmpty).pipe(
      Option.map((patterns) => ignore().add([...patterns])),
    ),
    protectedPaths: guarded,
  };
  const context: Context.Context<Services> = yield* Effect.context<Services>();
  return {
    root: realRoot,
    admit: (input, allowMissing): Effect.Effect<Admission> =>
      Effect.provideContext(admitWith(env, input, allowMissing), context),
    readSnapshot: (input): Effect.Effect<SnapshotResult> =>
      Effect.provideContext(readWith(env, input), context),
    listDirectory: (input): Effect.Effect<DirectoryPage> =>
      Effect.provideContext(listWith(env, input), context),
  } satisfies Reader;
});
