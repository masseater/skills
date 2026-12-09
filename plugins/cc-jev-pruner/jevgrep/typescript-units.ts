import { Array as Arr, Option, String as Str, pipe } from "effect";
import { NodeFlags } from "typescript/ast";
import type { ClassElement, DeclarationName, Node, SourceFile, Statement } from "typescript/ast";
import { isClassDeclaration, isDeclarationStatement, isVariableStatement } from "typescript/ast/is";
import { getLeadingCommentRanges, getTrailingCommentRanges } from "typescript/ast/scanner";
import type { CommentRange } from "typescript/ast/scanner";
import { getNameOfDeclaration } from "typescript/ast/utils";

import type { NamedRange } from "#jevgrep/python-units.ts";
import type { Range } from "#jevgrep/types.ts";

/** @hime5 cc-jev-pruner.jevgrep-typescript-units.one */
const ONE = 1;
/** @hime5 cc-jev-pruner.jevgrep-typescript-units.two */
const TWO = 2;
/** @hime5 cc-jev-pruner.jevgrep-typescript-units.doc-length */
const DOC_LENGTH = 3;
/** @hime5 cc-jev-pruner.jevgrep-typescript-units.empty-doc-length */
const EMPTY_DOC_LENGTH = 4;
/** @hime5 cc-jev-pruner.jevgrep-typescript-units.checked-outside-parser */
const CHECKED_OUTSIDE_PARSER: readonly string[] = Str.split(" ")(
  "1206 1486 8002 8003 8004 8005 8006 8008 8009 8010 8011 8012 8013 8016 8017 8037 8038",
);

/** @hime5 cc-jev-pruner.jevgrep-typescript-units.type-script-units */
export interface TypeScriptUnits {
  readonly units: readonly NamedRange[];
  readonly comments: readonly Range[];
  readonly syntax: boolean;
}

/** @hime5 cc-jev-pruner.jevgrep-typescript-units.diagnostic */
export interface Diagnostic {
  readonly code: number;
  readonly pos: number;
}

/** @hime5 cc-jev-pruner.jevgrep-typescript-units.reading */
export interface Reading {
  readonly file: SourceFile;
  readonly source: string;
}

const reparsed = (node: Node): boolean => Math.floor(node.flags / NodeFlags.Reparsed) % TWO === ONE;

const lineOf = (reading: Reading, position: number): number =>
  reading.file.getLineAndCharacterOfPosition(position).line + ONE;

const textOf = (reading: Reading, name: DeclarationName | undefined): string =>
  pipe(
    Option.fromUndefinedOr(name),
    Option.map((value) => value.getText(reading.file)),
    Option.filter(Str.isNonEmpty),
    Option.getOrElse(() => "source"),
  );

const statementName = (reading: Reading, node: Statement): string => {
  if (isVariableStatement(node)) {
    return pipe(
      node.declarationList.declarations,
      Arr.map((declaration) => declaration.name.getText(reading.file)),
      Arr.join(", "),
    );
  }
  if (isDeclarationStatement(node)) {
    return textOf(reading, getNameOfDeclaration(node));
  }
  return "source";
};

const nodeRange = (reading: Reading, node: Node): Range => {
  const start = node.getStart(reading.file);
  return {
    startLine: lineOf(reading, start),
    endLine: lineOf(reading, Math.max(start, node.end - ONE)),
  };
};

/** @hime5 cc-jev-pruner.jevgrep-typescript-units.owner */
interface Owner {
  readonly prefix: string;
  readonly headers: readonly Range[];
}

const memberUnits = (
  reading: Reading,
  owner: Owner,
  members: readonly ClassElement[],
): readonly NamedRange[] =>
  pipe(
    members,
    Arr.flatMap((member) => [
      {
        name: `${owner.prefix}${textOf(reading, getNameOfDeclaration(member))}`,
        ...nodeRange(reading, member),
        ownerHeaders: owner.headers,
      },
    ]),
  );

const classUnits = (reading: Reading, node: Statement, name: string): readonly NamedRange[] => {
  if (!isClassDeclaration(node)) {
    return [{ name, ...nodeRange(reading, node), ownerHeaders: [] }];
  }
  const members = pipe(
    node.members,
    Arr.filter((member) => !reparsed(member)),
  );
  if (!Arr.isReadonlyArrayNonEmpty(members)) {
    return [{ name, ...nodeRange(reading, node), ownerHeaders: [] }];
  }
  const start = lineOf(reading, node.getStart(reading.file));
  const first = lineOf(reading, Arr.headNonEmpty(members).getStart(reading.file));
  const header = pipe(
    Option.some({ startLine: start, endLine: first - ONE }),
    Option.filter(() => first > start),
  );
  const headers = Option.toArray(header);
  return [
    ...pipe(
      header,
      Option.map((range) => ({ name: `${name}.context`, ...range, ownerHeaders: headers })),
      Option.toArray,
    ),
    ...memberUnits(reading, { prefix: `${name}.`, headers }, members),
  ];
};

const commentRanges = (reading: Reading, node: Node): readonly CommentRange[] => [
  ...(getLeadingCommentRanges(reading.source, node.getFullStart()) ?? []),
  ...(getTrailingCommentRanges(reading.source, node.end) ?? []),
];

const isDoc = (reading: Reading, comment: CommentRange): boolean =>
  Str.slice(comment.pos, comment.pos + DOC_LENGTH)(reading.source) === "/**" &&
  Str.slice(comment.pos, comment.pos + EMPTY_DOC_LENGTH)(reading.source) !== "/**/";

const collectComments = (reading: Reading): readonly CommentRange[] => {
  const found: CommentRange[] = [];
  const visit = (node: Node): false => {
    if (!reparsed(node)) {
      found.push(...commentRanges(reading, node));
      node.forEachChild(visit);
    }
    return false;
  };
  visit(reading.file);
  return pipe(
    found,
    Arr.dedupeWith((left, right) => left.pos === right.pos && left.end === right.end),
  );
};

const hasSyntaxError = (
  reading: Reading,
  comments: readonly CommentRange[],
  diagnostics: readonly Diagnostic[],
): boolean => {
  const docs = pipe(
    comments,
    Arr.filter((comment) => isDoc(reading, comment)),
  );
  return pipe(
    diagnostics,
    Arr.some(
      ({ code, pos }) =>
        !Arr.contains(CHECKED_OUTSIDE_PARSER, String(code)) &&
        !pipe(
          docs,
          Arr.some((comment) => comment.pos <= pos && pos < comment.end),
        ),
    ),
  );
};

export const analyze = (reading: Reading, diagnostics: readonly Diagnostic[]): TypeScriptUnits => {
  const comments = collectComments(reading);
  const syntax = hasSyntaxError(reading, comments, diagnostics);
  const units = pipe(
    reading.file.statements,
    Arr.filter((statement) => !syntax && !reparsed(statement)),
    Arr.flatMap((statement) => classUnits(reading, statement, statementName(reading, statement))),
  );
  return {
    units,
    syntax,
    comments: pipe(
      comments,
      Arr.map((comment) => ({
        startLine: lineOf(reading, comment.pos),
        endLine: lineOf(reading, comment.end - ONE),
      })),
    ),
  };
};
