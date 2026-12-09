import { Array as Arr, Effect, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

import { pace } from "./approval.ts";
import type { Job } from "./approval.ts";
import { write, writeAll } from "./approvals.ts";
import { escaped, npmCall, optionsFor, otpOf, say } from "./npm-registry.ts";
import type { NpmFailed, Options, Session } from "./npm-registry.ts";

/** @hime5 mstyle.mstyle.npm-trust.publisher */
export interface Publisher {
  readonly repository: string;
  readonly workflow: string;
  readonly environment: string;
}

/** @hime5 mstyle.mstyle.npm-trust.first */
const FIRST = 0;
/** @hime5 mstyle.mstyle.npm-trust.next */
const NEXT = 1;
/** @hime5 mstyle.mstyle.npm-trust.sequential */
const sequential = { concurrency: 1 } as const;
/** @hime5 mstyle.mstyle.npm-trust.trust-config */
const TrustConfig = Schema.Struct({ id: Schema.String });
/** @hime5 mstyle.mstyle.npm-trust.trust-configs */
const TrustConfigs = Schema.Array(TrustConfig);
/** @hime5 mstyle.mstyle.npm-trust.trust-wrapped */
const TrustWrapped = Schema.Struct({ configs: Schema.optionalKey(TrustConfigs) });
/** @hime5 mstyle.mstyle.npm-trust.entry */
const Entry = Schema.Record(Schema.String, Schema.Unknown);
/** @hime5 mstyle.mstyle.npm-trust.packument */
const Packument = Schema.StructWithRest(
  Schema.Struct({ versions: Schema.Record(Schema.String, Entry) }),
  [Entry],
);

const sent =
  (session: Session, path: string, options: Options) =>
  (code: Option.Option<string>): Effect.Effect<unknown, NpmFailed> =>
    npmCall(() => session.fetch(path, { ...options, ...otpOf(code) }));

const idsOf = (listed: Option.Option<unknown>): readonly string[] =>
  pipe(
    listed,
    Option.flatMap((value) =>
      pipe(
        Schema.decodeUnknownOption(TrustConfigs)(value),
        Option.orElse(() =>
          pipe(
            Schema.decodeUnknownOption(TrustWrapped)(value),
            Option.flatMap((wrapped) => Option.fromUndefinedOr(wrapped.configs)),
          ),
        ),
      ),
    ),
    Option.getOrElse(() => []),
    Arr.map((config) => config.id),
  );

const untrusted = Effect.fn("untrusted")(function* untrusted(
  session: Session,
  [name, path]: readonly [string, string],
  id: string,
) {
  const options = yield* optionsFor(session, "trust");
  yield* pace;
  yield* write(session, options, {
    label: `untrust ${name} ${id}`,
    run: sent(session, `${path}/${id}`, { ...options, method: "DELETE", ignoreBody: true }),
  });
  yield* say("UNTRUSTED", `${name} ${id}`);
});

/** @internal */
export const trust = Effect.fn("trust")(function* trust(
  session: Session,
  publisher: Publisher,
  name: string,
) {
  const path = `/-/package/${escaped(name)}/trust`;
  const options = yield* optionsFor(session, "trust");
  const listed = yield* write(session, options, {
    label: `list trust ${name}`,
    run: (code) =>
      npmCall(() => session.fetch(path, { ...options, method: "GET", ...otpOf(code) })).pipe(
        Effect.flatMap((response) => npmCall(() => response.json())),
      ),
  });
  const ids = idsOf(listed);
  yield* Effect.forEach(ids, (id) => untrusted(session, [name, path], id), sequential);
  yield* pace;
  const body = [
    {
      type: "github",
      claims: {
        repository: publisher.repository,
        workflow_ref: { file: publisher.workflow },
        environment: publisher.environment,
      },
      permissions: ["createPackage"],
    },
  ];
  yield* write(session, options, {
    label: `trust ${name}`,
    run: sent(session, path, { ...options, method: "POST", body, ignoreBody: true }),
  });
  yield* say(
    "TRUSTED",
    `${name} ${publisher.repository} ${publisher.workflow} ${publisher.environment}`,
  );
});

const targetOf = (target: string): readonly [string, Option.Option<readonly string[]>] =>
  pipe(
    Str.lastIndexOf("@")(target),
    Option.filter((at) => at > FIRST),
    Option.match({
      onNone: () => [target, Option.none()] as const,
      onSome: (at) =>
        [
          Str.slice(FIRST, at)(target),
          Option.some(Str.split(",")(Str.slice(at + NEXT)(target))),
        ] as const,
    }),
  );

const missingReported = (
  name: string,
  versions: Readonly<Record<string, unknown>>,
  chosen: readonly string[],
): Effect.Effect<void> =>
  Effect.forEach(
    pipe(
      chosen,
      Arr.filter((version) => !Rec.has(versions, version)),
    ),
    (version) => say("MISSING", `${name}@${version}`),
    { concurrency: 1, discard: true },
  );

const deprecateJob = Effect.fn("deprecateJob")(function* deprecateJob(
  session: Session,
  message: string,
  target: string,
) {
  const [name, only] = targetOf(target);
  const uri = `/${escaped(name)}`;
  const options = yield* optionsFor(session, "deprecate");
  const fetched = yield* npmCall(() =>
    session.fetch.json(uri, { ...options, query: { write: true } }),
  );
  const packument = yield* Schema.decodeUnknownEffect(Packument)(fetched);
  const chosen = Option.getOrElse(only, () => Rec.keys(packument.versions));
  yield* missingReported(name, packument.versions, chosen);
  const versions = pipe(
    packument.versions,
    Rec.map((entry, version) => {
      if (Arr.contains(chosen, version)) {
        return Rec.set(entry, "deprecated", message);
      }
      return entry;
    }),
  );
  const body = { ...packument, versions };
  return {
    label: `deprecate ${target}`,
    run: sent(session, uri, { ...options, method: "PUT", body, ignoreBody: true }),
  } satisfies Job;
});

/** @internal */
export const deprecate = Effect.fn("deprecate")(function* deprecate(
  session: Session,
  message: string,
  targets: readonly string[],
) {
  const jobs = yield* Effect.forEach(
    targets,
    (target) => deprecateJob(session, message, target),
    sequential,
  );
  const options = yield* optionsFor(session, "deprecate");
  yield* writeAll(session, options, jobs);
});
