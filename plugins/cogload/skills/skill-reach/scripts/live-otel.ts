import { Array as Arr, Option, Predicate, Record as Rec, Schema, pipe } from "effect";

import type { OtelEvent } from "./live-score.ts";

const BATCH_PATH = /^\/v1\/batches\/(?<session>[^/]+)\//u;

const AnyValue = Schema.Struct({
  stringValue: Schema.optionalKey(Schema.String),
});
const Attribute = Schema.Struct({ key: Schema.String, value: AnyValue });
const Attributes = Schema.Array(Attribute);
const LogRecord = Schema.Struct({ attributes: Schema.optionalKey(Attributes) });
const LogRecords = LogRecord.pipe(Schema.Array);
const ScopeLogs = Schema.Struct({ logRecords: Schema.optionalKey(LogRecords) });
const ScopeLogsList = ScopeLogs.pipe(Schema.Array);
const ResourceLogs = Schema.Struct({ scopeLogs: Schema.optionalKey(ScopeLogsList) });
const LogsBody = Schema.Struct({ resourceLogs: Schema.Array(ResourceLogs) });
const decodeLogs = Schema.decodeUnknownOption(LogsBody);

export interface Received {
  readonly path: string;
  readonly body: unknown;
}

type Attrs = typeof Attributes.Type;

const attributeOf = (attributes: Attrs, key: string): string =>
  pipe(
    Arr.findFirst(attributes, (attribute) => attribute.key === key),
    Option.flatMap((attribute) => Option.fromUndefinedOr(attribute.value.stringValue)),
    Option.getOrElse(() => ""),
  );

const eventOf = (attributes: Attrs): OtelEvent => ({
  session: attributeOf(attributes, "session.id"),
  event: attributeOf(attributes, "event.name"),
  tool: attributeOf(attributes, "tool_name"),
});

export const otelEventsOf = (received: readonly Received[]): readonly OtelEvent[] =>
  pipe(
    received,
    Arr.filter((each) => each.path === "/v1/logs"),
    Arr.map((each) => decodeLogs(each.body)),
    Arr.getSomes,
    Arr.flatMap((body) => body.resourceLogs),
    Arr.flatMap((resource) => resource.scopeLogs ?? []),
    Arr.flatMap((scope) => scope.logRecords ?? []),
    Arr.map((record) => eventOf(record.attributes ?? [])),
  );

const kindsIn = (value: unknown): readonly string[] => {
  if (Arr.isArray(value)) {
    return pipe(value, Arr.flatMap(kindsIn));
  }
  if (!Predicate.isObject(value)) {
    return [];
  }
  const own = pipe(
    Rec.get(value as Readonly<Record<string, unknown>>, "kind"),
    Option.filter(Predicate.isString),
    Option.toArray,
  );
  return [...own, ...Arr.flatMap(Rec.values(value as Readonly<Record<string, unknown>>), kindsIn)];
};

const sessionOfPath = (path: string): Option.Option<string> =>
  pipe(
    Option.fromNullOr(BATCH_PATH.exec(path)),
    Option.flatMap((match) => Option.fromUndefinedOr(match.groups)),
    Option.flatMap((groups) => Rec.get(groups, "session")),
  );

export const batchKindsOf = (received: readonly Received[], session: string): readonly string[] =>
  pipe(
    received,
    Arr.filter((each) => Option.exists(sessionOfPath(each.path), (found) => found === session)),
    Arr.flatMap((each) => kindsIn(each.body)),
  );
