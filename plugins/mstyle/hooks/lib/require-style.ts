import { STYLE_SKILL } from "./style-check.ts";

export const REASON = `${STYLE_SKILL} スキルを読むこと。`;

const STYLE_NAME = new RegExp(`^(?:[\\w-]+:)?${STYLE_SKILL}$`, "u");

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const readsStyle = (block: unknown): boolean =>
  isRecord(block) &&
  block["type"] === "tool_use" &&
  block["name"] === "Skill" &&
  isRecord(block["input"]) &&
  typeof block["input"]["skill"] === "string" &&
  STYLE_NAME.test(block["input"]["skill"]);

const lineReadsStyle = (line: string): boolean => {
  if (!line.includes('"Skill"')) return false;
  try {
    const entry: unknown = JSON.parse(line);
    if (!isRecord(entry) || !isRecord(entry["message"])) return false;
    const content = entry["message"]["content"];
    return Array.isArray(content) && content.some(readsStyle);
  } catch {
    return false;
  }
};

export function readsStyleNow(toolName: string, toolInput: unknown): boolean {
  return readsStyle({ type: "tool_use", name: toolName, input: toolInput });
}

export function styleRead(transcript: string): boolean {
  return transcript.split("\n").some(lineReadsStyle);
}

export function decide(toolName: string, read: boolean): { reason: string } | undefined {
  if (toolName === "Skill" || read) return undefined;
  return { reason: REASON };
}
