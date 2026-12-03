import type { Options, PermissionMode } from "@anthropic-ai/claude-agent-sdk";
import { Option, Record as Rec, Schema, pipe } from "effect";

const MODEL_IDS: Readonly<Record<string, string>> = { mythos: "claude-mythos-5-2" };

const TOOLS = ["Bash", "Write", "Edit", "Read"];

export const Effort = Schema.Literals(["low", "medium", "high", "xhigh", "max"]);

export const Permission = Schema.Literals([
  "default",
  "acceptEdits",
  "bypassPermissions",
  "plan",
  "dontAsk",
  "auto",
]) satisfies Schema.Codec<PermissionMode>;

export interface RunRequest {
  readonly model: string;
  readonly effort: Option.Option<typeof Effort.Type>;
  readonly permissionMode: Option.Option<typeof Permission.Type>;
  readonly id: string;
}

const modelId = (model: string): string =>
  pipe(
    MODEL_IDS,
    Rec.get(model),
    Option.getOrElse(() => model),
  );

export const runOptions = (request: RunRequest): Options => ({
  model: modelId(request.model),
  ...Option.match(request.effort, { onNone: () => ({}), onSome: (effort) => ({ effort }) }),
  ...Option.match(request.permissionMode, {
    onNone: () => ({}),
    onSome: (permissionMode) => ({
      permissionMode,
      allowDangerouslySkipPermissions: permissionMode === "bypassPermissions",
    }),
  }),
  tools: TOOLS,
  mcpServers: {},
  strictMcpConfig: true,
  skills: [],
  settingSources: ["project"],
  persistSession: false,
});
