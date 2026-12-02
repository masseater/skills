import { describe, expect, it } from "vite-plus/test";

import { assertSafeLink, isExternalLink, resolveInside } from "./links.ts";

describe("assertSafeLink", () => {
  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "vbscript:x",
    "data:text/html;base64,AAAA",
    "file:///etc/passwd",
  ])("refuses %s", (href) => {
    expect(() =>{  assertSafeLink(href, "a.md"); }).toThrow(
      "only http, https, mailto, tel and image data links",
    );
  });

  it.each([
    "https://example.com",
    "mailto:a@example.com",
    "tel:+810000",
    "data:image/png;base64,AAAA",
    "img/a.png",
    "#part",
    "/a",
  ])("keeps %s", (href) => {
    expect(() =>{  assertSafeLink(href, "a.md"); }).not.toThrow();
  });
});

describe("isExternalLink", () => {
  it("tells a scheme from a relative path", () => {
    expect([isExternalLink("https://a"), isExternalLink("a/b:c.png")]).toEqual([true, false]);
  });
});

describe("resolveInside", () => {
  it("joins a path under the document folder", () => {
    expect(resolveInside("sub", "../img/a.png", "sub/a.md")).toBe("img/a.png");
  });

  it.each(["../x.png", "../../etc/hostname", "a/../../x"])("refuses %s", (target) => {
    expect(() => resolveInside("", target, "a.md")).toThrow("outside the document folder");
  });
});
