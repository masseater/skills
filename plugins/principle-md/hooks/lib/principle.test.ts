import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import {
  directoriesOf,
  instruction,
  principleIn,
  principlesOf,
  rootMarkerIn,
  touchesPrinciple,
} from "./principle.ts";
import type { Directory } from "./principle.ts";

const PRINCIPLE = "/r/libs/msch/PRINCIPLE.md";
const ROOT_PRINCIPLE = "/r/PRINCIPLE.md";
const FEATURE_PRINCIPLE = "/r/libs/msch/src/features/PRINCIPLE.md";

const call = (
  toolName: string,
  filePath: string,
  command = "",
): { readonly toolName: string; readonly filePath: string; readonly command: string } => ({
  toolName,
  filePath,
  command,
});

const directoriesIn =
  (files: readonly string[]) =>
  (filePath: string): readonly Directory[] =>
    pipe(
      directoriesOf(filePath),
      Arr.map((path) => ({
        path,
        principle: Arr.contains(files, principleIn(path)),
        root: Arr.contains(files, rootMarkerIn(path)),
      })),
    );

describe("touchesPrinciple", () => {
  it("catches file tools on a PRINCIPLE.md", () => {
    expect(touchesPrinciple(call("Edit", PRINCIPLE))).toBe(true);
    expect(touchesPrinciple(call("Write", "libs/h56m/PRINCIPLE.md"))).toBe(true);
  });

  it("leaves other files alone", () => {
    expect(touchesPrinciple(call("Edit", "/r/libs/msch/README.md"))).toBe(false);
    expect(touchesPrinciple(call("Edit", "/r/libs/msch/PRINCIPLE.md.bak"))).toBe(false);
  });

  it("catches shell writes but not reads", () => {
    expect(touchesPrinciple(call("Bash", "", `echo x > ${PRINCIPLE}`))).toBe(true);
    expect(touchesPrinciple(call("Bash", "", `git rm ${PRINCIPLE}`))).toBe(true);
    expect(touchesPrinciple(call("Bash", "", `cat ${PRINCIPLE}`))).toBe(false);
  });
});

describe("principlesOf", () => {
  it("finds every PRINCIPLE.md from the file up to the repository root", () => {
    const directories = directoriesIn(["/r/.git", PRINCIPLE, ROOT_PRINCIPLE, FEATURE_PRINCIPLE]);
    const file = "/r/libs/msch/src/features/a.ts";

    expect(principlesOf(file, directories(file))).toStrictEqual([
      FEATURE_PRINCIPLE,
      PRINCIPLE,
      ROOT_PRINCIPLE,
    ]);
  });

  it("does not point a principle at itself", () => {
    const directories = directoriesIn(["/r/.git", PRINCIPLE, ROOT_PRINCIPLE]);

    expect(principlesOf(PRINCIPLE, directories(PRINCIPLE))).toStrictEqual([ROOT_PRINCIPLE]);
  });

  it("stops at the repository root", () => {
    const directories = directoriesIn(["/r/.git", "/PRINCIPLE.md"]);
    const file = "/r/libs/h56m/src/a.ts";

    expect(principlesOf(file, directories(file))).toStrictEqual([]);
  });

  it("ignores relative paths", () => {
    expect(directoriesOf("libs/msch/src/a.ts")).toStrictEqual([]);
  });
});

describe("instruction", () => {
  it("names every file to read", () => {
    const text = instruction([PRINCIPLE, ROOT_PRINCIPLE]);

    expect(text).toContain(PRINCIPLE);
    expect(text).toContain(ROOT_PRINCIPLE);
  });
});
