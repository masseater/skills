import {
  Array as Arr,
  Effect,
  Option,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { Digest } from "effect/crypto";

import { deliveredOf, keyOf, portable } from "./skill-body.ts";
import type { Delivered } from "./skill-body.ts";
import { decodeLine, decodeTextBlock, decodeToolUse } from "./transcript-lines.ts";
import type {
  AssistantLine,
  BoundaryLine,
  HookContext,
  Line,
  MetaLine,
  ReattachedSkills,
} from "./transcript-lines.ts";

/** @hime5 mstyle.hooks.lib.invoked-skills.sha-length */
const SHA_LENGTH = 12;
/** @hime5 mstyle.hooks.lib.invoked-skills.next */
const NEXT = 1;
/** @hime5 mstyle.hooks.lib.invoked-skills.marker */
const MARKER =
  /<skill-refresh name="(?<name>[^"]+)" sha="[0-9a-f]+">\nBase directory for this skill: (?<dir>[^\n]+)\n\n(?<body>[\s\S]*?)\n<\/skill-refresh>/gu;

/** @hime5 mstyle.hooks.lib.invoked-skills.invoked-skill */
const InvokedSkill = Schema.Struct({
  name: Schema.String,
  dir: Schema.String,
  delivered: Schema.optionalKey(Schema.String),
  asked: Schema.optionalKey(Schema.String),
  uuid: Schema.String,
  order: Schema.Finite,
});

export type Invoked = typeof InvokedSkill.Type;

/** @hime5 mstyle.hooks.lib.invoked-skills.invoked-skills */
export const InvokedSkills = Schema.Struct({
  offset: Schema.Finite,
  order: Schema.Finite,
  pending: Schema.Record(Schema.String, Schema.String),
  skills: Schema.Record(Schema.String, InvokedSkill),
});

export type InvokedState = typeof InvokedSkills.Type;

export const NO_SKILLS: InvokedState = { offset: 0, order: 0, pending: {}, skills: {} };

/** @hime5 mstyle.hooks.lib.invoked-skills.worth-decoding */
const WORTH_DECODING =
  /"name":\s*"Skill"|"sourceToolUseID"|"compact_boundary"|"invoked_skills"|<skill-refresh /u;

/** @internal */
export const shaOf = Effect.fn("shaOf")(function* shaOf(text: string) {
  const digest = yield* Digest.Digest;
  const bytes = new TextEncoder().encode(text);
  const hex = yield* digest.digestHex(Digest.sha256, bytes);
  return Str.takeLeft(hex, SHA_LENGTH);
});

/** @hime5 mstyle.hooks.lib.invoked-skills.delivery */
interface Delivery {
  readonly name: string;
  readonly delivered: Delivered;
  readonly uuid: string;
}

const askedBefore = (state: InvokedState, key: string): Partial<Pick<Invoked, "asked">> =>
  pipe(
    Rec.get(state.skills, key),
    Option.flatMap((before) => Option.fromUndefinedOr(before.asked)),
    Option.match({ onNone: () => ({}), onSome: (asked) => ({ asked }) }),
  );

const deliver = Effect.fn("deliver")(function* deliver(state: InvokedState, delivery: Delivery) {
  const { dir, body } = delivery.delivered;
  const sha = yield* shaOf(portable(body, dir));
  const key = keyOf(dir);
  const order = state.order + NEXT;
  const entry: Invoked = {
    name: delivery.name,
    dir,
    delivered: sha,
    ...askedBefore(state, key),
    uuid: delivery.uuid,
    order,
  };
  return { ...state, order, skills: Rec.set(state.skills, key, entry) } satisfies InvokedState;
});

const deliverAll = Effect.fn("deliverAll")(function* deliverAll(
  state: InvokedState,
  deliveries: readonly Delivery[],
) {
  return yield* Effect.reduce(
    deliveries,
    () => state,
    (before, delivery) => deliver(before, delivery),
  );
});

const textOfContent = (content: string | readonly unknown[]): string => {
  if (Predicate.isString(content)) {
    return content;
  }
  return pipe(
    content,
    Arr.map((block) => decodeTextBlock(block)),
    Arr.getSomes,
    Arr.map((block) => block.text),
    Arr.join("\n"),
  );
};

