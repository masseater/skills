import { Array as Arr, pipe } from "effect";
import type { PhrasingContent, RootContent } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { toString } from "mdast-util-to-string";
import { gfm } from "micromark-extension-gfm";

/** @hime5 cogload.gitbook-pages.inline.inline */
export type Inline =
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "code"; readonly text: string }
  | { readonly type: "strong"; readonly children: readonly Inline[] }
  | { readonly type: "em"; readonly children: readonly Inline[] }
  | { readonly type: "del"; readonly children: readonly Inline[] }
  | { readonly type: "link"; readonly href: string; readonly children: readonly Inline[] }
  | { readonly type: "image"; readonly src: string; readonly alt: string }
  | { readonly type: "break" };

const parseGfm = (text: string) =>
  fromMarkdown(text, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });

const convertPhrasing = (nodes: readonly PhrasingContent[]): readonly Inline[] =>
  Arr.flatMap(nodes, (node): readonly Inline[] => {
    switch (node.type) {
      case "text":
        return [{ type: "text", text: node.value }];
      case "inlineCode":
        return [{ type: "code", text: node.value }];
      case "strong":
        return [{ type: "strong", children: convertPhrasing(node.children) }];
      case "emphasis":
        return [{ type: "em", children: convertPhrasing(node.children) }];
      case "delete":
        return [{ type: "del", children: convertPhrasing(node.children) }];
      case "link":
        return [{ type: "link", href: node.url, children: convertPhrasing(node.children) }];
      case "image":
        return [{ type: "image", src: node.url, alt: node.alt ?? "" }];
      case "break":
        return [{ type: "break" }];
      case "html":
        return [{ type: "text", text: node.value }];
      default: {
        const value = toString(node);
        return value === "" ? [] : [{ type: "text", text: value }];
      }
    }
  });

const fromRootContent = (node: RootContent): readonly Inline[] => {
  if (node.type === "paragraph") {
    return convertPhrasing(node.children);
  }
  const value = toString(node);
  return value === "" ? [] : [{ type: "text", text: value }];
};

export const parseInline = (text: string): readonly Inline[] => {
  const tree = parseGfm(text);
  return pipe(
    tree.children,
    Arr.flatMap((child, index) =>
      index === 0
        ? fromRootContent(child)
        : [{ type: "break" } as const, ...fromRootContent(child)],
    ),
  );
};

export const plainText = (text: string): string => toString(parseGfm(text));
