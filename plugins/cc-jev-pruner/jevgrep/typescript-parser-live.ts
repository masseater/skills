import { Array as Arr, Effect, Layer, Option, String as Str, pipe } from "effect";
import { API } from "typescript/async";
import type { APIOptions, Diagnostic as ApiDiagnostic } from "typescript/async";
import { serverFS } from "typescript/fs";

import { ParseFailed } from "#jevgrep/parse-failed.ts";
import { TypeScriptParser } from "#jevgrep/typescript-parser.ts";
import type { TypeScriptParserShape } from "#jevgrep/typescript-parser.ts";
import { analyze } from "#jevgrep/typescript-units.ts";
import type { TypeScriptUnits } from "#jevgrep/typescript-units.ts";

/** @hime5 cc-jev-pruner.jevgrep-typescript-parser-live.none */
const NONE = 0;
/** @hime5 cc-jev-pruner.jevgrep-typescript-parser-live.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-typescript-parser-live.options */
const OPTIONS = { allowJs: true, noLib: true, noResolve: true, types: [] };

const virtualFs = (files: ReadonlyMap<string, string>): APIOptions => ({
  fs: {
    readFile: (name: string) => files.get(name),
    fileExists: (name: string) => files.has(name),
    directoryExists: () => true,
    getAccessibleEntries: () => ({ files: [], directories: [], symlinks: [] }),
    realpath: serverFS.identity,
    stat: serverFS.fakeStat,
    writeFile: serverFS.error,
    removeFile: serverFS.error,
  },
});

const attempt = <Value>(run: () => Promise<Value>): Effect.Effect<Value, ParseFailed> =>
  Effect.tryPromise({ try: run, catch: () => ParseFailed.make({}) });

/** @hime5 cc-jev-pruner.jevgrep-typescript-parser-live.unresolved */
const UNRESOLVED = { moduleResolutions: { fallback: "unresolved" as const, entries: [] } };

const FALLBACK: TypeScriptUnits = { units: [], comments: [], syntax: true };

const baseName = (path: string): string =>
  pipe(
    Str.split("/")(path),
    Arr.last,
    Option.getOrElse(() => "source.ts"),
  );

/** @hime5 cc-jev-pruner.jevgrep-typescript-parser-live.type-script-parser-live */
export const TypeScriptParserLive = Layer.effect(TypeScriptParser)(
  Effect.gen(function* typeScriptParserLive() {
    const files = new Map<string, string>();
    const api = yield* Effect.acquireRelease(
      Effect.sync(() => new API(virtualFs(files))),
      (opened) => Effect.promise(() => opened.close()),
    );
    const moduleResolver = yield* Effect.promise(() =>
      api.createModuleResolver(OPTIONS, UNRESOLVED),
    );
    let next = NONE;
    const read = (source: string, name: string): Effect.Effect<TypeScriptUnits, ParseFailed> =>
      Effect.acquireUseRelease(
        attempt(() => api.createProgram([name], OPTIONS, { moduleResolver })),
        (program) =>
          Effect.gen(function* inspected() {
            const diagnostics: readonly ApiDiagnostic[] = yield* attempt(() =>
              program.getSyntacticDiagnostics(name),
            );
            const file = yield* attempt(() => program.getSourceFile(name));
            return pipe(
              Option.fromUndefinedOr(file),
              Option.map((parsed) => analyze({ file: parsed, source }, diagnostics)),
              Option.getOrElse(() => FALLBACK),
            );
          }),
        (program) => Effect.promise(() => program.dispose()),
      );
    return {
      inspect: (source: string, path: string): Effect.Effect<TypeScriptUnits> =>
        Effect.suspend(() => {
          next += ONE;
          const name = `/inspect/${String(next)}/${baseName(path)}`;
          files.set(name, source.toWellFormed());
          return read(source, name).pipe(
            Effect.orElseSucceed(() => FALLBACK),
            Effect.ensuring(Effect.sync(() => files.delete(name))),
          );
        }),
    } satisfies TypeScriptParserShape;
  }),
);
