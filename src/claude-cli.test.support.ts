import { Effect, Path, Stream } from "effect";
import { ChildProcess } from "effect/process";

/** @hime5 skills.claude-cli.ran */
export interface Ran {
  readonly status: number;
  readonly output: string;
}

/** @hime5 skills.claude-cli.where */
export interface Where {
  readonly cwd: string;
  readonly env?: Readonly<Record<string, string>>;
}

/** @internal */
export const claude = Effect.fn("claude")(function* claude(
  args: readonly string[],
  { cwd, env = {} }: Where,
) {
  const path = yield* Path.Path;
  const bin = path.resolve(import.meta.dirname, "../node_modules/.bin/claude");
  const handle = yield* ChildProcess.make(bin, args, {
    cwd,
    env,
    extendEnv: true,
    stdin: "ignore",
  });
  const output = yield* handle.all.pipe(Stream.decodeText(), Stream.mkString);
  const code = yield* handle.exitCode;
  return { status: Number(code), output } satisfies Ran;
}, Effect.scoped);
