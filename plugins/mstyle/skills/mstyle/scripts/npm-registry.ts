import { createRequire } from "node:module";

import {
  Array as Arr,
  Config,
  Console,
  DateTime,
  Effect,
  FileSystem,
  Option,
  Path,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

/** @hime5 mstyle.mstyle.npm-registry.options */
export type Options = Readonly<Record<string, unknown>>;

/** @hime5 mstyle.mstyle.npm-registry.response */
export interface Response {
  readonly status: number;
  readonly json: () => Promise<unknown>;
}

/** @hime5 mstyle.mstyle.npm-registry.fetch */
export interface Fetch {
  (path: string, options: Options): Promise<Response>;
  readonly json: (path: string, options: Options) => Promise<unknown>;
}

/** @hime5 mstyle.mstyle.npm-registry.publish */
export type Publish = (
  manifest: unknown,
  tarball: Uint8Array,
  options: Options,
) => Promise<unknown>;
/** @hime5 mstyle.mstyle.npm-registry.tarball */
export type Tarball = (spec: string, options: Options) => Promise<Uint8Array>;

/** @hime5 mstyle.mstyle.npm-registry.session */
export interface Session {
  readonly fetch: Fetch;
  readonly publish: Publish;
  readonly tarball: Tarball;
  readonly arborist: unknown;
  readonly registry: string;
  readonly dir: string;
  readonly npmrc: string;
}

const taggedError = Schema.TaggedError;

export class NpmFailed extends taggedError<NpmFailed, { readonly brand: unique symbol }>()(
  "NpmFailed",
  {
    reason: Schema.String,
    status: Schema.Finite,
    authUrl: Schema.String,
    doneUrl: Schema.String,
  },
) {}

/** @hime5 mstyle.mstyle.npm-registry.no-status */
const NO_STATUS = 0;
/** @hime5 mstyle.mstyle.npm-registry.one-socket */
const ONE_SOCKET = 1;
/** @hime5 mstyle.mstyle.npm-registry.status-shape */
const StatusShape = Schema.Struct({ statusCode: Schema.Finite });
/** @hime5 mstyle.mstyle.npm-registry.approval-shape */
const ApprovalShape = Schema.Struct({
  body: Schema.Struct({ authUrl: Schema.String, doneUrl: Schema.String }),
});
/** @hime5 mstyle.mstyle.npm-registry.token-key */
const TOKEN_KEY = "_authToken=";

const failedOf = (failure: unknown): NpmFailed => {
  const approval = Schema.decodeUnknownOption(ApprovalShape)(failure);
  return NpmFailed.make({
    reason: String(failure),
    status: pipe(
      Schema.decodeUnknownOption(StatusShape)(failure),
      Option.map((shape) => shape.statusCode),
      Option.getOrElse(() => NO_STATUS),
    ),
    authUrl: Option.match(approval, { onNone: () => "", onSome: (shape) => shape.body.authUrl }),
    doneUrl: Option.match(approval, { onNone: () => "", onSome: (shape) => shape.body.doneUrl }),
  });
};

export const npmFailure = (reason: string): NpmFailed =>
  NpmFailed.make({ reason, status: NO_STATUS, authUrl: "", doneUrl: "" });

export const npmCall = <Value>(run: () => Promise<Value>): Effect.Effect<Value, NpmFailed> =>
  Effect.tryPromise({ try: run, catch: failedOf });

export const say = Effect.fn("say")(function* say(kind: string, text: string) {
  const now = yield* DateTime.now;
  yield* Console.log(`${DateTime.formatIso(now)} ${kind} ${text}`);
});

export const escaped = (name: string): string => Str.replace("/", "%2f")(name);

export const otpOf = (code: Option.Option<string>): Options =>
  Option.match(code, { onNone: () => ({}), onSome: (otp) => ({ otp }) });

const isFetch = (value: unknown): value is Fetch =>
  Predicate.isFunction(value) &&
  Predicate.hasProperty(value, "json") &&
  Predicate.isFunction(value.json);

const isPublisher = (value: unknown): value is { readonly publish: Publish } =>
  Predicate.hasProperty(value, "publish") && Predicate.isFunction(value.publish);

const isPacote = (value: unknown): value is { readonly tarball: Tarball } =>
  Predicate.hasProperty(value, "tarball") && Predicate.isFunction(value.tarball);

const loaded = <Value>(
  load: (name: string) => unknown,
  name: string,
  guard: (value: unknown) => value is Value,
): Effect.Effect<Value, NpmFailed> =>
  Effect.try({
    try: (): unknown => load(name),
    catch: (failure) => npmFailure(String(failure)),
  }).pipe(
    Effect.filterOrFail(guard, () =>
      npmFailure(`${name} from the global npm has an unknown shape`),
    ),
  );

const npmRequire = Effect.fn("npmRequire")(function* npmRequire() {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const path = yield* Path.Path;
  const root = yield* spawner.string(ChildProcess.make("npm", ["root", "-g"]));
  return createRequire(path.join(Str.trim(root), "npm", "package.json"));
});

const settings = Effect.fn("settings")(function* settings() {
  const path = yield* Path.Path;
  const registry = yield* Config.String("NPM_WEB_REGISTRY").pipe(
    Config.withDefault("https://registry.npmjs.org/"),
  );
  const tmp = yield* Config.String("TMPDIR").pipe(Config.withDefault("/tmp"));
  const dir = yield* Config.String("NPM_WEB_DIR").pipe(
    Config.withDefault(path.join(tmp, "npm-web")),
  );
  return { registry, dir };
});

/** @internal */
export const sessionOf = Effect.fn("sessionOf")(function* sessionOf() {
  const path = yield* Path.Path;
  const fs = yield* FileSystem.FileSystem;
  const { registry, dir } = yield* settings();
  yield* fs.makeDirectory(dir, { recursive: true });
  const load = yield* npmRequire();
  const fetch = yield* loaded(load, "npm-registry-fetch", isFetch);
  const { publish } = yield* loaded(load, "libnpmpublish", isPublisher);
  const { tarball } = yield* loaded(load, "pacote", isPacote);
  return {
    fetch,
    publish,
    tarball,
    arborist: load("@npmcli/arborist"),
    registry,
    dir,
    npmrc: path.join(dir, "npmrc"),
  } satisfies Session;
});

/** @internal */
export const optionsFor = Effect.fn("optionsFor")(function* optionsFor(
  session: Session,
  npmCommand: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const present = yield* fs.exists(session.npmrc);
  if (!present) {
    return yield* npmFailure(`no session token at ${session.npmrc}; run login first`);
  }
  const text = yield* fs.readFileString(session.npmrc);
  const token = pipe(
    Str.split("\n")(text),
    Arr.findFirst((line) =>
      pipe(
        Str.indexOf(TOKEN_KEY)(line),
        Option.map((index) => Str.trim(Str.slice(index + TOKEN_KEY.length)(line))),
        Option.filter(Str.isNonEmpty),
      ),
    ),
    Option.getOrElse(() => ""),
  );
  return {
    registry: session.registry,
    forceAuth: { token },
    authType: "web",
    npmCommand,
    maxSockets: ONE_SOCKET,
  } satisfies Options;
});
