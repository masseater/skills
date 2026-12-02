import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import {
  Array as Arr,
  Cause,
  Config,
  Effect,
  FileSystem,
  Function as Fn,
  Layer,
  Option,
  Path,
  Runtime,
  Schema,
  Stdio,
  Stream,
  pipe,
} from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { HookPlatform } from "./platform.ts";
import type { CommandResult, Sink } from "./platform.ts";

const EXIT_SUCCESS = 0;
const EXIT_BLOCKING = 2;
const DATA_FIRST_ARITY = 2;

const taggedError = Schema.TaggedError;

class HookBlocked extends taggedError<HookBlocked, { readonly brand: unique symbol }>()(
  "HookBlocked",
  { reason: Schema.String },
) {
  public override readonly [Runtime.errorExitCode] = EXIT_BLOCKING;
  public override readonly [Runtime.errorReported] = false;
}

const isHookBlocked = Schema.is(HookBlocked);

const projectDir = Config.String("CLAUDE_PROJECT_DIR").pipe(Config.withDefault("."));

export const projectRoot = Effect.gen(function* projectRoot() {
  const platform = yield* HookPlatform;
  const directory = yield* projectDir;
  return platform.resolve(directory);
});

export const localBin = Effect.fn("localBin")(function* localBin(name: string) {
  const platform = yield* HookPlatform;
  const root = yield* projectRoot;
  return platform.join(root, "node_modules", ".bin", name);
});

export const blockWhen = (reasons: readonly string[]): Effect.Effect<void, HookBlocked> => {
  if (!Arr.isReadonlyArrayNonEmpty(reasons)) {
    return Effect.void;
  }
  const reason = pipe(reasons, Arr.join("\n"));
  return Effect.fail(HookBlocked.make({ reason }));
};

const writeTo = (sink: Sink, text: string): Effect.Effect<void, never, HookPlatform> =>
  Effect.gen(function* write() {
    const platform = yield* HookPlatform;
    yield* platform.write(sink, text);
  });

export const writeJson: {
  <Codec extends Schema.Top>(
    value: Codec["Type"],
  ): (schema: Codec) => Effect.Effect<void, never, HookPlatform | Codec["EncodingServices"]>;
  <Codec extends Schema.Top>(
    schema: Codec,
    value: Codec["Type"],
  ): Effect.Effect<void, never, HookPlatform | Codec["EncodingServices"]>;
} = Fn.dual(DATA_FIRST_ARITY, <Codec extends Schema.Top>(schema: Codec, value: Codec["Type"]) =>
  Schema.encodeEffect(Schema.fromJsonString(schema))(value).pipe(
    Effect.orDie,
    Effect.flatMap((text) => writeTo("stdout", text)),
  ),
);

export const readHookInput = <Codec extends Schema.Top>(
  schema: Codec,
): Effect.Effect<Codec["Type"], Schema.SchemaError, HookPlatform | Codec["DecodingServices"]> =>
  Effect.gen(function* read() {
    const platform = yield* HookPlatform;
    const text = yield* platform.readStdin;
    return yield* Schema.decodeEffect(Schema.fromJsonString(schema))(text);
  });

/** @internal */
export const commandIn = Effect.fn("commandIn")(function* commandIn(
  cwd: string,
  command: string,
  args: readonly string[],
) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const handle = yield* spawner.spawn(ChildProcess.make(command, args, { cwd }));
  const [stdout, stderr, exitCode] = yield* Effect.all(
    [
      handle.stdout.pipe(Stream.decodeText, Stream.mkString),
      handle.stderr.pipe(Stream.decodeText, Stream.mkString),
      handle.exitCode,
    ],
    { concurrency: "unbounded" },
  );
  return { succeeded: exitCode === EXIT_SUCCESS, stdout, output: `${stdout}${stderr}` };
}, Effect.scoped);

