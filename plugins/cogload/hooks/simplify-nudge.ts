import { atom, read, update } from "claude-code";

import type { HookContext, On } from "./context";

const edited = atom({ plugin: "cogload", key: "edited" } as const, false);

export const SIMPLIFY = "/simplify";

const EDIT_TOOLS = ["Edit", "MultiEdit", "Write", "NotebookEdit"] as const;

export function registerSimplifyNudge(on: On): void {
  for (const tool of EDIT_TOOLS) {
    on("tool.call", { tool }, async ($, e, next) => {
      const result = await next(e);
      if (result.deny === undefined && result.isError !== true) {
        await update($, edited, () => true);
      }

      return result;
    });
  }
}

export async function simplifyBlock(
  $: HookContext,
  isRepeat: boolean,
): Promise<string | undefined> {
  if (!(await read($, edited))) {
    return undefined;
  }
  await update($, edited, () => false);
  if (isRepeat) {
    return undefined;
  }

  return `${$.plugin.name}: you changed files in this turn. Run ${SIMPLIFY} on those changes, apply what it finds, then end the turn.`;
}
