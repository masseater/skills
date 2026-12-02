import { Context } from "effect";
import type { Effect, Scope } from "effect";

export type Sink = "stdout" | "stderr";

export interface CommandResult {
  readonly succeeded: boolean;
  readonly stdout: string;
  readonly output: string;
}

export class HookPlatform extends Context.Service<
  HookPlatform,
  {
    readonly runCommand: (command: string, args: readonly string[]) => Effect.Effect<CommandResult>;
    readonly readStdin: Effect.Effect<string>;
    readonly write: (sink: Sink, text: string) => Effect.Effect<void>;
    readonly exists: (file: string) => Effect.Effect<boolean>;
    readonly resolve: (...segments: readonly string[]) => string;
    readonly join: (...segments: readonly string[]) => string;
    readonly relative: (from: string, to: string) => string;
    readonly sep: string;
    readonly writeTempFile: (
      name: string,
      text: string,
    ) => Effect.Effect<string, never, Scope.Scope>;
    readonly relay: (
      command: string,
      args: readonly string[],
      transform: (line: string) => string,
    ) => Effect.Effect<void>;
  }
>()("repo-gates/hooks/lib/platform/HookPlatform") {}