const spawnCommand = (
  command: string,
  args: readonly string[],
): Effect.Effect<CommandResult, never, ChildProcessSpawner.ChildProcessSpawner> =>
  projectDir.pipe(
    Effect.orDie,
    Effect.flatMap((dir) => commandIn(dir, command, args)),
    Effect.catchTag("PlatformError", (failure) =>
      Effect.succeed({ succeeded: false, stdout: "", output: failure.message }),
    ),
  );

const relayLines = (
  command: string,
  args: readonly string[],
  transform: (line: string) => string,
): Effect.Effect<void, never, ChildProcessSpawner.ChildProcessSpawner | Stdio.Stdio> =>
  Effect.gen(function* relay() {
    const dir = yield* projectDir.pipe(Effect.orDie);
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const stdio = yield* Stdio.Stdio;
    const stdin = stdio.stdin.pipe(
      Stream.decodeText,
      Stream.splitLines,
      Stream.map((line) => `${transform(line)}\n`),
      Stream.encodeText,
    );
    yield* spawner.exitCode(
      ChildProcess.make(command, args, { cwd: dir, stdin, stdout: "inherit", stderr: "inherit" }),
    );
  }).pipe(Effect.orDie);

const platformLayer = Layer.effect(
  HookPlatform,
  Effect.gen(function* platform() {
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const stdio = yield* Stdio.Stdio;
    return HookPlatform.of({
      runCommand: (command, args) =>
        spawnCommand(command, args).pipe(
          Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
        ),
      readStdin: stdio.stdin.pipe(Stream.decodeText, Stream.mkString, Effect.orDie),
      write: (sink, text) => Stream.make(text).pipe(Stream.run(stdio[sink]()), Effect.orDie),
      exists: (file) => fs.exists(file).pipe(Effect.orDie),
      resolve: (...segments) => path.resolve(...segments),
      join: (...segments) => path.join(...segments),
      relative: (from, to) => path.relative(from, to),
      sep: path.sep,
      writeTempFile: (name, text) =>
        fs.makeTempDirectoryScoped({ prefix: "claude-hook-" }).pipe(
          Effect.map((directory) => path.join(directory, name)),
          Effect.tap((file) => fs.writeFileString(file, text)),
          Effect.orDie,
        ),
      relay: (command, args, transform) =>
        relayLines(command, args, transform).pipe(
          Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
          Effect.provideService(Stdio.Stdio, stdio),
        ),
    });
  }),
);

export const runCommand: {
  (args: readonly string[]): (command: string) => Effect.Effect<CommandResult, never, HookPlatform>;
  (command: string, args: readonly string[]): Effect.Effect<CommandResult, never, HookPlatform>;
} = Fn.dual(DATA_FIRST_ARITY, (command: string, args: readonly string[]) =>
  Effect.gen(function* run() {
    const platform = yield* HookPlatform;
    return yield* platform.runCommand(command, args);
  }),
);

const findBlocked = <Failure>(cause: Cause.Cause<Failure>): Option.Option<HookBlocked> =>
  Cause.findErrorOption(cause).pipe(
    Option.filter((error): error is Failure & HookBlocked => isHookBlocked(error)),
  );

const reportBlocked = <Failure>(
  cause: Cause.Cause<Failure>,
): Effect.Effect<void, never, HookPlatform> =>
  Option.match(findBlocked(cause), {
    onNone: () => Effect.void,
    onSome: (blocked) => writeTo("stderr", `${blocked.reason}\n`),
  });

export const runHookWith =
  <Provided, LayerFailure>(layer: Layer.Layer<Provided, LayerFailure, HookPlatform>) =>
  <Value, Failure>(program: Effect.Effect<Value, Failure, HookPlatform | Provided>): void => {
    runMainWith({
      serviceName: "repo-gates",
      services: Layer.provideMerge(layer, platformLayer),
    })(program.pipe(Effect.tapCause(reportBlocked)));
  };

export const runHook = runHookWith(Layer.empty);

export type { HookBlocked };
