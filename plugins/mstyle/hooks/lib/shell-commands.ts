import { Array as Arr, Option, Predicate, String as Str, pipe } from "effect";
import { parse } from "shell-quote";
import type { ParseEntry } from "shell-quote";

/** @hime5 mstyle.hooks.lib.shell-commands.redirects */
const REDIRECTS: ReadonlySet<string> = new Set([">", ">>", ">|", "&>", "&>>"]);
/** @hime5 mstyle.hooks.lib.shell-commands.separators */
const SEPARATORS: ReadonlySet<string> = new Set([";", "&&", "||", "|", "&", "|&", "(", ")", ";;"]);
/** @hime5 mstyle.hooks.lib.shell-commands.shells */
const SHELLS: ReadonlySet<string> = new Set(["sh", "bash", "zsh", "dash"]);
/** @hime5 mstyle.hooks.lib.shell-commands.script-flag */
const SCRIPT_FLAG = "-c";
/** @hime5 mstyle.hooks.lib.shell-commands.max-nesting */
const MAX_NESTING = 4;
/** @hime5 mstyle.hooks.lib.shell-commands.next */
const NEXT = 1;
/** @hime5 mstyle.hooks.lib.shell-commands.top-level */
const TOP_LEVEL = 0;

/** @hime5 mstyle.hooks.lib.shell-commands.simple */
export interface Simple {
  readonly words: readonly string[];
  readonly redirectTargets: readonly string[];
}

/** @hime5 mstyle.hooks.lib.shell-commands.program */
export interface Program {
  readonly name: string;
  readonly args: readonly string[];
}

/** @hime5 mstyle.hooks.lib.shell-commands.building */
interface Building {
  readonly done: readonly Simple[];
  readonly current: Simple;
  readonly redirecting: boolean;
}

const EMPTY: Simple = { words: [], redirectTargets: [] };

const posixBasename = (filePath: string): string => {
  const parts = pipe(filePath, Str.split("/"), Arr.filter(Str.isNonEmpty));
  return pipe(
    Arr.last(parts),
    Option.getOrElse(() => {
      if (Str.includes("/")(filePath)) {
        return "/";
      }
      return "";
    }),
  );
};

const isAsciiLetter = (char: string): boolean =>
  (char >= "A" && char <= "Z") || (char >= "a" && char <= "z");

const isAsciiDigit = (char: string): boolean => char >= "0" && char <= "9";

const isShellAssignment = (word: string): boolean =>
  pipe(
    Str.indexOf("=")(word),
    Option.filter((equals) => equals > TOP_LEVEL),
    Option.map((equals) => Str.slice(TOP_LEVEL, equals)(word)),
    Option.exists((name) => {
      const chars = Arr.fromIterable(name);
      return (
        Arr.head(chars).pipe(Option.exists((first) => isAsciiLetter(first) || first === "_")) &&
        pipe(
          chars,
          Arr.every((char) => isAsciiLetter(char) || isAsciiDigit(char) || char === "_"),
        )
      );
    }),
  );

const opOf = (entry: ParseEntry): Option.Option<string> => {
  if (!Predicate.isString(entry) && "op" in entry) {
    return Option.some(entry.op);
  }
  return Option.none();
};

const isBlank = (simple: Simple): boolean =>
  Arr.isReadonlyArrayEmpty(simple.words) && Arr.isReadonlyArrayEmpty(simple.redirectTargets);

const flushed = (state: Building): Building => {
  if (isBlank(state.current)) {
    return state;
  }
  return { ...state, done: [...state.done, state.current], current: EMPTY };
};

const separatedBy = (state: Building, op: string): Building => {
  if (SEPARATORS.has(op)) {
    return flushed(state);
  }
  return state;
};

const withOp = (state: Building, op: string): Building => ({
  ...separatedBy(state, op),
  redirecting: REDIRECTS.has(op),
});

const withWord = (state: Building, word: string): Building => {
  const { current } = state;
  if (state.redirecting) {
    const redirectTargets = [...current.redirectTargets, word];
    return { ...state, current: { ...current, redirectTargets }, redirecting: false };
  }
  return { ...state, current: { ...current, words: [...current.words, word] }, redirecting: false };
};

const stepped = (state: Building, entry: ParseEntry): Building => {
  const op = opOf(entry);
  if (Option.isSome(op)) {
    return withOp(state, op.value);
  }
  if (Predicate.isString(entry)) {
    return withWord(state, entry);
  }
  return state;
};

const simpleCommands = (entries: readonly ParseEntry[]): readonly Simple[] => {
  const start: Building = { done: [], current: EMPTY, redirecting: false };
  const [end] = pipe(
    entries,
    Arr.mapAccum(start, (state, entry) => [stepped(state, entry), entry]),
  );
  return flushed(end).done;
};

const keepVariable = (key: string): string => `$${key}`;

const programAt = (words: readonly string[], index: number): Option.Option<Program> =>
  pipe(
    Arr.get(words, index),
    Option.map((first) => ({
      name: posixBasename(first),
      args: Arr.drop(words, index + NEXT),
    })),
  );

export const programOf = (words: readonly string[]): Option.Option<Program> =>
  pipe(
    Arr.findFirstIndex(words, (word) => !isShellAssignment(word)),
    Option.flatMap((index) => programAt(words, index)),
  );

const scriptOf = (program: Program): Option.Option<string> =>
  pipe(
    Arr.findFirstIndex(program.args, (arg) => arg === SCRIPT_FLAG),
    Option.flatMap((at) => Arr.get(program.args, at + NEXT)),
  );

const nestedScripts = (simple: Simple): readonly string[] =>
  pipe(
    programOf(simple.words),
    Option.filter((program) => SHELLS.has(program.name)),
    Option.flatMap(scriptOf),
    Option.toArray,
  );

const commandsAt = (command: string, depth: number): readonly Simple[] => {
  const own = simpleCommands(parse(command, keepVariable));
  if (depth >= MAX_NESTING) {
    return own;
  }
  const nested = pipe(
    own,
    Arr.flatMap(nestedScripts),
    Arr.flatMap((script) => commandsAt(script, depth + NEXT)),
  );
  return [...own, ...nested];
};

export const allSimpleCommands = (command: string): readonly Simple[] =>
  commandsAt(command, TOP_LEVEL);
