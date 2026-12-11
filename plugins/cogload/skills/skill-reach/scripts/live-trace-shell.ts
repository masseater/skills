import { Array as Arr, Option, Predicate, String as Str, pipe } from "effect";
import { parse } from "shell-quote";
import type { ParseEntry } from "shell-quote";

/** @hime5 cogload.skill-reach.live-trace-shell.none */
const NONE = 0;
/** @hime5 cogload.skill-reach.live-trace-shell.step */
const STEP = 1;
/** @hime5 cogload.skill-reach.live-trace-shell.last */
const LAST = -1;
/** @hime5 cogload.skill-reach.live-trace-shell.read-only-programs */
const READ_ONLY_PROGRAMS: ReadonlySet<string> = new Set([
  "ls",
  "cat",
  "head",
  "tail",
  "grep",
  "rg",
  "find",
  "wc",
  "pwd",
  "tree",
  "jq",
  "echo",
  "cd",
  "sort",
  "uniq",
  "cut",
  "basename",
  "dirname",
  "test",
  "true",
]);
/** @hime5 cogload.skill-reach.live-trace-shell.read-only-git-subcommands */
const READ_ONLY_GIT_SUBCOMMANDS: ReadonlySet<string> = new Set([
  "log",
  "status",
  "diff",
  "show",
  "ls-files",
  "grep",
  "rev-parse",
  "branch",
  "remote",
]);
/** @hime5 cogload.skill-reach.live-trace-shell.separators */
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);
/** @hime5 cogload.skill-reach.live-trace-shell.redirects */
const REDIRECTS: ReadonlySet<string> = new Set([">", ">>", ">|", "&>", "&>>"]);

const basenameOf = (word: string): string =>
  pipe(
    word,
    Str.split("/"),
    Arr.filter(Str.isNonEmpty),
    Arr.last,
    Option.getOrElse(() => ""),
  );

const isAssignmentWord = (word: string): boolean => {
  const eq = Str.indexOf("=")(word);
  if (Option.isNone(eq) || eq.value === NONE) {
    return false;
  }
  const name = Str.slice(NONE, eq.value)(word);
  return pipe(
    Arr.fromIterable(name),
    Arr.every(
      (char) =>
        (char >= "A" && char <= "Z") ||
        (char >= "a" && char <= "z") ||
        (char >= "0" && char <= "9") ||
        char === "_",
    ),
  );
};

const isReadOnlyProgram = (program: string, args: readonly string[]): boolean => {
  if (READ_ONLY_PROGRAMS.has(program)) {
    return true;
  }
  if (program === "sed") {
    return Option.contains(Arr.head(args), "-n");
  }
  if (program === "git") {
    return Option.exists(Arr.head(args), (sub) => READ_ONLY_GIT_SUBCOMMANDS.has(sub));
  }
  return false;
};

const isReadOnlySegment = (words: readonly string[]): boolean => {
  const firstIndex = Arr.findFirstIndex(words, (word) => !isAssignmentWord(word));
  if (Option.isNone(firstIndex)) {
    return true;
  }
  const program = basenameOf(words[firstIndex.value] ?? "");
  const args = Arr.drop(words, firstIndex.value + STEP);
  return isReadOnlyProgram(program, args);
};

/** @hime5 cogload.skill-reach.live-trace-shell.line-scan */
interface LineScan {
  readonly segments: readonly (readonly string[])[];
  readonly current: readonly string[];
  readonly redirecting: boolean;
}

const EMPTY_SCAN: LineScan = { segments: [], current: [], redirecting: false };

const trimStderrFd = (words: readonly string[]): readonly string[] => {
  if (words.at(LAST) === "2") {
    return Arr.dropRight(words, STEP);
  }
  return words;
};

const flushCurrent = (
  segments: readonly (readonly string[])[],
  current: readonly string[],
): readonly (readonly string[])[] => {
  if (Arr.isReadonlyArrayNonEmpty(current)) {
    return [...segments, current];
  }
  return segments;
};

const stepOpEntry = (scan: LineScan, op: string): Option.Option<LineScan> => {
  if (REDIRECTS.has(op)) {
    return Option.some({ ...scan, current: trimStderrFd(scan.current), redirecting: true });
  }
  if (SEPARATORS.has(op)) {
    return Option.some({
      segments: flushCurrent(scan.segments, scan.current),
      current: [],
      redirecting: false,
    });
  }
  return Option.some(scan);
};

const stepEntry = (scan: LineScan, entry: ParseEntry): Option.Option<LineScan> => {
  if (Predicate.isString(entry)) {
    if (scan.redirecting) {
      return Option.liftPredicate({ ...scan, redirecting: false }, () => entry === "/dev/null");
    }
    return Option.some({ ...scan, current: [...scan.current, entry] });
  }
  if ("op" in entry) {
    return stepOpEntry(scan, entry.op);
  }
  return Option.some(scan);
};

const segmentsOfLine = (line: string): Option.Option<readonly (readonly string[])[]> => {
  let scanned: Option.Option<LineScan> = Option.some(EMPTY_SCAN);
  for (const entry of parse(line, (key) => `$${key}`)) {
    scanned = pipe(
      scanned,
      Option.flatMap((scan) => stepEntry(scan, entry)),
    );
  }
  return pipe(
    scanned,
    Option.filter((scan) => !scan.redirecting),
    Option.map((scan) => flushCurrent(scan.segments, scan.current)),
  );
};

const isReadOnlyLine = (line: string): boolean =>
  pipe(
    segmentsOfLine(line),
    Option.exists((segments) => pipe(segments, Arr.every(isReadOnlySegment))),
  );

export const readsOnly = (command: string): boolean => {
  const lines = pipe(command, Str.split("\n"), Arr.map(Str.trim), Arr.filter(Str.isNonEmpty));
  return Arr.isReadonlyArrayNonEmpty(lines) && pipe(lines, Arr.every(isReadOnlyLine));
};

const isMarkdownPath = (word: string): boolean =>
  Str.endsWith(".md")(word) && word !== ".md" && !Str.endsWith("/.md")(word);

export const markdownPathsInCommand = (command: string): readonly string[] => {
  const entries: readonly ParseEntry[] = parse(command, (key) => `$${key}`);
  return pipe(entries, Arr.filter(Predicate.isString), Arr.filter(isMarkdownPath));
};
