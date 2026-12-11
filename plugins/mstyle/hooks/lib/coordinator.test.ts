import { describe, expect, it } from "vite-plus/test";

import { startsThreads } from "./coordinator.ts";

describe("startsThreads", () => {
  it("is true only when the terminal tools include starting a thread", () => {
    expect(
      startsThreads(
        "mcp__hearthbot__reply,mcp__hearthbot__post_message,mcp__hearthbot__message_thread,mcp__hearthbot__start_thread",
      ),
    ).toBe(true);
    expect(
      startsThreads(
        "mcp__hearthbot__post_message,mcp__hearthbot__message_coordinator,mcp__hearthbot__message_thread",
      ),
    ).toBe(false);
    expect(startsThreads("")).toBe(false);
  });
});
