import { Option, Predicate, Record as Rec, Schema, pipe } from "./vendor/effect.js";

/** @hime5 cc-jev-pruner.hooks-bash-record.persisted-keys */
const PERSISTED_KEYS: ReadonlySet<string> = new Set(["persistedOutputPath", "persistedOutputSize"]);

/** @hime5 cc-jev-pruner.hooks-bash-record.record-fields */
const RecordFields = Schema.Struct({
  stdout: Schema.String,
  stderr: Schema.String,
  persistedOutputPath: Schema.optional(Schema.String),
});
const decodeRecord = Schema.decodeUnknownOption(RecordFields);

/** @hime5 cc-jev-pruner.hooks-bash-record.bash-record */
export interface BashRecord {
  readonly raw: Readonly<Record<string, unknown>>;
  readonly stdout: string;
  readonly stderr: string;
  readonly persisted: Option.Option<string>;
}

const rawOf = (result: unknown): Option.Option<Readonly<Record<string, unknown>>> =>
  pipe(
    Option.liftPredicate(result, (value) => Predicate.isObject(value)),
    Option.map((value) => Rec.fromEntries(Rec.toEntries(value))),
  );

export const recordOf = (result: unknown): Option.Option<BashRecord> =>
  Option.flatMap(rawOf(result), (raw) =>
    Option.map(decodeRecord(raw), (fields) => ({
      raw,
      stdout: fields.stdout,
      stderr: fields.stderr,
      persisted: Option.fromUndefinedOr(fields.persistedOutputPath),
    })),
  );

export const publishedRecord = (
  record: BashRecord,
  stdout: string,
): Readonly<Record<string, unknown>> => {
  const kept = pipe(
    record.raw,
    Rec.filter((_value, key) => !PERSISTED_KEYS.has(key)),
  );
  if (Option.isSome(record.persisted)) {
    return { ...kept, stdout, stderr: "" };
  }
  return { ...kept, stdout };
};
