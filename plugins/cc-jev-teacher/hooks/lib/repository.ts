import { Array as Arr, Effect, Option, Path, String as Str, pipe } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

/** @hime5 cc-jev-teacher.hooks-lib-repository.repository */
export interface Repository {
  readonly root: string;
  readonly files: readonly string[];
}

const git = Effect.fn("git")(function* git(cwd: string, args: readonly string[]) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  return yield* spawner.string(
    ChildProcess.make("git", [...args], { cwd, stdin: "ignore", stderr: "ignore" }),
  );
});

const found = Effect.fn("found")(function* found(file: string) {
  const path = yield* Path.Path;
  const top = yield* git(path.dirname(file), ["rev-parse", "--show-toplevel"]);
  const root = Str.trim(top);
  if (Str.isEmpty(root)) {
    return Option.none<Repository>();
  }
  const listed = yield* git(root, ["ls-files", "--cached", "--others", "--exclude-standard"]);
  const files = pipe(Str.split("\n")(listed), Arr.filter(Str.isNonEmpty));
  return Option.some({ root, files });
});

/** @internal */
export const repositoryOf = (
  file: string,
): Effect.Effect<
  Option.Option<Repository>,
  never,
  ChildProcessSpawner.ChildProcessSpawner | Path.Path
> => found(file).pipe(Effect.orElseSucceed(() => Option.none<Repository>()));
