import { describe, expect, it } from "vite-plus/test";
import { inPrincipleSession, instruction, principlesOf, touchesPrinciple } from "./principle.ts";

const PRINCIPLE = "/r/libs/msch/PRINCIPLE.md";

const user = (content: unknown): string => JSON.stringify({ type: "user", message: { content } });

const call = (toolName: string, filePath: string, command = "") => ({ toolName, filePath, command });

const existsIn =
  (files: readonly string[]) =>
  (candidate: string): boolean =>
    files.includes(candidate);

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
    expect(inPrincipleSession(user([{ type: "text", text: "/mstyle-principles:do-principle msch" }]))).toBe(true);
  });

  it("opens on the owner's message in a project thread", () => {
    expect(
      inPrincipleSession(user('<message from="human" trust="principal" author="x">/do-principle msch</message>')),
    ).toBe(true);
    expect(inPrincipleSession(user('<cited id="c" author="user" name="x">/do-principle</cited>'))).toBe(true);
  });

  it("stays closed for tool results and messages that are not the owner's", () => {
    expect(inPrincipleSession(user([{ type: "tool_result", content: "/do-principle" }]))).toBe(false);
    expect(inPrincipleSession(user('<message from="agent" trust="relay">/do-principle</message>'))).toBe(false);
    expect(inPrincipleSession(JSON.stringify({ type: "assistant", message: { content: "/do-principle" } }))).toBe(
      false,
    );
    expect(inPrincipleSession("not json\n")).toBe(false);
  });
});

describe("principlesOf", () => {
  it("finds every PRINCIPLE.md from the file up to the repository root", () => {
    const exists = existsIn(["/r/.git", PRINCIPLE, "/r/PRINCIPLE.md", "/r/libs/msch/src/features/PRINCIPLE.md"]);
    expect(principlesOf("/r/libs/msch/src/features/a.ts", exists)).toStrictEqual([
      "/r/libs/msch/src/features/PRINCIPLE.md",
      PRINCIPLE,
      "/r/PRINCIPLE.md",
    ]);
  });

  it("does not point a principle at itself", () => {
    expect(principlesOf(PRINCIPLE, existsIn(["/r/.git", PRINCIPLE, "/r/PRINCIPLE.md"]))).toStrictEqual([
      "/r/PRINCIPLE.md",
    ]);
  });

  it("stops at the repository root", () => {
    expect(principlesOf("/r/libs/h56m/src/a.ts", existsIn(["/r/.git", "/PRINCIPLE.md"]))).toStrictEqual([]);
  });

  it("ignores relative paths", () => {
    expect(principlesOf("libs/msch/src/a.ts", () => true)).toStrictEqual([]);
  });
});

describe("instruction", () => {
  it("names every file to read", () => {
    const text = instruction([PRINCIPLE, "/r/PRINCIPLE.md"]);
    expect(text).toContain(PRINCIPLE);
    expect(text).toContain("/r/PRINCIPLE.md");
  });
});
