import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import {
  USECASE_REASON,
  readsUsecaseNow,
  usecaseRead,
  usecaseRequirement,
} from "./require-usecase.ts";

const PLAYBOOK =
  "/root/.claude/plugins/cache/masseater/mstyle/abc/skills/mstyle/usecases/fix-bug.md";

const call = (name: string, input: string): string =>
  `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"${name}","input":${input}}]}}`;

describe("usecaseRead", () => {
  it("finds a playbook opened with Read or printed with Bash", () => {
    expect(usecaseRead(call("Read", `{"file_path":"${PLAYBOOK}"}`))).toBe(true);
    expect(usecaseRead(`{"type":"user"}\n${call("Bash", `{"command":"cat ${PLAYBOOK}"}`)}`)).toBe(
      true,
    );
  });

  it("ignores the entry skill, references, other skills' usecases and mentions", () => {
    expect(usecaseRead(call("Read", '{"file_path":"/x/skills/mstyle/SKILL.md"}'))).toBe(false);
    expect(usecaseRead(call("Read", '{"file_path":"/x/skills/mstyle/references/now.md"}'))).toBe(
      false,
    );
    expect(usecaseRead(call("Read", '{"file_path":"/x/skills/writing/usecases/review.md"}'))).toBe(
      false,
    );
    expect(usecaseRead(`{"type":"user","message":{"content":"${PLAYBOOK}"}}`)).toBe(false);
    expect(usecaseRead("")).toBe(false);
  });
});

describe("readsUsecaseNow", () => {
  it("sees the call that reads a playbook, without a transcript", () => {
    expect(readsUsecaseNow("Read", { file_path: PLAYBOOK })).toBe(true);
    expect(readsUsecaseNow("Bash", { command: `sed -n 1,40p ${PLAYBOOK}` })).toBe(true);
    expect(readsUsecaseNow("Edit", { file_path: PLAYBOOK })).toBe(false);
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
