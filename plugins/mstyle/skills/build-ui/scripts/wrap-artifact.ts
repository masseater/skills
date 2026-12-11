import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Effect, FileSystem, Option, pipe } from "effect";
import { Argument, Command } from "effect/cli";
import { parse, serialize, serializeOuter } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

/** @hime5 mstyle.build-ui.wrap-artifact.version */
const VERSION = "0.0.0";

/** @hime5 mstyle.build-ui.wrap-artifact.child-node */
type ChildNode = DefaultTreeAdapterTypes.ChildNode;
/** @hime5 mstyle.build-ui.wrap-artifact.element */
type Element = DefaultTreeAdapterTypes.Element;
/** @hime5 mstyle.build-ui.wrap-artifact.parent-node */
type ParentNode = DefaultTreeAdapterTypes.ParentNode;

const isParent = (node: ChildNode | ParentNode): node is ParentNode => "childNodes" in node;

const isElement = (node: ChildNode | ParentNode): node is Element =>
  "tagName" in node && "childNodes" in node;

const matchedNode = (child: ChildNode, tag: string): readonly Element[] => {
  if (isElement(child) && child.tagName === tag) {
    return [child];
  }
  return [];
};

const elementsOf = (root: ParentNode, tag: string): readonly Element[] =>
  pipe(
    root.childNodes,
    Arr.flatMap((child) => {
      const matched = matchedNode(child, tag);
      if (isParent(child)) {
        return [...matched, ...elementsOf(child, tag)];
      }
      return matched;
    }),
  );

const withoutScripts = (node: ChildNode): Option.Option<ChildNode> => {
  if (isElement(node)) {
    if (node.tagName === "script") {
      return Option.none();
    }
    return Option.some({
      ...node,
      childNodes: pipe(node.childNodes, Arr.map(withoutScripts), Arr.getSomes),
    });
  }
  return Option.some(node);
};

const blocks = (document: DefaultTreeAdapterTypes.Document, tag: string): readonly string[] =>
  pipe(
    elementsOf(document, tag),
    Arr.map((element) => serializeOuter(element)),
  );

const bodyOf = (document: DefaultTreeAdapterTypes.Document): string =>
  pipe(
    elementsOf(document, "body"),
    Arr.head,
    Option.map((body) =>
      serialize({
        ...body,
        childNodes: pipe(body.childNodes, Arr.map(withoutScripts), Arr.getSomes),
      }),
    ),
    Option.getOrElse(() => ""),
  );

const wrapped = (html: string, title: string): string => {
  const document = parse(html);
  return [
    `<title>${title}</title>`,
    ...blocks(document, "style"),
    bodyOf(document),
    ...blocks(document, "script"),
  ].join("\n");
};

/** @hime5 mstyle.build-ui.wrap-artifact.command */
const command = Command.make(
  "wrap-artifact",
  {
    source: Argument.String("source").pipe(
      Argument.withDescription("The single-file index.html that the build wrote"),
    ),
    destination: Argument.String("destination").pipe(
      Argument.withDescription("The artifact HTML to write"),
    ),
    title: Argument.String("title").pipe(Argument.withDescription("The name of the app")),
  },
  Effect.fn("wrapArtifact")(function* wrapArtifact({ source, destination, title }) {
    const fs = yield* FileSystem.FileSystem;
    const html = yield* fs.readFileString(source);
    yield* fs.writeFileString(destination, wrapped(html, title));
  }),
);

command.pipe(Command.run({ version: VERSION }), runMain("wrap-artifact"));
