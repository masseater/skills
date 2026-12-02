import { fromInput, fromString, toBigInt, toNumber } from "./ByteSize.js";
import { fail, succeed } from "./Effect.js";
import { format, formatDate, formatJson } from "./Formatter.js";
import { setContent } from "./internal/schema/content.js";
import { filter, flatten, fromNullOr, fromNullishOr, fromUndefinedOr, getOrNull, getOrUndefined, match, some } from "./Option.js";
import { Class } from "./Pipeable.js";
import { hasProperty, isError, isNotUndefined, isObject } from "./Predicate.js";
import { BigInt as BigInt$1, Date, Number, String as String$1, decodeBase64, decodeBase64String, decodeBase64UrlString, decodeFormData, decodeHexString, decodeURLSearchParams, decodeUriComponent, encodeBase64, encodeBase64Url, encodeFormData, encodeHex, encodeURLSearchParams, encodeUriComponent, parseJson, passthrough as passthrough$1, stringifyJson, transform as transform$1, transformEffect as transformEffect$1, transformOptional as transformOptional$1, trim as trim$1 } from "./SchemaGetter.js";
import { InvalidValue } from "./SchemaIssue.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/SchemaTransformation.js
/**
* Constructs schema middleware from its decode and encode functions.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const Middleware = class extends Class {
	_tag = "Middleware";
	decode;
	encode;
	constructor(decode, encode) {
		super();
		this.decode = decode;
		this.encode = encode;
	}
	flip() {
		return new Middleware(this.encode, this.decode);
	}
};
const TypeId = "~effect/SchemaTransformation/Transformation";
/**
* Constructs a bidirectional schema transformation from its decode and encode getters.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const Transformation = class extends Class {
	[TypeId] = TypeId;
	_tag = "Transformation";
	decode;
	encode;
	constructor(decode, encode) {
		super();
		this.decode = decode;
		this.encode = encode;
	}
	flip() {
		return new Transformation(this.encode, this.decode);
	}
};
/**
* Returns `true` if `u` is a `Transformation` instance.
*
* **When to use**
*
* Use to check whether a value is already a schema transformation before
* wrapping it.
*
* **Details**
*
* - Pure predicate, no side effects.
* - Acts as a TypeScript type guard.
*
* **Example** (Checking a value)
*
* ```ts import.meta.vitest
* import { SchemaTransformation } from "effect"
*
* SchemaTransformation.isTransformation(SchemaTransformation.trim()) // => true
* SchemaTransformation.isTransformation({ decode: null, encode: null }) // => false
* ```
*
* @see {@link Transformation}
* @see {@link makeTransformation}
*
* @stability stable
* @category guards
* @since 4.0.0
*/
function isTransformation(u) {
	return hasProperty(u, TypeId) && u[TypeId] === TypeId;
}
/**
* Constructs a `Transformation` from an object with `decode` and `encode`
* `Getter`s. If the input is already a `Transformation`, returns it as-is.
*
* **When to use**
*
* Use when you already have schema getter instances and want to pair them into
* a schema transformation.
* - You want idempotent wrapping (won't double-wrap).
*
* **Details**
*
* - Returns the input unchanged if it is already a `Transformation`.
*
* **Example** (Wrapping existing getters)
*
* ```ts import.meta.vitest
* import { SchemaGetter, SchemaTransformation } from "effect"
*
* const t = SchemaTransformation.makeTransformation({
*   decode: SchemaGetter.transform<number, string>((s) => Number(s)),
*   encode: SchemaGetter.transform<string, number>((n) => String(n))
* })
* t._tag // => "Transformation"
* ```
*
* @see {@link transform} — simpler constructor from pure functions
* @see {@link transformEffect} — constructor from effectful functions
* @see {@link Transformation}
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const makeTransformation = (options) => {
	if (isTransformation(options)) return options;
	return new Transformation(options.decode, options.encode);
};
/**
* Creates a `Transformation` from effectful decode and encode functions.
*
* **When to use**
*
* Use when you need a schema transformation that may fail or require Effect
* services.
*
* **Details**
*
* - Each function receives the input value and `ParseOptions`.
* - Must return an `Effect` that succeeds with the output or fails with `Issue`.
* - Skips `None` inputs (missing keys) — functions are only called on present values.
*
* **Example** (Parsing a date string that can fail)
*
* ```ts import.meta.vitest
* import { Effect, Option, Schema, SchemaIssue, SchemaTransformation } from "effect"
*
* const DateFromString = Schema.String.pipe(
*   Schema.decodeTo(
*     Schema.Date,
*     SchemaTransformation.transformEffect({
*       decode: (s, options) => {
*         const d = new Date(s)
*         return isNaN(d.getTime())
*           ? Effect.fail(new SchemaIssue.InvalidValue({ message: "Invalid date" }, s, options))
*           : Effect.succeed(d)
*       },
*       encode: (d) => Effect.succeed(d.toISOString())
*     })
*   )
* )
* Schema.decodeSync(DateFromString)("2024-01-01").toISOString() // => "2024-01-01T00:00:00.000Z"
* ```
*
* @see {@link transform} — for infallible, pure transformations
* @see {@link transformOptional} — for transformations that handle missing keys
* @see {@link makeTransformation} — for transformations from existing Getters
*
* @stability stable
* @category transforming
* @since 3.10.0
*/
function transformEffect(options) {
	return new Transformation(transformEffect$1(options.decode), transformEffect$1(options.encode));
}
/**
* Creates a `Transformation` from pure (sync, infallible) decode and encode
* functions.
*
* **When to use**
*
* Use when you need an infallible schema transformation that does not require
* Effect services.
*
* **Details**
*
* - Each function receives the input and returns the output directly.
* - Skips `None` inputs (missing keys) — functions are only called on present values.
* - Does not allocate Effects internally; uses optimized sync path.
*
* **Example** (Converting between cents and dollars)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const CentsFromDollars = Schema.Number.pipe(
*   Schema.decodeTo(
*     Schema.Number,
*     SchemaTransformation.transform({
*       decode: (dollars) => dollars * 100,
*       encode: (cents) => cents / 100
*     })
*   )
* )
* Schema.decodeSync(CentsFromDollars)(2.5) // => 250
* ```
*
* @see {@link transformEffect} — for fallible or effectful transformations
* @see {@link transformOptional} — for transformations that handle missing keys
* @see {@link passthrough} — when no conversion is needed
*
* @stability stable
* @category transforming
* @since 3.10.0
*/
function transform(options) {
	return new Transformation(transform$1(options.decode), transform$1(options.encode));
}
/**
* Creates a `Transformation` where decode and encode operate on `Option`
* values, giving full control over missing-key handling.
*
* **When to use**
*
* Use when you need a schema transformation to produce or consume `Option.None`
* for absent keys.
* - You are working with optional struct fields.
*
* **Details**
*
* - Each function receives `Option<input>` and returns `Option<output>`.
* - `Option.None` input means the key is absent; returning `Option.None`
*   omits the key from the output.
* - Pure and synchronous.
*
* **Example** (Converting an optional key to Option)
*
* ```ts import.meta.vitest
* import { Option, Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.Struct({
*   a: Schema.optionalKey(Schema.Number).pipe(
*     Schema.decodeTo(
*       Schema.Option(Schema.Number),
*       SchemaTransformation.transformOptional({
*         decode: Option.some,
*         encode: Option.flatten
*       })
*     )
*   )
* })
* Schema.decodeSync(schema)({}).a // => Option.none()
* ```
*
* @see {@link transform} — when you don't need Option-level control
* @see {@link optionFromOptionalKey} — built-in for the common optional-key-to-Option pattern
* @see {@link optionFromOptional} — built-in for optional (undefined) to Option
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function transformOptional(options) {
	return new Transformation(transformOptional$1(options.decode), transformOptional$1(options.encode));
}
/**
* Transforms strings by trimming whitespace on decode.
* Encode is passthrough (no change).
*
* **When to use**
*
* Use when you need a schema transformation to normalize user input by
* stripping leading/trailing whitespace.
*
* **Details**
*
* Decoding applies `String.prototype.trim()`. Encoding is passthrough and
* returns the string unchanged. This is not round-trippable if the original had
* whitespace.
*
* **Example** (Trimming on decode)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const Trimmed = Schema.String.pipe(
*   Schema.decode(SchemaTransformation.trim())
* )
* Schema.decodeSync(Trimmed)("  hello  ") // => "hello"
* ```
*
* @see {@link toLowerCase}
* @see {@link toUpperCase}
* @see {@link snakeToCamel}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function trim() {
	return new Transformation(trim$1(), passthrough$1());
}
const passthrough_ = /*#__PURE__*/ new Transformation(/*#__PURE__*/ passthrough$1(), /*#__PURE__*/ passthrough$1());
function passthrough() {
	return passthrough_;
}
/**
* Decodes a `string` into a `number` and encodes a `number` back to a
* `string`.
*
* **When to use**
*
* Use when you need a schema transformation to parse numeric strings from APIs,
* form data, or URL parameters.
*
* **Details**
*
* Decoding coerces the string to a number like `Number(s)`. Encoding coerces
* the number to a string like `String(n)`, except that negative zero is
* preserved as `"-0"`. This does not validate that the result is finite;
* combine with `Schema.Finite` or `Schema.Int` for stricter checks.
*
* **Example** (Converting a string to a number)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.Number, SchemaTransformation.numberFromString)
* )
* Schema.decodeSync(schema)("42") // => 42
* ```
*
* @see {@link bigintFromString}
* @see {@link transform}
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const numberFromString = /*#__PURE__*/ new Transformation(/*#__PURE__*/ Number(), /*#__PURE__*/ transform$1((n) => Object.is(n, -0) ? "-0" : globalThis.String(n)));
/**
* Decodes a `string` into a `bigint` and encodes a `bigint` back to a
* `string`.
*
* **When to use**
*
* Use when you need a schema transformation to parse large integer strings
* (e.g. database IDs, blockchain values).
*
* **Details**
*
* Decoding coerces the string to a bigint like `BigInt(s)`. Encoding coerces
* the bigint to a string like `String(n)`. Decoding fails if the string is not
* a valid bigint representation.
*
* **Example** (Converting a string to a BigInt)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.BigInt, SchemaTransformation.bigintFromString)
* )
* Schema.decodeSync(schema)("42") // => 42n
* ```
*
* @see {@link numberFromString}
* @see {@link transform}
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const bigintFromString = /*#__PURE__*/ new Transformation(/*#__PURE__*/ BigInt$1(), /*#__PURE__*/ String$1());
/**
* Decodes a `string` into a `Date` and encodes a `Date` back to a `string`.
*
* **When to use**
*
* Use when you need a schema transformation to parse date strings from APIs or
* user input.
*
* **Details**
*
* Decoding creates a `Date` from the string like `new Date(s)`. Encoding
* converts the `Date` to an ISO string like `date.toISOString()`, returning
* `"Invalid Date"` for invalid dates.
*
* **Example** (Converting a string to a Date)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.Date, SchemaTransformation.dateFromString)
* )
* Schema.decodeSync(schema)("2024-01-01").toISOString() // => "2024-01-01T00:00:00.000Z"
* ```
*
* @see {@link dateFromMillis}
* @see {@link dateTimeUtcFromString}
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const dateFromString = /*#__PURE__*/ new Transformation(/*#__PURE__*/ Date(), /*#__PURE__*/ transform$1(formatDate));
/**
* Decodes epoch milliseconds into a `Date` and encodes a `Date` back to epoch
* milliseconds.
*
* **When to use**
*
* Use when you need a schema transformation for numeric timestamps represented
* as milliseconds since the Unix epoch.
*
* **Details**
*
* Decoding creates a `Date` from the number like `new Date(ms)`. Encoding
* returns the `Date` timestamp like `date.getTime()`.
*
* **Gotchas**
*
* This transformation does not validate date validity. `NaN`, `Infinity`, and
* `-Infinity` decode to invalid `Date` instances.
*
* **Example** (Converting milliseconds to a Date)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.Number.pipe(
*   Schema.decodeTo(Schema.Date, SchemaTransformation.dateFromMillis)
* )
* Schema.decodeSync(schema)(0).toISOString() // => "1970-01-01T00:00:00.000Z"
* ```
*
* @see {@link dateFromString}
* @see {@link SchemaGetter.dateTimeUtcFromInput}
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const dateFromMillis = /*#__PURE__*/ new Transformation(/*#__PURE__*/ Date(), /*#__PURE__*/ transform$1((date) => date.getTime()));
/**
* Decodes a string into a `ByteSize` and encodes it as an exact string.
*
* @stability unstable
* @category transforming
* @since 4.0.0
*/
const byteSizeFromString = /*#__PURE__*/ transformEffect({
	decode: (input, options) => match(fromString(input), {
		onNone: () => fail(new InvalidValue({ expected: "a valid ByteSize string" }, input, options)),
		onSome: succeed
	}),
	encode: (byteSize) => succeed(`${byteSize} ${byteSize === BigInt(1) ? "byte" : "bytes"}`)
});
/**
* Decodes a non-negative bigint byte count into a `ByteSize`.
*
* @stability unstable
* @category transforming
* @since 4.0.0
*/
const byteSizeFromBigInt = /*#__PURE__*/ transformEffect({
	decode: (input, options) => match(fromInput(input), {
		onNone: () => fail(new InvalidValue({ expected: "a non-negative bigint byte count" }, input, options)),
		onSome: succeed
	}),
	encode: (byteSize) => succeed(toBigInt(byteSize))
});
/**
* Decodes a non-negative safe-integer byte count into a `ByteSize`.
*
* @stability unstable
* @category transforming
* @since 4.0.0
*/
const byteSizeFromNumber = /*#__PURE__*/ transformEffect({
	decode: (input, options) => match(fromInput(input), {
		onNone: () => fail(new InvalidValue({ expected: "a non-negative safe-integer byte count" }, input, options)),
		onSome: succeed
	}),
	encode: (byteSize, options) => match(toNumber(byteSize), {
		onNone: () => fail(new InvalidValue({ expected: "a ByteSize representable as a safe integer" }, byteSize, options)),
		onSome: succeed
	})
});
const isJsonError = (input) => isObject(input) && typeof input["message"] === "string";
const decodeJsonError = (input) => {
	const err = Object.hasOwn(input, "cause") ? new Error(input.message, { cause: decodeDefect(input.cause) }) : new Error(input.message);
	if (typeof input.name === "string" && input.name !== "Error") err.name = input.name;
	if (typeof input.stack === "string") err.stack = input.stack;
	return err;
};
const encodeUnknownAsJson = (input) => {
	try {
		const json = formatJson(input);
		return json === void 0 ? format(input) : JSON.parse(json);
	} catch {
		return format(input);
	}
};
const encodeJsonError = (input, options, encodeDefect) => {
	const encoded = {
		name: input.name,
		message: typeof input.message === "string" ? input.message : ""
	};
	if (options?.includeStack && typeof input.stack === "string") encoded.stack = input.stack;
	if (!options?.excludeCause && input.cause !== void 0) encoded.cause = encodeDefect(input.cause);
	return encoded;
};
const makeEncodeDefect = (options) => {
	const seen = /* @__PURE__ */ new WeakSet();
	const encode = (input) => {
		if (isError(input)) {
			if (seen.has(input)) return "[Circular]";
			seen.add(input);
			const encoded = encodeJsonError(input, options, encode);
			seen.delete(input);
			return encoded;
		}
		return encodeUnknownAsJson(input);
	};
	return encode;
};
const decodeDefect = (input) => isJsonError(input) ? decodeJsonError(input) : input;
/** @internal */
const errorFromJsonError = (options) => transform({
	decode: decodeJsonError,
	encode: (input) => makeEncodeDefect(options)(input)
});
/** @internal */
const defectFromJson = (options) => transform({
	decode: decodeDefect,
	encode: makeEncodeDefect(options)
});
/**
* Decodes `T | null` into `Option<T>` and encodes `Option<T>` back to
* `T | null`.
*
* **When to use**
*
* Use when you need a schema transformation to convert nullable API fields to
* `Option`.
*
* **Details**
*
* Decoding maps `null` to `Option.none()` and non-null values to
* `Option.some(value)`. Encoding maps `Option.none()` to `null` and
* `Option.some(value)` to `value`. The transformation is pure and synchronous.
*
* **Example** (Converting nullable values to an Option)
*
* ```ts import.meta.vitest
* import { Option, Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.NullOr(Schema.String).pipe(
*   Schema.decodeTo(
*     Schema.Option(Schema.String),
*     SchemaTransformation.optionFromNullOr()
*   )
* )
* Schema.decodeSync(schema)(null) // => Option.none()
* ```
*
* @see {@link optionFromNullishOr}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function optionFromNullOr() {
	return transform({
		decode: fromNullOr,
		encode: getOrNull
	});
}
/**
* Decodes `T | undefined` into `Option<T>` and encodes `Option.none()` back to
* `undefined`.
*
* **When to use**
*
* Use when you need a schema transformation to convert API fields that use
* `undefined` for absence to `Option`.
*
* **Details**
*
* Decoding maps `undefined` to `Option.none()` and non-undefined values to
* `Option.some(value)`. Encoding maps `Option.none()` to `undefined` and
* `Option.some(value)` to `value`. The transformation is pure and synchronous.
*
* **Example** (Converting undefined-or values to an Option)
*
* ```ts import.meta.vitest
* import { Option, Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.UndefinedOr(Schema.String).pipe(
*   Schema.decodeTo(
*     Schema.Option(Schema.String),
*     SchemaTransformation.optionFromUndefinedOr()
*   )
* )
* Schema.decodeSync(schema)(undefined) // => Option.none()
* ```
*
* @see {@link optionFromOptionalKey}
* @see {@link optionFromOptional}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function optionFromUndefinedOr() {
	return transform({
		decode: fromUndefinedOr,
		encode: getOrUndefined
	});
}
/**
* Decodes `T | null | undefined` into `Option<T>` and encodes `Option<T>`
* back to `T | null` or `T | undefined` depending on the provided
* `options.onNoneEncoding` (defaults to `undefined`).
*
* **When to use**
*
* Use when you need a schema transformation to convert nullish API fields to
* `Option` when both `null` and `undefined` represent absence.
*
* **Details**
*
* Decoding maps `null` and `undefined` to `Option.none()` and all other values
* to `Option.some(value)`. Encoding maps `Option.none()` to `null` or
* `undefined` according to `options.onNoneEncoding`, and maps
* `Option.some(value)` to `value`. The transformation is pure and synchronous.
*
* **Example** (Converting nullish values to an Option and encoding None as null)
*
* ```ts import.meta.vitest
* import { Option, Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.NullishOr(Schema.String).pipe(
*   Schema.decodeTo(
*     Schema.Option(Schema.String),
*     SchemaTransformation.optionFromNullishOr({ onNoneEncoding: null })
*   )
* )
* Schema.encodeSync(schema)(Option.none()) // => null
* ```
*
* @see {@link optionFromNullOr}
* @see {@link optionFromUndefinedOr}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function optionFromNullishOr(options) {
	return transform({
		decode: fromNullishOr,
		encode: options?.onNoneEncoding === null ? getOrNull : getOrUndefined
	});
}
/**
* Decodes an optional struct key into `Option<T>` and encodes `Option<T>`
* back to an optional key.
*
* **When to use**
*
* Use when you need a schema transformation to convert optional struct keys
* (declared with `Schema.optionalKey`) to `Option` values.
*
* **Details**
*
* Decoding maps an absent key (`None`) to `Some(None)` and a present key
* (`Some(v)`) to `Some(Some(v))`. Encoding maps `Some(None)` to `None` to omit
* the key, and maps `Some(Some(v))` to `Some(v)`. This uses
* `transformOptional` under the hood.
*
* **Example** (Converting an optional key to an Option)
*
* ```ts import.meta.vitest
* import { Option, Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.Struct({
*   name: Schema.optionalKey(Schema.String).pipe(
*     Schema.decodeTo(
*       Schema.Option(Schema.String),
*       SchemaTransformation.optionFromOptionalKey()
*     )
*   )
* })
* Schema.decodeSync(schema)({}).name // => Option.none()
* ```
*
* @see {@link optionFromOptional}
* @see {@link optionFromUndefinedOr}
* @see {@link transformOptional}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function optionFromOptionalKey() {
	return transformOptional({
		decode: some,
		encode: flatten
	});
}
/**
* Decodes optional values into `Option<T>` and encodes `Option.none()` back to
* an omitted optional value.
*
* **When to use**
*
* Use when you need a schema transformation to convert optional (possibly
* `undefined`) values to `Option`.
*
* **Details**
*
* Decoding maps an absent or `undefined` value to `Some(None)` and a present
* value to `Some(Some(v))`. Encoding maps `Some(None)` to `None` to omit the
* value, and maps `Some(Some(v))` to `Some(v)`. This uses
* `transformOptional` under the hood and filters out `undefined` on decode.
*
* **Example** (Converting an optional value to an Option)
*
* ```ts import.meta.vitest
* import { Option, Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.Struct({
*   age: Schema.optional(Schema.Number).pipe(
*     Schema.decodeTo(
*       Schema.Option(Schema.Number),
*       SchemaTransformation.optionFromOptional()
*     )
*   )
* })
* Schema.decodeSync(schema)({ age: undefined }).age // => Option.none()
* ```
*
* @see {@link optionFromOptionalKey}
* @see {@link optionFromUndefinedOr}
* @see {@link transformOptional}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function optionFromOptional() {
	return transformOptional({
		decode: (ot) => ot.pipe(filter(isNotUndefined), some),
		encode: flatten
	});
}
/**
* Decodes a `string` into a `URL` and encodes a `URL` back to its `href`
* string.
*
* **When to use**
*
* Use when you need a schema transformation to parse URL strings from user
* input or API responses.
*
* **Details**
*
* Decoding checks `URL.canParse(s)` and fails with `InvalidValue` if the string
* is not a valid URL. Encoding returns `url.href`.
*
* **Example** (Converting a string to a URL)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.URL, SchemaTransformation.urlFromString)
* )
* Schema.decodeSync(schema)("https://example.com/path").href // => "https://example.com/path"
* ```
*
* @see {@link numberFromString}
* @see {@link transformEffect}
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
const urlFromString = /*#__PURE__*/ transformEffect({
	decode: (s, options) => URL.canParse(s) ? succeed(new URL(s)) : fail(new InvalidValue({ expected: "a valid URL string" }, s, options)),
	encode: (url) => succeed(url.href)
});
/**
* Decodes a Base64-encoded `string` into a `Uint8Array` and encodes a
* `Uint8Array` back to a Base64 string.
*
* **When to use**
*
* Use when you need a schema transformation for binary data transmitted as
* Base64 strings (e.g. file uploads, API payloads).
*
* **Details**
*
* Decoding parses the Base64 string into bytes. Encoding writes the byte array
* as a Base64 string.
*
* **Example** (Converting Base64 to a Uint8Array)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.Uint8Array, SchemaTransformation.uint8ArrayFromBase64String)
* )
* Array.from(Schema.decodeSync(schema)("AQID")) // => [1, 2, 3]
* ```
*
* @see {@link fromJsonString}
* @see `Schema.Uint8ArrayFromBase64` - a ready-made schema wrapping this transformation.
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const uint8ArrayFromBase64String = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeBase64(), /*#__PURE__*/ encodeBase64());
/**
* Decodes a Base64-encoded `string` into a UTF-8 `string` and encodes a
* UTF-8 `string` back to a Base64 string.
*
* **When to use**
*
* Use when you need a schema transformation for text data transmitted as Base64
* strings.
*
* **Details**
*
* Encoding fails with `SchemaIssue.InvalidValue` if the text contains an
* unpaired UTF-16 surrogate.
*
* **Example** (Converting Base64 to a string)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.String, SchemaTransformation.stringFromBase64String)
* )
* Schema.decodeSync(schema)("aGVsbG8=") // => "hello"
* ```
*
* @see {@link uint8ArrayFromBase64String}
* @see `Schema.StringFromBase64` - a ready-made schema wrapping this transformation.
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const stringFromBase64String = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeBase64String(), /*#__PURE__*/ encodeBase64());
/**
* Decodes a base64 (URL) encoded `string` into a UTF-8 `string` and encodes it back.
*
* **When to use**
*
* Use when you need a schema transformation for text data transmitted as Base64
* URL-safe strings.
*
* **Details**
*
* Encoding fails with `SchemaIssue.InvalidValue` if the text contains an
* unpaired UTF-16 surrogate.
*
* **Example** (Converting Base64Url to a string)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.String, SchemaTransformation.stringFromBase64UrlString)
* )
* Schema.decodeSync(schema)("aGVsbG8") // => "hello"
* ```
*
* @see {@link stringFromBase64String}
* @see `Schema.StringFromBase64Url` - a ready-made schema wrapping this transformation.
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const stringFromBase64UrlString = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeBase64UrlString(), /*#__PURE__*/ encodeBase64Url());
/**
* Decodes a hex encoded `string` into a UTF-8 `string` and encodes it back.
*
* **When to use**
*
* Use when you need a schema transformation for text data transmitted as
* hexadecimal strings.
*
* **Details**
*
* Encoding fails with `SchemaIssue.InvalidValue` if the text contains an
* unpaired UTF-16 surrogate.
*
* **Example** (Converting hex to a string)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.String, SchemaTransformation.stringFromHexString)
* )
* Schema.decodeSync(schema)("68656c6c6f") // => "hello"
* ```
*
* @see {@link stringFromBase64String}
* @see `Schema.StringFromHex` - a ready-made schema wrapping this transformation.
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const stringFromHexString = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeHexString(), /*#__PURE__*/ encodeHex());
/**
* Decodes a URI component encoded string into a UTF-8 string and encodes a
* UTF-8 string into a URI component encoded string.
*
* **When to use**
*
* Use when you need a schema transformation to store structured data in URL
* query parameters or fragments, such as composing with `Schema.fromJsonString` to
* round-trip JSON through a URL.
*
* **Details**
*
* Decoding calls `decodeURIComponent` and fails if the input contains malformed
* percent-encoding sequences. Encoding fails with `SchemaIssue.InvalidValue` if
* the text contains an unpaired UTF-16 surrogate.
*
* **Example** (Defining a URI component schema)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.String, SchemaTransformation.stringFromUriComponent)
* )
* Schema.decodeSync(schema)("hello%20world") // => "hello world"
* ```
*
* @see {@link stringFromBase64String}
* @see `Schema.StringFromUriComponent` - a ready-made schema wrapping this transformation.
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const stringFromUriComponent = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeUriComponent(), /*#__PURE__*/ encodeUriComponent());
/**
* Decodes a JSON string with `JSON.parse` and encodes a value with
* `JSON.stringify`.
*
* **When to use**
*
* Use when you need a schema transformation to decode JSON stored or
* transmitted as a string, usually before composing with another schema that
* validates the parsed structure.
*
* **Details**
*
* The `reviver` option is passed to `JSON.parse` during decoding. The
* `replacer` and `space` options are passed to `JSON.stringify` during
* encoding. Decode fails with `InvalidValue` for invalid JSON, and encode can
* fail with `InvalidValue` when `JSON.stringify` cannot serialize the value.
*
* **Example** (Parsing JSON)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.String.pipe(
*   Schema.decodeTo(Schema.Unknown, SchemaTransformation.fromJsonString())
* )
* Schema.decodeSync(schema)("{\"ok\":true}") // => { ok: true }
* ```
*
* @see {@link uint8ArrayFromBase64String}
* @see {@link fromFormData}
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function fromJsonString(options) {
	return new Transformation(parseJson(options ?? {}), setContent(stringifyJson(options), {
		mediaType: "application/json",
		preserveSchema: options?.reviver === void 0 && options?.replacer === void 0
	}));
}
/**
* Decodes a `FormData` instance into a nested record using bracket-path keys and
* encodes object-like values back into `FormData`.
*
* **When to use**
*
* Use when you need a schema transformation for form or multipart payloads
* whose keys, such as `user[name]` or `items[0]`, should become nested data.
*
* **Details**
*
* Decode preserves string and `Blob` leaves. Encode flattens nested objects and
* arrays into bracket-path entries and returns an empty `FormData` for
* non-object inputs.
*
* **Example** (Decoding FormData)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.instanceOf(FormData).pipe(
*   Schema.decodeTo(Schema.Unknown, SchemaTransformation.fromFormData)
* )
* const formData = new FormData()
* formData.append("user[name]", "Alice")
* Schema.decodeSync(schema)(formData) // => { user: { name: "Alice" } }
* ```
*
* @see {@link fromURLSearchParams}
* @see {@link fromJsonString}
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const fromFormData = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeFormData(), /*#__PURE__*/ encodeFormData());
/**
* Decodes `URLSearchParams` into a nested record using bracket-path keys and
* encodes object-like values back into `URLSearchParams`.
*
* **When to use**
*
* Use when you need a schema transformation for query strings whose keys, such
* as `filter[name]` or `items[0]`, should become nested data.
*
* **Details**
*
* Decode produces string leaves. Encode flattens nested objects and arrays into
* bracket-path entries and returns empty `URLSearchParams` for non-object
* inputs.
*
* **Example** (Decoding URLSearchParams)
*
* ```ts import.meta.vitest
* import { Schema, SchemaTransformation } from "effect"
*
* const schema = Schema.instanceOf(URLSearchParams).pipe(
*   Schema.decodeTo(Schema.Unknown, SchemaTransformation.fromURLSearchParams)
* )
* Schema.decodeSync(schema)(new URLSearchParams("user[name]=Alice")) // => { user: { name: "Alice" } }
* ```
*
* @see {@link fromFormData}
* @see {@link fromJsonString}
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const fromURLSearchParams = /*#__PURE__*/ new Transformation(/*#__PURE__*/ decodeURLSearchParams(), /*#__PURE__*/ encodeURLSearchParams());
export { Middleware, Transformation, bigintFromString, byteSizeFromBigInt, byteSizeFromNumber, byteSizeFromString, dateFromMillis, dateFromString, defectFromJson, errorFromJsonError, fromFormData, fromJsonString, fromURLSearchParams, isTransformation, makeTransformation, numberFromString, optionFromNullOr, optionFromNullishOr, optionFromOptional, optionFromOptionalKey, optionFromUndefinedOr, passthrough, stringFromBase64String, stringFromBase64UrlString, stringFromHexString, stringFromUriComponent, transform, transformEffect, transformOptional, trim, uint8ArrayFromBase64String, urlFromString };