const lastSegment = (dir: string): string =>
  pipe(
    Str.split("/")(dir),
    Arr.last,
    Option.getOrElse(() => dir),
  );

const called = (state: InvokedState, line: AssistantLine): InvokedState => {
  const calls = pipe(
    line.message.content,
    Arr.map((item) => decodeToolUse(item)),
    Arr.getSomes,
  );
  const pending = Arr.reduce(calls, state.pending, (before, call) =>
    Rec.set(before, call.id, call.input.skill),
  );
  return { ...state, pending };
};

const loaded = Effect.fn("loaded")(function* loaded(state: InvokedState, line: MetaLine) {
  const delivered = deliveredOf(textOfContent(line.message.content));
  if (Option.isNone(delivered)) {
    return state;
  }
  const name = pipe(
    Rec.get(state.pending, line.sourceToolUseID),
    Option.getOrElse(() => lastSegment(delivered.value.dir)),
  );
  const rest = { ...state, pending: Rec.remove(state.pending, line.sourceToolUseID) };
  return yield* deliver(rest, { name, delivered: delivered.value, uuid: line.uuid });
});

const preservedOf = (line: BoundaryLine): ReadonlySet<string> =>
  pipe(
    Option.fromUndefinedOr(line.compactMetadata),
    Option.flatMap((metadata) => Option.fromUndefinedOr(metadata.preservedMessages)),
    Option.match({
      onNone: (): ReadonlySet<string> => new Set<string>(),
      onSome: (preserved) => new Set(preserved.uuids),
    }),
  );

const dropped = (entry: Invoked): Invoked => {
  const { delivered: _gone, ...rest } = entry;
  return rest;
};

const compacted = (state: InvokedState, line: BoundaryLine): InvokedState => {
  const kept = preservedOf(line);
  const skills = pipe(
    state.skills,
    Rec.map((entry) => {
      if (kept.has(entry.uuid)) {
        return entry;
      }
      return dropped(entry);
    }),
  );
  return { ...state, skills };
};

const reattachedDeliveries = (uuid: string, attachment: ReattachedSkills): readonly Delivery[] =>
  pipe(
    attachment.skills,
    Arr.flatMap((skill) =>
      pipe(
        deliveredOf(skill.content),
        Option.map((delivered) => ({ name: skill.name, delivered, uuid })),
        Option.toArray,
      ),
    ),
  );

const markerDelivery = (found: RegExpMatchArray, uuid: string): readonly Delivery[] => {
  const { name, dir, body } = found.groups ?? {};
  if (Predicate.isUndefined(name) || Predicate.isUndefined(dir) || Predicate.isUndefined(body)) {
    return [];
  }
  return [{ name, delivered: { dir, body: Str.trim(body) }, uuid }];
};

const markersIn = (text: string, uuid: string): readonly Delivery[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(MARKER)(text)),
    Arr.flatMap((found) => markerDelivery(found, uuid)),
  );

const markerDeliveries = (uuid: string, attachment: HookContext): readonly Delivery[] =>
  pipe(
    attachment.content,
    Arr.flatMap((text) => markersIn(text, uuid)),
  );

const applyLine = Effect.fn("applyLine")(function* applyLine(state: InvokedState, line: Line) {
  if (line.type === "assistant") {
    return called(state, line);
  }
  if (line.type === "user") {
    return yield* loaded(state, line);
  }
  if (line.type === "system") {
    return compacted(state, line);
  }
  const { attachment } = line;
  if (attachment.type === "invoked_skills") {
    return yield* deliverAll(state, reattachedDeliveries(line.uuid, attachment));
  }
  return yield* deliverAll(state, markerDeliveries(line.uuid, attachment));
});

/** @internal */
export const scanLines = Effect.fn("scanLines")(function* scanLines(
  state: InvokedState,
  text: string,
) {
  const lines = pipe(
    Str.split("\n")(text),
    Arr.filter((line) => WORTH_DECODING.test(line)),
  );
  return yield* Effect.reduce(
    lines,
    () => state,
    (before, raw) =>
      Option.match(decodeLine(raw), {
        onNone: () => Effect.succeed(before),
        onSome: (line) => applyLine(before, line),
      }),
  );
});
