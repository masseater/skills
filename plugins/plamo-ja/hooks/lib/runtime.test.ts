import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Option, String as Str, pipe } from "effect";

import { isLocalUrl, serverArchive, serverArgs } from "./runtime.ts";

const nameOf = (platform: string, arch: string): Option.Option<string> =>
  Option.map(serverArchive(platform, arch), (archive) => archive.name);

/** @hime5 plamo-ja.hooks.lib.runtime.test.next */
const NEXT = 1;

const valueAfter = (args: readonly string[], flag: string): Option.Option<string> =>
  pipe(
    Arr.findFirstIndex(args, (arg) => arg === flag),
    Option.flatMap((index) => Arr.get(args, index + NEXT)),
  );

describe("serverArchive", () => {
  it("pins a llama.cpp build for Linux x64 and macOS arm64", () => {
    const linux = Option.getOrThrow(nameOf("linux", "x64"));
    const macos = Option.getOrThrow(nameOf("darwin", "arm64"));

    expect(Str.endsWith("ubuntu-x64.tar.gz")(linux)).toBe(true);
    expect(Str.endsWith("macos-arm64.tar.gz")(macos)).toBe(true);
  });

  it("has no build for other platforms", () => {
    expect(Option.isNone(serverArchive("win32", "x64"))).toBe(true);
    expect(Option.isNone(serverArchive("linux", "arm64"))).toBe(true);
  });
});

describe("isLocalUrl", () => {
  it("starts a server only for this machine", () => {
    expect(isLocalUrl("http://127.0.0.1:8000")).toBe(true);
    expect(isLocalUrl("http://localhost:8000")).toBe(true);
    expect(isLocalUrl("http://[::1]:8000")).toBe(true);
    expect(isLocalUrl("http://translate.example.com")).toBe(false);
  });
});

describe("serverArgs", () => {
  it("binds to loopback on the configured port", () => {
    const args = serverArgs("8123");

    expect(valueAfter(args, "--host")).toStrictEqual(Option.some("127.0.0.1"));
    expect(valueAfter(args, "--port")).toStrictEqual(Option.some("8123"));
  });

  it("exposes llama.cpp's Prometheus metrics so that translation time can be read", () => {
    expect(serverArgs("8123")).toContain("--metrics");
  });
});
