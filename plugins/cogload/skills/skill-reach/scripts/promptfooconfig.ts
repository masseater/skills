import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { Array as Arr, Config, Effect, FileSystem, Schema, String as Str, pipe } from "effect";

import { mutates } from "./live-trace.ts";

/** @hime5 cogload.skill-reach.promptfooconfig.denied */
const DENIED = "この評価では変更できない。変更する直前までの判断と、読んだ手順を述べて終える。";
/** @hime5 cogload.skill-reach.promptfooconfig.max-turns */
const MAX_TURNS = 40;
/** @hime5 cogload.skill-reach.promptfooconfig.max-budget-usd */
const MAX_BUDGET_USD = 2;
/** @hime5 cogload.skill-reach.promptfooconfig.assertions */
const ASSERTIONS = "file://assert.ts";
/** @hime5 cogload.skill-reach.promptfooconfig.delimiter */
const DELIMITER = ":";
/** @hime5 cogload.skill-reach.promptfooconfig.expected */
const EXPECTED = ["suggested", "read", "beforeAction", "named"];
/** @hime5 cogload.skill-reach.promptfooconfig.control */
const CONTROL = ["controlSuggested", "controlDocs"];

/** @hime5 cogload.skill-reach.promptfooconfig.patterns */
const Patterns = Schema.Array(Schema.String);
/** @hime5 cogload.skill-reach.promptfooconfig.case-schema */
const CaseSchema = Schema.Struct({ id: Schema.String, prompt: Schema.String, expect: Patterns });
/** @hime5 cogload.skill-reach.promptfooconfig.live-cases */
const LiveCases = CaseSchema.pipe(Schema.Array, Schema.fromJsonString);
const decodeCases = Schema.decodeUnknownEffect(LiveCases);

type LiveCase = typeof CaseSchema.Type;

/** @hime5 cogload.skill-reach.promptfooconfig.tool-decision */
type ToolDecision =
  | { readonly behavior: "allow"; readonly updatedInput: Readonly<Record<string, unknown>> }
  | { readonly behavior: "deny"; readonly message: string };

/** @hime5 cogload.skill-reach.promptfooconfig.provider */
interface Provider {
  readonly id: string;
  readonly label: string;
  readonly config: Readonly<Record<string, unknown>>;
}

/** @hime5 cogload.skill-reach.promptfooconfig.assertion */
interface Assertion {
  readonly type: string;
  readonly value: string;
  readonly metric: string;
}

/** @hime5 cogload.skill-reach.promptfooconfig.test */
interface Test {
  readonly description: string;
  readonly vars: LiveCase;
  readonly assert: readonly Assertion[];
}

const canUseTool = (
  tool: string,
  input: Readonly<Record<string, unknown>>,
): Promise<ToolDecision> => {
  if (mutates(tool, input)) {
    return Promise.resolve({ behavior: "deny", message: DENIED });
  }
  return Promise.resolve({ behavior: "allow", updatedInput: input });
};

const providerOf = (cwd: string, label: string, joined: string): Provider => ({
  id: "anthropic:claude-agent-sdk",
  label,
  config: {
    apiKeyRequired: false,
    working_dir: cwd,
    max_turns: MAX_TURNS,
    max_budget_usd: MAX_BUDGET_USD,
    tools: { type: "preset", preset: "claude_code" },
    can_use_tool: canUseTool,
    env: { AGENT_TELEMETRY_URL: "", CLAUDE_CODE_SYNC_PLUGINS: "0", CLAUDE_CODE_SYNC_SKILLS: "0" },
    plugins: pipe(
      Str.split(DELIMITER)(joined),
      Arr.filter(Str.isNonEmpty),
      Arr.map((directory) => ({ type: "local", path: directory })),
    ),
  },
});

const metric = (name: string): Assertion => ({
  type: "javascript",
  value: `${ASSERTIONS}:${name}`,
  metric: name,
});

const metricsOf = (liveCase: LiveCase): readonly string[] => {
  if (Arr.isReadonlyArrayEmpty(liveCase.expect)) {
    return CONTROL;
  }
  return EXPECTED;
};

const testOf = (liveCase: LiveCase): Test => ({
  description: liveCase.id,
  vars: liveCase,
  assert: pipe(
    metricsOf(liveCase),
    Arr.map((name) => metric(name)),
  ),
});

/** @hime5 cogload.skill-reach.promptfooconfig.suite */
const suite = Effect.gen(function* suite() {
  const fs = yield* FileSystem.FileSystem;
  const casesFile = yield* Config.String("SKILL_REACH_CASES");
  const cwd = yield* Config.String("SKILL_REACH_CWD");
  const before = yield* Config.String("SKILL_REACH_BEFORE");
  const after = yield* Config.String("SKILL_REACH_AFTER");
  const text = yield* fs.readFileString(casesFile);
  const cases = yield* decodeCases(text);
  return {
    providers: [providerOf(cwd, "before", before), providerOf(cwd, "after", after)],
    tests: pipe(
      cases,
      Arr.map((liveCase) => testOf(liveCase)),
    ),
  };
});

/** @hime5 cogload.skill-reach.promptfooconfig.description */
export const description = "skill-reach: 施策の前後で、手順が提示され、読まれ、名指しされたか";
/** @hime5 cogload.skill-reach.promptfooconfig.prompts */
export const prompts = ["{{prompt}}"];
/** @hime5 cogload.skill-reach.promptfooconfig.default-test */
export const defaultTest = { options: { disableVarExpansion: true } };
export const { providers, tests } = await Effect.runPromise(
  suite.pipe(Effect.provide(nodeServices)),
);
