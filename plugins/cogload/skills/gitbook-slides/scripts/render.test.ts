import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import type { Slide } from "./deck.ts";
import { render, script } from "./render.ts";

const slide = (title: string, notes: string): Slide => ({
  title,
  group: Option.none<string>(),
  source: `${title}.html`,
  className: "",
  body: "",
  notes,
});

describe("render", () => {
  it("writes every slide, its notes and its sidebar entry into one page", () => {
    const html = render({
      title: "Deck",
      css: ".slide{}",
      slides: [
        {
          ...slide("A", "<p>n</p>"),
          group: Option.some("G"),
          className: "cover",
          body: "<h1>A</h1>",
        },
      ],
    });

    expect(html).toContain('<section class="slide cover" id="slide-1" data-title="A"');
    expect(html).toContain('<div class="note"><p>n</p></div>');
    expect(html).toContain("<h2>G</h2>");
  });
});

describe("script", () => {
  it("joins the notes of every slide into one script in deck order", () => {
    const text = script({
      title: "Deck",
      css: "",
      slides: [slide("A", "<p>one &amp; two</p><p>three</p>"), slide("B", "<p>four</p>")],
    });

    expect(text).toBe("# Deck\n\n## 1. A\n\none & two\n\nthree\n\n## 2. B\n\nfour\n");
  });
});
