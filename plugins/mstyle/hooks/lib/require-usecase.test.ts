import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { USECASE_REASON, readsUsecaseNow, usecaseRequirement } from "./require-usecase.ts";

/** @hime5 mstyle.hooks.lib.require-usecase.test.playbook */
const PLAYBOOK =
  "/root/.claude/plugins/cache/masseater/mstyle/abc/skills/mstyle/usecases/fix-bug.md";

describe("readsUsecaseNow", () => {
  it("sees the call that reads a playbook, without a transcript", () => {
    expect(readsUsecaseNow("Read", { file_path: PLAYBOOK })).toBe(true);
    expect(readsUsecaseNow("Bash", { command: `sed -n 1,40p ${PLAYBOOK}` })).toBe(true);
    expect(readsUsecaseNow("Edit", { file_path: PLAYBOOK })).toBe(false);
  });

  it("ignores the entry skill, references and other skills' usecases", () => {
    expect(readsUsecaseNow("Read", { file_path: "/x/skills/mstyle/SKILL.md" })).toBe(false);
    expect(readsUsecaseNow("Read", { file_path: "/x/skills/mstyle/references/now.md" })).toBe(
      false,
    );
    expect(readsUsecaseNow("Read", { file_path: "/x/skills/writing/usecases/review.md" })).toBe(
      false,
    );
  });
});

describe("usecaseRequirement", () => {
  it("blocks file changes until a playbook is read", () => {
    expect(usecaseRequirement("Edit", false)).toStrictEqual(Option.some(USECASE_REASON));
    expect(usecaseRequirement("Write", false)).toStrictEqual(Option.some(USECASE_REASON));
    expect(usecaseRequirement("Edit", true)).toStrictEqual(Option.none());
  });

  it("lets reading and other tools through", () => {
    expect(usecaseRequirement("Read", false)).toStrictEqual(Option.none());
    expect(usecaseRequirement("Bash", false)).toStrictEqual(Option.none());
  });
});
