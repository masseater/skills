import { readFileSync } from "node:fs";

export type HookInput = {
  readonly toolName: string;
  readonly filePath: string;
  readonly command: string;
  readonly transcript: () => string;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

export function readHookInput(): HookInput {
  const raw: unknown = JSON.parse(readFileSync(0, "utf8"));
  const record = isObject(raw) ? raw : {};
  const toolInput = isObject(record["tool_input"]) ? record["tool_input"] : {};
  const transcriptPath = stringOf(record["transcript_path"]);
  return {
    toolName: stringOf(record["tool_name"]),
    filePath: stringOf(toolInput["file_path"]) || stringOf(toolInput["notebook_path"]),
    command: stringOf(toolInput["command"]),
    transcript: () => {
      try {
        return transcriptPath === "" ? "" : readFileSync(transcriptPath, "utf8");
      } catch {
        return "";
      }
    },
  };
}
