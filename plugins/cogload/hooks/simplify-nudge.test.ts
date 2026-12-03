import { expect, test } from "claude-code/testing";

import { SIMPLIFY } from "./simplify-nudge";

const STOP = {
  stop_hook_active: false,
  hook_event_name: "Stop",
  session_id: "s",
  transcript_path: "/t",
  cwd: "/",
} as never;
const STOP_AGAIN = { ...(STOP as object), stop_hook_active: true } as never;

test("a turn that edited a file is sent back to run /simplify once", async ($, on) => {
  on("command.list", () => ({ value: [] }));
  on("tool.call", () => ({ result: {} }));
  on("classic.Stop", () => ({}));
  on("session.messages", () => ({ value: [] }));

  await $.tool.call({ tool: "Edit", file_path: "/r/a.ts", old_string: "a", new_string: "b" } as never);
  const first = await $.classic.Stop(STOP);
  expect(first.block).toContain(SIMPLIFY);

  await $.tool.call({ tool: "Write", file_path: "/r/a.ts", content: "b" } as never);
  const second = await $.classic.Stop(STOP_AGAIN);
  expect(second.block).toBeUndefined();

  const later = await $.classic.Stop(STOP);
  expect(later.block).toBeUndefined();
});

test("a turn that only read files is not sent back", async ($, on) => {
  on("command.list", () => ({ value: [] }));
  on("tool.call", () => ({ result: {} }));
  on("classic.Stop", () => ({}));
  on("session.messages", () => ({ value: [] }));

  await $.tool.call({ tool: "Read", file_path: "/r/a.ts" } as never);
  const stop = await $.classic.Stop(STOP);
  expect(stop.block).toBeUndefined();
});
