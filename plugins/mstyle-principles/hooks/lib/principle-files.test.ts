import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import {
  directoriesOf,
  instruction,
  principleIn,
  principlesOf,
  rootMarkerIn,
} from "./principle-files.ts";
import type { Directory } from "./principle-files.ts";

/** @hime5 mstyle-principles.hooks.lib.principle-files.test.principle */
const PRINCIPLE = "/r/libs/msch/PRINCIPLE.md";
/** @hime5 mstyle-principles.hooks.lib.principle-files.test.root-principle */
const ROOT_PRINCIPLE = "/r/PRINCIPLE.md";
/** @hime5 mstyle-principles.hooks.lib.principle-files.test.feature-principle */
const FEATURE_PRINCIPLE = "/r/libs/msch/src/features/PRINCIPLE.md";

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
