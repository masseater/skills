import { Option, Record as Rec, pipe } from "effect";

const MODEL_IDS: Readonly<Record<string, string>> = { mythos: "claude-mythos-5-2" };

const ISOLATE_ARGS: readonly string[] = [
  "--tools",
  "Bash,Write,Edit,Read",
  "--strict-mcp-config",
  "--disable-slash-commands",
  "--setting-sources",
  "project",
];

export interface RunRequest {
  readonly model: string;
  readonly effort: Option.Option<string>;
  readonly permissionMode: Option.Option<string>;
  readonly id: string;
}

const optional = (flag: string, value: Option.Option<string>): readonly string[] =>
  pipe(
    value,
    Option.map((text) => [flag, text]),
    Option.getOrElse((): readonly string[] => []),
  );

const modelId = (model: string): string =>
  pipe(
    MODEL_IDS,
    Rec.get(model),
    Option.getOrElse(() => model),
  );

export const claudeArgs = (request: RunRequest): readonly string[] => [
  "-p",
  "--model",
  modelId(request.model),
  ...optional("--effort", request.effort),
  ...optional("--permission-mode", request.permissionMode),
  ...ISOLATE_ARGS,
];
