import { Context } from "effect";
import type { Effect } from "effect";

import type { TypeScriptUnits } from "#jevgrep/typescript-units.ts";

export interface TypeScriptParserShape {
  readonly inspect: (source: string, path: string) => Effect.Effect<TypeScriptUnits>;
}

export class TypeScriptParser extends Context.Service<TypeScriptParser, TypeScriptParserShape>()(
  "cc-jev-pruner/jevgrep/typescript-parser/TypeScriptParser",
) {}
