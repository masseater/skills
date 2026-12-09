import { choiceOf, decide, gatewayFrom } from "./decision.ts";
import type { Answers, ChoiceAnswer, ChoiceQuestion, Decided, Gateway } from "./decision.ts";
import { now, readAtom, updateAtom } from "./engine.ts";
import type { Engine } from "./engine.ts";
import { record } from "./measure.ts";
import { EMPTY_REPORT } from "./report-state.ts";
import { compose, splitUnits } from "./select-lines.ts";
import type { Role, Unit } from "./select-lines.ts";
import {
  Array as Arr,
  Effect,
  Hash,
  MutableRef,
  Option,
  Record as Rec,
  String as Str,
  pipe,
} from "./vendor/effect.js";

/** @hime5 cogload.hooks.short-report.min-judged-units */
const MIN_JUDGED_UNITS = 6;
/** @hime5 cogload.hooks.short-report.confident */
export const CONFIDENT = 0.8;
/** @hime5 cogload.hooks.short-report.certain */
const CERTAIN = 1;
/** @hime5 cogload.hooks.short-report.kind-chars */
const KIND_CHARS = 6000;
/** @hime5 cogload.hooks.short-report.kept-limit */
const KEPT = 50;
/** @hime5 cogload.hooks.short-report.kept-before-new */
const KEPT_BEFORE_NEW = 49;
/** @hime5 cogload.hooks.short-report.none */
const NONE = 0;

const KIND: ChoiceQuestion = {
  type: "choice",
  instructions:
    "state.snippets.all is one message from an AI coding agent to its owner. What is this message mainly?",
  criteria: {
    report:
      "A report of work the agent did or is doing: steps taken, findings along the way, results",
    answer:
      "An answer to a question, an explanation, a proposal or other content the owner asked to read",
  },
};

const ROLE_CRITERIA: Readonly<Record<Role, string>> = {
  start: "States what work is about to begin, or the state things were in at the start",
  done: "States the final result, or the state after the work finished",
  ask: "Asks the owner a question, or requests a decision or confirmation",
  detail: "An intermediate step, a finding along the way, or supporting detail",
};

const roleInstructions = (ref: string): string =>
  `state.snippets holds the lines of one work report from an AI coding agent to its owner, in order. Consider only snippet "${ref}". Which role does this line play in the report?`;

/** @hime5 cogload.hooks.short-report.roles */
const ROLES: readonly string[] = Rec.keys(ROLE_CRITERIA);

const isRole = (value: string): value is Role => Arr.contains(ROLES, value);

const sureOf = (answer: ChoiceAnswer, choice: string): number =>
  pipe(
    Option.fromNullishOr(answer.probabilities),
    Option.flatMap(Rec.get(choice)),
    Option.getOrElse(() => CERTAIN),
  );

const refOf = (index: number): string => `s${index}`;

const judgedRefs = (units: readonly Unit[]): readonly (readonly [string, string])[] =>
  pipe(
    units,
    Arr.map((unit, index) => [unit, refOf(index)] as const),
    Arr.filter(([unit]) => unit.isJudged),
    Arr.map(([unit, ref]) => [ref, unit.text] as const),
  );

const isReport = (answers: Answers): boolean =>
  pipe(
    Rec.get(answers, "kind"),
    Option.exists((kind) => kind.choice === "report" && sureOf(kind, "report") >= CONFIDENT),
  );

const roleOf = (answer: ChoiceAnswer): Role => {
  if (!isRole(answer.choice)) {
    return "done";
  }
  if (answer.choice === "detail" && sureOf(answer, answer.choice) < CONFIDENT) {
    return "done";
  }
  return answer.choice;
};

const rolesOf = (units: readonly Unit[], answers: Answers): readonly Role[] =>
  pipe(
    units,
    Arr.map((unit, index): Role => {
      if (!unit.isJudged) {
        return "detail";
      }
      return Option.match(Rec.get(answers, refOf(index)), {
        onNone: (): Role => "done",
        onSome: roleOf,
      });
    }),
  );

const clearReport = (message: string): Effect.Effect<string, never, Engine> =>
  Effect.as(
    updateAtom("report", () => EMPTY_REPORT),
    message,
  );

const questionsOf = (
  refs: readonly (readonly [string, string])[],
): Record<string, ChoiceQuestion> =>
  pipe(
    refs,
    Arr.map(([ref]) => [ref, choiceOf(roleInstructions(ref), ROLE_CRITERIA)] as const),
    Rec.fromEntries,
    Rec.set("kind", KIND),
  );

