import { Array as Arr, String as Str, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import {
  directoriesOf,
  inPrincipleSession,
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

const entry = (type: string, content: string): string =>
  `{"type":"${type}","message":{"content":${content}}}`;

const quoted = (text: string): string => `"${pipe(text, Str.replaceAll('"', String.raw`\"`))}"`;

const user = (text: string): string => entry("user", quoted(text));

const userBlocks = (blocks: string): string => entry("user", blocks);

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

describe("inPrincipleSession", () => {
  it("opens on the slash command the owner typed", () => {
    expect(inPrincipleSession(user("<command-name>/do-principle</command-name>"))).toBe(true);
    expect(
      inPrincipleSession(
        userBlocks(`[{"type":"text","text":"/mstyle-principles:do-principle msch"}]`),
      ),
    ).toBe(true);
  });

  it("opens on the owner's message in a project thread", () => {
    expect(
      inPrincipleSession(
        user('<message from="human" trust="principal" author="x">/do-principle msch</message>'),
      ),
    ).toBe(true);
    expect(
      inPrincipleSession(user('<cited id="c" author="user" name="x">/do-principle</cited>')),
    ).toBe(true);
  });

  it("stays closed for tool results and messages that are not the owner's", () => {
    expect(
      inPrincipleSession(userBlocks(`[{"type":"tool_result","content":"/do-principle"}]`)),
    ).toBe(false);
    expect(
      inPrincipleSession(user('<message from="agent" trust="relay">/do-principle</message>')),
    ).toBe(false);
    expect(inPrincipleSession(entry("assistant", "/do-principle"))).toBe(false);
    expect(inPrincipleSession("not json\n")).toBe(false);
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
