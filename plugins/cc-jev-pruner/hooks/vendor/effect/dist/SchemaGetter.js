import { isCanonicalArrayIndex } from "./Array.js";
import { fail as fail$1, fromResult, mapEager, mapErrorEager, succeed, try as try_ } from "./Effect.js";
import { decode, decodeString, encode } from "./encoding/Base64.js";
import { decode as decode$1, decodeString as decodeString$1, encode as encode$1, encodePadded } from "./encoding/Base64Url.js";
import { decode as decode$2, decodeString as decodeString$2, encode as encode$2 } from "./encoding/Hex.js";
import { assignProperty } from "./internal/record.js";
import { filter, isSome, none, some } from "./Option.js";
import { Prototype } from "./Pipeable.js";
import { isNotUndefined, isString } from "./Predicate.js";
import { match } from "./Result.js";
import { Forbidden, InvalidValue } from "./SchemaIssue.js";
import { isWellFormed, trim as trim$1 } from "./String.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/SchemaGetter.js
/**
* Builds one-way conversions used by schemas.
*
* A `Getter<T, E, R>` receives an optional encoded value and returns an
* optional decoded value. It can also report a schema issue or require Effect
* services. Schema transformations use getters to describe one direction of a
* conversion, for example decoding a field from input data. This module
* includes basic getters, validation helpers, pure and effectful conversions,
* and ready-made conversions for common string, number, binary, date, form, and
* URL-related values.
*
* @stability stable
* @since 4.0.0
*/
const makeGetter = (fields) => Object.assign(Object.create(Prototype), fields);
/**
* Creates a getter that always fails with the given issue.
*
* **When to use**
*
* Use when you need a schema getter that unconditionally rejects input.
* - Building custom validation getters that produce specific error types.
*
* **Details**
*
* - Always fails with the `Issue` returned by `f`.
* - The failure function receives the original `Option<E>` input and the
*   effective `ParseOptions` for error context.
*
* **Example** (Defining an always-failing getter)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter, SchemaIssue } from "effect"
*
* const rejectAll = SchemaGetter.fail<string, string>(
*   () => new SchemaIssue.InvalidValue({ message: "not allowed" })
* )
* const issue = await Effect.runPromise(
*   Effect.flip(SchemaGetter.run(rejectAll, Option.some("x"), {}))
* )
* issue._tag // => "InvalidValue"
* ```
*
* @see {@link forbidden} for a convenience helper for `Forbidden` issues
* @see {@link checkEffect} to fail conditionally based on input value
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function fail(f) {
	return transformOptionalEffect((oe, options) => fail$1(f(oe, options)));
}
/**
* Creates a getter that always fails with a `Forbidden` issue.
*
* **When to use**
*
* Use when you need a schema getter to disallow a field or direction
* (encode/decode) entirely.
* - You want a clear "forbidden" error message in schema validation output.
*
* **Details**
*
* - Always fails with `SchemaIssue.Forbidden`.
* - The message function receives the `Option<E>` input for context.
*
* **Example** (Forbidding a decode direction)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const noEncode = SchemaGetter.forbidden<string, number>(
*   () => "encoding is not supported"
* )
* const issue = await Effect.runPromise(
*   Effect.flip(SchemaGetter.run(noEncode, Option.some(1), {}))
* )
* issue._tag // => "Forbidden"
* ```
*
* @see {@link fail} to fail with a custom issue type
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function forbidden(message) {
	return fail((oe, options) => {
		const annotations = { message: message(oe) };
		return isSome(oe) ? new Forbidden(annotations, oe.value, options) : new Forbidden(annotations);
	});
}
/**
* Getter that always fails with a `Forbidden` issue indicating that encoding is unsupported.
*
* **When to use**
*
* Use as the encode side of a decode-only Schema transformation.
*
* **Details**
*
* Its `Getter<never, unknown>` type is assignable to every encoding getter because it accepts any input and never
* produces an output value.
*
* **Example** (Rejecting encoding)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const issue = await Effect.runPromise(
*   Effect.flip(SchemaGetter.run(SchemaGetter.forbiddenEncoding, Option.some("value"), {}))
* )
* issue._tag // => "Forbidden"
* ```
*
* @see {@link forbidden} for a forbidden getter with a custom message
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const forbiddenEncoding = /*#__PURE__*/ forbidden(() => "Encoding is not supported");
const passthrough_ = /*#__PURE__*/ makeGetter({ _tag: "Passthrough" });
function passthrough() {
	return passthrough_;
}
/**
* Creates a getter that applies a pure function to present values.
*
* **When to use**
*
* Use when you need a schema getter for a pure, infallible transformation
* between types.
* - Building encode/decode pairs for `Schema.decodeTo`.
*
* **Details**
*
* - This is the most commonly used constructor.
* - Transforms `Some(e)` to `Some(f(e))` and leaves `None` unchanged.
* - Skips `None` inputs — only called when a value is present.
* - Never fails.
*
* **Example** (Transforming strings to numbers)
*
* ```ts import.meta.vitest
* import { Schema, SchemaGetter } from "effect"
*
* const NumberFromString = Schema.String.pipe(
*   Schema.decodeTo(Schema.Number, {
*     decode: SchemaGetter.transform((s) => Number(s)),
*     encode: SchemaGetter.transform((n) => String(n))
*   })
* )
* Schema.decodeSync(NumberFromString)("42") // => 42
* ```
*
* @see {@link transformEffect} when the transformation returns an `Effect`
* @see {@link transformOptional} when you need to handle `None` inputs
* @see {@link passthrough} when no transformation is needed
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function transform(f) {
	return makeGetter({
		_tag: "Transform",
		transform: f
	});
}
/**
* Creates a getter that applies an effectful transformation to present values.
*
* **When to use**
*
* Use when you need a schema getter for a transformation that may fail, require
* Effect services, or run asynchronously.
*
* **Details**
*
* - Skips `None` inputs — only called when a value is present.
* - On success, wraps the result in `Some`.
* - On failure, propagates the `Issue`.
*
* **Example** (Parsing with failure)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter, SchemaIssue } from "effect"
*
* const safeParseInt = SchemaGetter.transformEffect<number, string>(
*   (s, options) => {
*     const n = parseInt(s, 10)
*     return isNaN(n)
*       ? Effect.fail(new SchemaIssue.InvalidValue({ message: "not an integer" }, s, options))
*       : Effect.succeed(n)
*   }
* )
* await Effect.runPromise(SchemaGetter.run(safeParseInt, Option.some("42"), {})) // => Option.some(42)
* ```
*
* @see {@link transform} when transformation cannot fail
* @see {@link transformOptionalEffect} when you need full `Option` control over the output
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function transformEffect(f) {
	return makeGetter({
		_tag: "TransformEffect",
		transform: f
	});
}
/**
* Creates a getter that transforms the full `Option` — both present and absent values.
*
* **When to use**
*
* Use when you need a schema getter to handle both `Some` and `None` cases.
*
* **Details**
*
* The getter is pure and never fails. It receives the full `Option<E>` and
* must return `Option<T>`, so it can turn a present value into absent or an
* absent value into present.
*
* **Example** (Filtering out empty strings)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const skipEmpty = SchemaGetter.transformOptional<string, string>((o) =>
*   Option.filter(o, (s) => s.length > 0)
* )
* Effect.runSync(SchemaGetter.run(skipEmpty, Option.some(""), {})) // => Option.none()
* ```
*
* @see {@link transform} when you only need to transform present values
* @see {@link omit} when you always want `None`
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function transformOptional(f) {
	return makeGetter({
		_tag: "TransformOptional",
		transform: f
	});
}
/**
* Creates a getter that effectfully transforms the full `Option`.
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function transformOptionalEffect(f) {
	return makeGetter({
		_tag: "TransformOptionalEffect",
		transform: f
	});
}
/**
* Creates a getter that always returns `None`, effectively omitting the value from output.
*
* **When to use**
*
* Use when you need a schema getter to exclude a field during decoding or
* encoding.
*
* **Details**
*
* - Always returns `Option.None` regardless of input.
* - Never fails.
*
* **Example** (Omitting a field during encoding)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const omitField = SchemaGetter.omit<string>()
* Effect.runSync(SchemaGetter.run(omitField, Option.some("hidden"), {})) // => Option.none()
* ```
*
* @see {@link transformOptional} when you want conditional omission
* @see {@link forbidden} when you want to fail instead of silently omit
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
function omit() {
	return transformOptional(() => none());
}
/**
* Creates a getter that replaces `undefined` values with a default.
*
* **When to use**
*
* Use when you need a schema getter to provide a fallback for a field that may
* be `undefined` in the encoded input.
*
* **Details**
*
* - If the input is `Some(undefined)` or `None`, produces `Some(T)`.
* - If the input is `Some(value)` where value is not `undefined`, passes it through.
* - `defaultValue` is an `Effect` that will be executed each time a default is needed.
*
* **Example** (Providing a default value for an optional field)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const withZero = SchemaGetter.withDefault(Effect.succeed(0))
* await Effect.runPromise(SchemaGetter.run(withZero, Option.some(undefined), {})) // => Option.some(0)
* ```
*
* @see {@link transformOptionalEffect} for custom effectful missing-key handling
* @see {@link required} when absent input should fail instead of using a default
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function withDefault(defaultValue) {
	return transformOptionalEffect((o) => {
		const filtered = filter(o, isNotUndefined);
		return isSome(filtered) ? succeed(filtered) : mapEager(defaultValue, some);
	});
}
/**
* Coerces any value to a `string` using the global `String()` constructor.
*
* **When to use**
*
* Use when you need a schema getter to coerce a present encoded value to a
* string with `String()`.
*
* **Details**
*
* The getter is pure, never fails, and delegates to `globalThis.String`.
*
* **Example** (Coercing to a string)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const toString = SchemaGetter.String<number>()
* Effect.runSync(SchemaGetter.run(toString, Option.some(42), {})) // => Option.some("42")
* ```
*
* @see {@link transform} for custom string conversions
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function String() {
	return transform(globalThis.String);
}
/**
* Coerces any value to a `number` using the global `Number()` constructor.
*
* **When to use**
*
* Use when you need a schema getter to coerce a present encoded value to a
* number with `Number()`.
*
* **Details**
*
* The getter is pure, never fails, and delegates to `globalThis.Number`. It may
* produce `NaN` for non-numeric inputs.
*
* **Example** (Coercing to a number)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const toNumber = SchemaGetter.Number<string>()
* Effect.runSync(SchemaGetter.run(toNumber, Option.some("42"), {})) // => Option.some(42)
* ```
*
* @see {@link transformEffect} for effectful or validated number parsing
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function Number() {
	return transform(globalThis.Number);
}
/**
* Coerces a value to `bigint` using the global `BigInt()` constructor.
*
* **When to use**
*
* Use when you need a schema getter to convert a present string, number, or
* boolean value to `bigint`.
*
* **Details**
*
* - Delegates to `globalThis.BigInt`.
* - Fails with `SchemaIssue.InvalidValue` if the input cannot be converted
*   (e.g. a non-numeric string or a non-integer number).
*
* **Example** (Coercing to a bigint)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const toBigInt = SchemaGetter.BigInt<string>()
* Effect.runSync(SchemaGetter.run(toBigInt, Option.some("42"), {})) // => Option.some(42n)
* ```
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function BigInt() {
	return transformEffect((input, options) => {
		try {
			return succeed(globalThis.BigInt(input));
		} catch {
			return fail$1(new InvalidValue({ expected: "a value that can be converted to a bigint" }, input, options));
		}
	});
}
/**
* Coerces a value to a `Date` using `new Date(input)`.
*
* **When to use**
*
* Use when you need a schema getter to coerce a present string, number, or
* existing date object into a new date object.
*
* **Details**
*
* - Delegates to `new globalThis.Date(input)`.
* - Does not validate the result — may produce an invalid Date.
*
* **Example** (Coercing to a Date)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const toDate = SchemaGetter.Date<string>()
* const result = Effect.runSync(SchemaGetter.run(toDate, Option.some("1970-01-01"), {}))
* Option.map(result, (date) => date.toISOString()) // => Option.some("1970-01-01T00:00:00.000Z")
* ```
*
* @see {@link dateTimeUtcFromInput} for validated DateTime parsing
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function Date() {
	return transform((u) => new globalThis.Date(u));
}
/**
* Strips whitespace from both ends of a string.
*
* **Details**
*
* - Pure, delegates to `String.trim`.
*
* **Example** (Trimming whitespace)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const trimmed = SchemaGetter.trim<string>()
* Effect.runSync(SchemaGetter.run(trimmed, Option.some("  hello  "), {})) // => Option.some("hello")
* ```
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function trim() {
	return transform(trim$1);
}
function parseJson(options) {
	return transformEffect((input, parseOptions) => try_({
		try: () => JSON.parse(input, options?.reviver),
		catch: () => new InvalidValue({ expected: "a valid JSON string" }, input, parseOptions)
	}));
}
/**
* Stringifies a present value using `JSON.stringify`.
*
* **When to use**
*
* Use when you need a schema getter to serialize a present decoded value to
* JSON text during encoding.
*
* **Details**
*
* - Skips `None` inputs.
* - If `JSON.stringify` throws or returns `undefined`, fails with
*   `SchemaIssue.InvalidValue`.
* - Supports optional `replacer` and `space` options, matching
*   `JSON.stringify`.
*
* **Example** (Stringifying JSON)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const stringify = SchemaGetter.stringifyJson()
* const result = await Effect.runPromise(SchemaGetter.run(stringify, Option.some({ a: 1 }), {}))
* result // => Option.some("{\"a\":1}")
* ```
*
* @see {@link parseJson} for the inverse operation
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function stringifyJson(options) {
	return transformEffect((input, parseOptions) => try_({
		try: () => {
			const output = JSON.stringify(input, options?.replacer, options?.space);
			if (output === void 0) throw new TypeError("Value cannot be represented as JSON");
			return output;
		},
		catch: () => new InvalidValue({ expected: "a JSON-serializable value" }, input, parseOptions)
	}));
}
function encodeWithWellFormedString(encode) {
	return transformEffect((input, options) => typeof input === "string" && !isWellFormed(input) ? fail$1(new InvalidValue({ expected: "a well-formed Unicode string" }, input, options)) : succeed(encode(input)));
}
/**
* Encodes a `Uint8Array` or string to a Base64 string.
*
* **Details**
*
* Fails with `SchemaIssue.InvalidValue` if a string contains an unpaired UTF-16 surrogate.
*
* **Example** (Encoding to Base64)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const encode = SchemaGetter.encodeBase64<Uint8Array>()
* const result = Effect.runSync(SchemaGetter.run(encode, Option.some(new Uint8Array([1, 2, 3])), {}))
* result // => Option.some("AQID")
* ```
*
* @see {@link decodeBase64} for the inverse operation to `Uint8Array`
* @see {@link decodeBase64String} for the inverse operation to `string`
* @see {@link encodeBase64Url} for the URL-safe variant
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeBase64() {
	return encodeWithWellFormedString(encode);
}
/**
* Encodes a `Uint8Array` or string to a URL-safe Base64 string.
*
* **Details**
*
* The output is unpadded unless `padding` is `true`.
* Fails with `SchemaIssue.InvalidValue` if a string contains an unpaired UTF-16 surrogate.
*
* **Example** (Encoding to Base64Url)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const encode = SchemaGetter.encodeBase64Url<Uint8Array>()
* const result = Effect.runSync(SchemaGetter.run(encode, Option.some(new Uint8Array([251, 255])), {}))
* result // => Option.some("-_8")
* ```
*
* @see {@link decodeBase64Url} for the inverse operation to `Uint8Array`
* @see {@link decodeBase64UrlString} for the inverse operation to `string`
* @see {@link encodeBase64} for the standard Base64 variant
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeBase64Url(options) {
	return encodeWithWellFormedString(options?.padding ? encodePadded : encode$1);
}
/**
* Encodes a `Uint8Array` or string to a hexadecimal string.
*
* **Details**
*
* Fails with `SchemaIssue.InvalidValue` if a string contains an unpaired UTF-16 surrogate.
*
* **Example** (Encoding to hex)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const encode = SchemaGetter.encodeHex<Uint8Array>()
* const result = Effect.runSync(SchemaGetter.run(encode, Option.some(new Uint8Array([1, 2, 3])), {}))
* result // => Option.some("010203")
* ```
*
* @see {@link decodeHex} for the inverse operation to `Uint8Array`
* @see {@link decodeHexString} for the inverse operation to `string`
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeHex() {
	return encodeWithWellFormedString(encode$2);
}
/**
* Decodes a Base64 string to a `Uint8Array`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input is not valid Base64.
*
* **Example** (Decoding Base64 to bytes)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeBase64<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("AQID"), {}))
* Option.map(result, Array.from) // => Option.some([1, 2, 3])
* ```
*
* @see {@link decodeBase64String} to decode to `string` instead
* @see {@link encodeBase64} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeBase64() {
	return transformEffect((input, options) => mapErrorEager(fromResult(decode(input)), () => new InvalidValue({ expected: "a valid Base64 string" }, input, options)));
}
/**
* Decodes a Base64 string to a UTF-8 `string`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input is not valid Base64.
*
* **Example** (Decoding Base64 to string)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeBase64String<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("aGVsbG8="), {}))
* result // => Option.some("hello")
* ```
*
* @see {@link decodeBase64} to decode to `Uint8Array` instead
* @see {@link encodeBase64} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeBase64String() {
	return transformEffect((input, options) => match(decodeString(input), {
		onFailure: () => fail$1(new InvalidValue({ expected: "a valid Base64 string" }, input, options)),
		onSuccess: succeed
	}));
}
/**
* Decodes a URL-safe Base64 string to a `Uint8Array`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input is not valid Base64Url.
*
* **Example** (Decoding Base64Url to bytes)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeBase64Url<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("-_8="), {}))
* Option.map(result, Array.from) // => Option.some([251, 255])
* ```
*
* @see {@link decodeBase64UrlString} to decode to `string` instead
* @see {@link encodeBase64Url} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeBase64Url() {
	return transformEffect((input, options) => match(decode$1(input), {
		onFailure: () => fail$1(new InvalidValue({ expected: "a valid Base64Url string" }, input, options)),
		onSuccess: succeed
	}));
}
/**
* Decodes a URL-safe Base64 string to a UTF-8 `string`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input is not valid Base64Url.
*
* **Example** (Decoding Base64Url to string)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeBase64UrlString<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("aGVsbG8"), {}))
* result // => Option.some("hello")
* ```
*
* @see {@link decodeBase64Url} to decode to `Uint8Array` instead
* @see {@link encodeBase64Url} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeBase64UrlString() {
	return transformEffect((input, options) => match(decodeString$1(input), {
		onFailure: () => fail$1(new InvalidValue({ expected: "a valid Base64Url string" }, input, options)),
		onSuccess: succeed
	}));
}
/**
* Decodes a hexadecimal string to a `Uint8Array`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input is not valid hex.
*
* **Example** (Decoding hex to bytes)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeHex<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("010203"), {}))
* Option.map(result, Array.from) // => Option.some([1, 2, 3])
* ```
*
* @see {@link decodeHexString} to decode to `string` instead
* @see {@link encodeHex} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeHex() {
	return transformEffect((input, options) => match(decode$2(input), {
		onFailure: () => fail$1(new InvalidValue({ expected: "a valid hexadecimal string" }, input, options)),
		onSuccess: succeed
	}));
}
/**
* Decodes a hexadecimal string to a UTF-8 `string`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input is not valid hex.
*
* **Example** (Decoding hex to string)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeHexString<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("68656c6c6f"), {}))
* result // => Option.some("hello")
* ```
*
* @see {@link decodeHex} to decode to `Uint8Array` instead
* @see {@link encodeHex} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeHexString() {
	return transformEffect((input, options) => match(decodeString$2(input), {
		onFailure: () => fail$1(new InvalidValue({ expected: "a valid hexadecimal string" }, input, options)),
		onSuccess: succeed
	}));
}
/**
* Encodes a present string using `encodeURIComponent`.
*
* **Details**
*
* - Skips `None` inputs.
* - Fails with `SchemaIssue.InvalidValue` if the input contains an unpaired UTF-16 surrogate.
*
* **Example** (Encoding a URI component)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const encode = SchemaGetter.encodeUriComponent<string>()
* const result = Effect.runSync(SchemaGetter.run(encode, Option.some("hello world"), {}))
* result // => Option.some("hello%20world")
* ```
*
* @see {@link decodeUriComponent} for the inverse operation
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUriComponent() {
	return encodeWithWellFormedString(encodeURIComponent);
}
/**
* Decodes a URI component encoded string using `decodeURIComponent`.
*
* **Details**
*
* - Fails with `SchemaIssue.InvalidValue` if the input contains malformed percent-encoding sequences.
*
* **Example** (Decoding a URI component)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeUriComponent<string>()
* const result = await Effect.runPromise(SchemaGetter.run(decode, Option.some("hello%20world"), {}))
* result // => Option.some("hello world")
* ```
*
* @see {@link encodeUriComponent} for the inverse operation
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUriComponent() {
	return transformEffect((input, options) => {
		try {
			return succeed(globalThis.decodeURIComponent(input));
		} catch {
			return fail$1(new InvalidValue({ expected: "a valid URI component" }, input, options));
		}
	});
}
/**
* Decodes a `FormData` object into a nested tree structure using bracket-path notation.
*
* **When to use**
*
* Use when you need a schema getter to parse `FormData` from HTTP requests into
* structured objects.
*
* **Details**
*
* The getter is pure and never fails. It interprets bracket-path keys such as
* `user[name]` and `items[0]` to build nested objects or arrays, and each leaf
* value is a `string` or `Blob`.
*
* **Example** (Decoding FormData)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeFormData()
* const formData = new FormData()
* formData.append("user[name]", "Alice")
* const result = Effect.runSync(SchemaGetter.run(decode, Option.some(formData), {}))
* result // => Option.some({ user: { name: "Alice" } })
* ```
*
* @see {@link encodeFormData} for the corresponding encoder
* @see {@link makeTreeRecord} for the underlying bracket-path parser
* @see {@link decodeURLSearchParams} for the URLSearchParams variant
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeFormData() {
	return transform((input) => makeTreeRecord(Array.from(input.entries())));
}
const collectFormDataEntries = /*#__PURE__*/ collectBracketPathEntries((value) => typeof value === "string" || typeof Blob !== "undefined" && value instanceof Blob);
/**
* Encodes a nested object into a `FormData` instance using bracket-path notation.
*
* **When to use**
*
* Use when you need a schema getter to serialize structured data to `FormData`
* for HTTP requests.
*
* **Details**
*
* The getter is pure and never fails. It flattens nested objects or arrays into
* bracket-path keys such as `user[name]` and `items[0]`. Non-object inputs
* produce an empty `FormData`.
*
* **Example** (Encoding to FormData)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const encode = SchemaGetter.encodeFormData()
* const result = Effect.runSync(SchemaGetter.run(encode, Option.some({ name: "Alice" }), {}))
* Option.map(result, (formData) => formData.get("name")) // => Option.some("Alice")
* ```
*
* @see {@link decodeFormData} for the corresponding decoder
* @see {@link collectBracketPathEntries} for the underlying flattener
* @see {@link encodeURLSearchParams} for the URLSearchParams variant
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeFormData() {
	return transform((input) => {
		const out = new FormData();
		if (typeof input === "object" && input !== null) collectFormDataEntries(input).forEach(([key, value]) => {
			out.append(key, value);
		});
		return out;
	});
}
/**
* Decodes a `URLSearchParams` object into a nested tree structure using bracket-path notation.
*
* **When to use**
*
* Use when you need a schema getter to parse query parameters from URLs into
* structured objects.
*
* **Details**
*
* The getter is pure and never fails. It interprets bracket-path keys such as
* `user[name]` and `items[0]` to build nested objects or arrays, and each leaf
* value is a `string`.
*
* **Example** (Decoding URLSearchParams)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const decode = SchemaGetter.decodeURLSearchParams()
* const params = new URLSearchParams("user[name]=Alice")
* const result = Effect.runSync(SchemaGetter.run(decode, Option.some(params), {}))
* result // => Option.some({ user: { name: "Alice" } })
* ```
*
* @see {@link encodeURLSearchParams} for the corresponding encoder
* @see {@link makeTreeRecord} for the underlying bracket-path parser
* @see {@link decodeFormData} for the FormData variant
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeURLSearchParams() {
	return transform((input) => makeTreeRecord(Array.from(input.entries())));
}
const collectURLSearchParamsEntries = /*#__PURE__*/ collectBracketPathEntries(isString);
/**
* Encodes a nested object into a `URLSearchParams` instance using bracket-path notation.
*
* **When to use**
*
* Use when you need a schema getter to serialize structured data to query
* parameters for URLs.
*
* **Details**
*
* The getter is pure and never fails. It flattens nested objects or arrays into
* bracket-path keys. Non-object inputs produce an empty `URLSearchParams`.
*
* **Example** (Encoding to URLSearchParams)
*
* ```ts import.meta.vitest
* import { Effect, Option, SchemaGetter } from "effect"
*
* const encode = SchemaGetter.encodeURLSearchParams()
* const result = Effect.runSync(SchemaGetter.run(encode, Option.some({ name: "Alice" }), {}))
* Option.map(result, (params) => params.toString()) // => Option.some("name=Alice")
* ```
*
* @see {@link decodeURLSearchParams} for the corresponding decoder
* @see {@link collectBracketPathEntries} for the underlying flattener
* @see {@link encodeFormData} for the FormData variant
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeURLSearchParams() {
	return transform((input) => {
		if (typeof input === "object" && input !== null) return new URLSearchParams(collectURLSearchParamsEntries(input));
		return new URLSearchParams();
	});
}
function bracketPathToTokens(bracketPath) {
	if (bracketPath === "") return [""];
	const replaced = bracketPath.replace(/\[([^\]\r\n\u2028\u2029]*)(\])?/g, (match, content, closing) => closing ? `.${content}` : match);
	const parts = replaced.split(".");
	const start = replaced.startsWith(".") ? 1 : 0;
	return parts.slice(start).map((part) => isCanonicalArrayIndex(part) ? globalThis.Number(part) : part);
}
const MAX_ARRAY_HOLES = 20;
/**
* Builds a nested tree object from a list of bracket-path entries.
*
* **When to use**
*
* Use when you need a schema getter to parse FormData or URLSearchParams
* entries into structured objects.
* - You have flat key-value pairs with bracket-path keys that need nesting.
*
* **Details**
*
* - A bracket path is a string like `"user[address][city]"` that describes nested
*   object/array structure.
* - Interprets bracket paths and constructs the corresponding nested object.
* - Builds and returns a nested object from the input entries.
* - Supported syntax:
*   - `"foo"` → object key `"foo"`
*   - `"foo[bar]"` → nested `{ foo: { bar: ... } }`
*   - `"foo[0]"` → array index `{ foo: [value] }`
*   - `"foo[]"` → append to array `foo`
*   - `""` → real empty key
* - Numeric bracket segments become array indices only when they are valid
*   JavaScript array-index strings; otherwise they remain object keys.
* - An indexed container becomes an array only when it has at most 20 holes
*   (missing indices below its highest index). Otherwise it is returned as an
*   object keyed by the index strings, so untrusted input such as
*   `a[4294967294]` cannot produce huge sparse arrays.
* - Duplicate keys for the same path are merged into arrays.
* - If a structural path conflicts with a previous leaf or a different container
*   type, the later structural path replaces the conflicting value.
* - The notation has no escaping for `.`, `[` or `]`, so keys containing these
*   delimiters cannot be round-tripped without changing their structure.
*
* **Example** (Building a tree from bracket paths)
*
* ```ts import.meta.vitest
* import { SchemaGetter } from "effect"
*
* SchemaGetter.makeTreeRecord([
*   ["user[name]", "Alice"],
*   ["user[tags][]", "admin"],
*   ["user[tags][]", "editor"]
* ]) // => { user: { name: "Alice", tags: ["admin", "editor"] } }
* ```
*
* @see {@link collectBracketPathEntries} for flattening trees into bracket-path entries
* @see {@link decodeFormData} for a higher-level FormData decoder
* @see {@link decodeURLSearchParams} for a higher-level URLSearchParams decoder
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeTreeRecord(bracketPathEntries) {
	const out = {};
	const containers = /* @__PURE__ */ new WeakSet();
	const duplicates = /* @__PURE__ */ new WeakSet();
	const indexed = /* @__PURE__ */ new Map();
	bracketPathEntries.forEach(([key, value]) => {
		const tokens = bracketPathToTokens(key);
		let cur = out;
		for (let i = 0; i < tokens.length; i++) {
			const state = indexed.get(cur);
			const token = tokens[i] === "" && state !== void 0 ? state.length : tokens[i];
			if (state !== void 0 && typeof token === "number") state.length = Math.max(state.length, token + 1);
			const hasOwn = Object.hasOwn(cur, token);
			const current = hasOwn ? cur[token] : void 0;
			if (i === tokens.length - 1) {
				const currentState = indexed.get(current);
				if (currentState !== void 0) assignProperty(current, currentState.length++, value);
				else if (duplicates.has(current)) current.push(value);
				else if (hasOwn) {
					const values = [current, value];
					duplicates.add(values);
					assignProperty(cur, token, values);
				} else assignProperty(cur, token, value);
			} else {
				const next = tokens[i + 1];
				const shouldBeArray = typeof next === "number" || next === "";
				if (containers.has(current) && indexed.has(current) === shouldBeArray) cur = current;
				else {
					const container = {};
					containers.add(container);
					if (shouldBeArray) indexed.set(container, {
						parent: cur,
						key: token,
						length: 0
					});
					assignProperty(cur, token, container);
					cur = container;
				}
			}
		}
	});
	for (const [builder, { key, length, parent }] of Array.from(indexed).reverse()) if (parent[key] === builder && length - Object.keys(builder).length <= MAX_ARRAY_HOLES) assignProperty(parent, key, Object.assign(new Array(length), builder));
	return out;
}
/**
* Flattens a nested object into bracket-path entries, filtering leaf values by a type guard.
*
* **When to use**
*
* Use when you need a schema getter to serialize structured objects to flat
* key-value entries.
* - Building custom `FormData` or `URLSearchParams` encoders.
*
* **Details**
*
* - Takes a nested object and produces flat `[bracketPath, value]` pairs suitable for
*   `FormData` or `URLSearchParams`.
* - Returns a curried function: first call provides the leaf type guard, second call provides the object.
* - Recursively traverses objects and arrays.
* - If all elements of an array are leaves, encodes them as multiple entries with the same key
*   (e.g. `tags=a&tags=b`). Otherwise uses indexed bracket paths (e.g. `items[0]`, `items[1]`).
* - Non-leaf values that aren't objects or arrays are silently skipped.
* - Empty arrays and objects produce no entries, and path delimiters in property
*   names are not escaped. The resulting format is therefore lossy.
*
* **Example** (Flattening an object to bracket paths)
*
* ```ts import.meta.vitest
* import { Predicate, SchemaGetter } from "effect"
*
* const collectStrings = SchemaGetter.collectBracketPathEntries(Predicate.isString)
* const entries = collectStrings({ user: { name: "Alice", tags: ["admin", "editor"] } })
*
* entries // => [["user[name]", "Alice"], ["user[tags]", "admin"], ["user[tags]", "editor"]]
* ```
*
* @see {@link makeTreeRecord} for building trees from bracket-path entries
* @see {@link encodeFormData} for a higher-level FormData encoder
* @see {@link encodeURLSearchParams} for a higher-level URLSearchParams encoder
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function collectBracketPathEntries(isLeaf) {
	return (input) => {
		const bracketPathEntries = [];
		function append(key, value) {
			if (isLeaf(value)) bracketPathEntries.push([key, value]);
			else if (Array.isArray(value)) {
				if (value.every(isLeaf)) value.forEach((v) => {
					bracketPathEntries.push([key, v]);
				});
				else value.forEach((v, i) => {
					append(`${key}[${i}]`, v);
				});
			} else if (typeof value === "object" && value !== null) for (const [k, v] of Object.entries(value)) append(`${key}[${k}]`, v);
		}
		for (const [key, value] of Object.entries(input)) append(key, value);
		return bracketPathEntries;
	};
}
export { BigInt, Date, Number, String, collectBracketPathEntries, decodeBase64, decodeBase64String, decodeBase64Url, decodeBase64UrlString, decodeFormData, decodeHex, decodeHexString, decodeURLSearchParams, decodeUriComponent, encodeBase64, encodeBase64Url, encodeFormData, encodeHex, encodeURLSearchParams, encodeUriComponent, fail, forbidden, forbiddenEncoding, makeTreeRecord, omit, parseJson, passthrough, stringifyJson, transform, transformEffect, transformOptional, transformOptionalEffect, trim, withDefault };