/** @hime5 cogload.hooks.short-report.draft */
interface Draft {
  readonly message: string;
  readonly units: readonly Unit[];
}

const decideRoles = (
  draft: Draft,
  gateway: Option.Option<Gateway>,
): Effect.Effect<Option.Option<Decided>, never, Engine> => {
  const refs = judgedRefs(draft.units);
  const snippets = pipe(
    Rec.fromEntries(refs),
    Rec.set("all", Str.takeLeft(draft.message, KIND_CHARS)),
  );
  return decide(gateway, { snippets, questions: questionsOf(refs) });
};

const keepShort = Effect.fn("keepShort")(function* keepShort(draft: Draft, decided: Decided) {
  const { message, units } = draft;
  const composed = compose(units, rolesOf(units, decided.answers));
  const isShortened = composed.dropped > NONE && Str.isNonEmpty(composed.shown);
  const at = yield* now();
  yield* record({
    hook: "short-report",
    at,
    ms: decided.ms,
    chars: decided.chars,
    units: units.length,
    dropped: composed.dropped,
    isShortened,
  });
  if (!isShortened) {
    return yield* clearReport(message);
  }
  const { ask, dropped } = composed;
  yield* updateAtom("report", () => ({ ask: [...ask], full: message, dropped }));
  return composed.shown;
});

const shorten = Effect.fn("shorten")(function* shorten(
  gateway: Option.Option<Gateway>,
  message: string,
) {
  const units = splitUnits(message);
  const judged = pipe(
    units,
    Arr.filter((unit) => unit.isJudged),
  );
  if (judged.length < MIN_JUDGED_UNITS) {
    return yield* clearReport(message);
  }
  const draft: Draft = { message, units };
  const decided = yield* decideRoles(draft, gateway);
  const sure = pipe(
    decided,
    Option.filter(({ answers }) => isReport(answers)),
  );
  return yield* Option.match(sure, {
    onNone: () => clearReport(message),
    onSome: (found) => keepShort(draft, found),
  });
});

const keyOf = (text: string): string => `${text.length}:${Hash.string(text)}`;

/** @hime5 cogload.hooks.short-report.kept */
export type Kept = readonly (readonly [string, string])[];

/** @hime5 cogload.hooks.short-report.seen */
export interface Seen {
  readonly messages: MutableRef.MutableRef<Kept>;
  readonly latest: MutableRef.MutableRef<string>;
}

const remember = (seen: Seen, text: string): string => {
  const key = keyOf(text);
  MutableRef.update(seen.messages, (kept) =>
    pipe(
      kept,
      Arr.filter(([known]) => known !== key),
      Arr.append([key, text] as const),
      Arr.takeRight(KEPT),
    ),
  );
  MutableRef.set(seen.latest, key);
  return key;
};

const messageOf = (seen: Seen, key: string): Option.Option<string> =>
  pipe(
    MutableRef.get(seen.messages),
    Arr.findFirst(([known]) => known === key),
    Option.map(([, text]) => text),
  );

const keptShort =
  (key: string, short: string) =>
  (all: Readonly<Record<string, string>>): Record<string, string> =>
    pipe(Rec.toEntries(all), Arr.takeRight(KEPT_BEFORE_NEW), Rec.fromEntries, Rec.set(key, short));

export const makeSeen = (): Seen => ({
  messages: MutableRef.make<Kept>([]),
  latest: MutableRef.make(""),
});

export const shortTextOf = Effect.fn("shortTextOf")(function* shortTextOf(
  seen: Seen,
  text: string,
) {
  const key = remember(seen, text);
  const all = yield* readAtom("shown");
  return Rec.get(all, key);
});

/** @hime5 cogload.hooks.short-report.options */
export type Options = Readonly<Record<string, unknown>>;

export const shortenAnswer = Effect.fn("shortenAnswer")(function* shortenAnswer(
  options: Options,
  seen: Seen,
  answer: string,
) {
  const answered = keyOf(answer);
  const key = Option.getOrElse(
    Option.liftPredicate(answered, (found) => Option.isSome(messageOf(seen, found))),
    () => MutableRef.get(seen.latest),
  );
  const message = messageOf(seen, key);
  if (Option.isNone(message)) {
    return;
  }
  const gateway = yield* gatewayFrom(options);
  const short = yield* shorten(gateway, message.value);
  if (short !== message.value) {
    yield* updateAtom("shown", keptShort(key, short));
  }
});
