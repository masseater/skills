import { describe, expect, it } from "vite-plus/test";
import { instruction, principleOf } from "./principle-loader.ts";

const existsIn =
  (files: readonly string[]) =>
  (candidate: string): boolean =>
    files.includes(candidate);

describe("principleOf", () => {
  it("finds the nearest PRINCIPLE.md above the file", () => {
    const exists = existsIn(["/r/.git", "/r/libs/msch/PRINCIPLE.md"]);
    expect(principleOf("/r/libs/msch/src/features/a.ts", exists)).toBe("/r/libs/msch/PRINCIPLE.md");
    expect(principleOf("/r/libs/msch/README.md", exists)).toBe("/r/libs/msch/PRINCIPLE.md");
  });

  it("does not point a principle at itself", () => {
    const exists = existsIn(["/r/.git", "/r/libs/msch/PRINCIPLE.md"]);
    expect(principleOf("/r/libs/msch/PRINCIPLE.md", exists)).toBeUndefined();
  });

  it("stops at the repository root", () => {
    const exists = existsIn(["/r/.git", "/PRINCIPLE.md"]);
    expect(principleOf("/r/libs/h56m/src/a.ts", exists)).toBeUndefined();
  });

  it("ignores relative paths", () => {
    expect(principleOf("libs/msch/src/a.ts", () => true)).toBeUndefined();
  });
});

describe("instruction", () => {
  it("names the file to read", () => {
    expect(instruction("/r/libs/msch/PRINCIPLE.md")).toContain("/r/libs/msch/PRINCIPLE.md");
  });
});
