import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { CHECK_REASON, styleCheckBlock } from "./style-check.ts";

const base = { stopHookActive: false, masseaterRepository: true, hasChanges: true };

describe("styleCheckBlock", () => {
  it("blocks the first stop of a masseater repository with changes", () => {
    expect(styleCheckBlock(base)).toStrictEqual(
      Option.some({ decision: "block", reason: CHECK_REASON }),
    );
  });

  it("lets the stop after the reminder through", () => {
    expect(styleCheckBlock({ ...base, stopHookActive: true })).toStrictEqual(Option.none());
  });

  it("stays out of other repositories", () => {
    expect(styleCheckBlock({ ...base, masseaterRepository: false })).toStrictEqual(Option.none());
  });

  it("stays out of a turn that changed nothing", () => {
    expect(styleCheckBlock({ ...base, hasChanges: false })).toStrictEqual(Option.none());
  });
});
