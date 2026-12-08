import { findFirst, fromIterable, makeEquivalence } from "../Array.js";
import { Reference, get } from "../Context.js";
import { asEquivalence, symbol } from "../Equal.js";
import { make as make$1, strictEqual } from "../Equivalence.js";
import { dual } from "../Function.js";
import { array, symbol as symbol$1 } from "../Hash.js";
import { PipeInspectableProto } from "../internal/core.js";
import { assignProperty } from "../internal/record.js";
import { map } from "../Option.js";
import { hasProperty } from "../Predicate.js";
import { redact as redact$1, symbolRedactable } from "../Redactable.js";
import { isRedacted, make as make$2 } from "../Redacted.js";
import { makeEquivalence as makeEquivalence$1 } from "../Tuple.js";
import { isRedactedName as isRedactedName$1 } from "./Headers.js";
import { unwrap } from "./internal/urlParams.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/http/UrlParams.js
/**
* Models URL query parameters as ordered string pairs.
*
* `UrlParams` is used for HTTP client query strings, URL-encoded form bodies,
* and server-side decoding. Values can be built from records, iterables, or
* native `URLSearchParams`, then updated, serialized, converted to a `URL`, or
* decoded with schemas.
*
* @stability unstable
* @since 4.0.0
*/
const TypeId = "~effect/http/UrlParams";
/**
* Returns `true` when a value is a `UrlParams` instance.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isUrlParams = (u) => hasProperty(u, TypeId);
const Proto = {
	...PipeInspectableProto,
	[TypeId]: TypeId,
	[Symbol.iterator]() {
		return this.params[Symbol.iterator]();
	},
	[symbolRedactable](context) {
		return {
			_id: "UrlParams",
			params: Object.fromEntries(redact(this, get(context, CurrentRedactedNames)))
		};
	},
	toJSON() {
		return redact$1(this);
	},
	[symbol](that) {
		return Equivalence(this, that);
	},
	[symbol$1]() {
		return array(this.params.flat());
	}
};
/**
* Creates `UrlParams` from ordered key-value pairs.
*
* **Details**
*
* The input pairs are used as-is and are not coerced or normalized.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const make = (params) => {
	const self = Object.create(Proto);
	self.params = params;
	return self;
};
/**
* Creates `UrlParams` from a supported input shape.
*
* **Details**
*
* Primitive values are converted to strings, arrays produce repeated parameters,
* nested records use bracket notation, and `undefined` values are omitted.
* `Redacted` values are kept as-is.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const fromInput = (input) => {
	if (isUrlParams(input)) return input;
	const parsed = fromInputNested(input);
	const out = [];
	for (let i = 0; i < parsed.length; i++) if (Array.isArray(parsed[i][0])) {
		const [keys, value] = parsed[i];
		out.push([`${keys[0]}[${keys.slice(1).join("][")}]`, value]);
	} else out.push(parsed[i]);
	return make(out);
};
const fromInputNested = (input) => {
	const entries = typeof input[Symbol.iterator] === "function" ? fromIterable(input) : Object.entries(input);
	const out = [];
	for (const [key, value] of entries) if (Array.isArray(value)) {
		for (let i = 0; i < value.length; i++) if (value[i] !== void 0) out.push([key, coerce(value[i])]);
	} else if (value !== null && typeof value === "object" && !isRedacted(value)) {
		const nested = fromInputNested(value);
		for (const [k, v] of nested) out.push([[key, ...typeof k === "string" ? [k] : k], v]);
	} else if (value !== void 0) out.push([key, coerce(value)]);
	return out;
};
const coerce = (value) => isRedacted(value) ? value : String(value);
/**
* Provides an order-sensitive `Equivalence` instance for `UrlParams`.
*
* **Details**
*
* Two values are equivalent when they contain the same key-value pairs in the same
* order.
*
* @stability unstable
* @category instances
* @since 4.0.0
*/
const Equivalence = /*#__PURE__*/ make$1((a, b) => arrayEquivalence(a.params, b.params));
const arrayEquivalence = /*#__PURE__*/ makeEquivalence(/*#__PURE__*/ makeEquivalence$1([/*#__PURE__*/ strictEqual(), /*#__PURE__*/ asEquivalence()]));
/**
* Returns the first value for a query parameter key safely.
*
* **When to use**
*
* Use when duplicate query parameters are ordered and the first occurrence has
* precedence.
*
* **Details**
*
* Returns `Option.none` when the key is absent.
*
* @stability unstable
* @category combinators
* @since 4.0.0
*/
const getFirst = /*#__PURE__*/ dual(2, (self, key) => findFirst(self.params, ([k]) => k === key).pipe(map(([, value]) => unwrap(value))));
/**
* Builds a `Record` containing all the key-value pairs in the given `UrlParams`
* as `string` (if only one value for a key) or a `NonEmptyArray<string>`
* (when more than one value for a key)
*
* **Example** (Converting parameters to a record)
*
* ```ts import.meta.vitest
* import { UrlParams } from "effect/http"
*
* const urlParams = UrlParams.fromInput({
*   a: 1,
*   b: true,
*   c: "string",
*   e: [1, 2, 3]
* })
* UrlParams.toRecord(urlParams) // => { a: "1", b: "true", c: "string", e: ["1", "2", "3"] }
* ```
*
* @stability unstable
* @category converting
* @since 4.0.0
*/
const toRecord = (self) => {
	const out = {};
	for (const [k, v] of self.params) {
		const value = unwrap(v);
		if (!Object.hasOwn(out, k)) assignProperty(out, k, value);
		else {
			const current = out[k];
			if (typeof current === "string") assignProperty(out, k, [current, value]);
			else current.push(value);
		}
	}
	return out;
};
/**
* Builds a readonly record from `UrlParams`.
*
* **Details**
*
* Keys with one value map to a string, and keys with multiple values map to a
* non-empty readonly array of strings.
*
* @stability unstable
* @category converting
* @since 4.0.0
*/
const toReadonlyRecord = toRecord;
/**
* Returns the parameter pairs with selected values wrapped in `Redacted`.
*
* **Details**
*
* Keeps `Redacted` values and wraps values whose names match `isRedactedName`,
* preserving order and repeated names.
*
* @stability unstable
* @category combinators
* @since 4.0.0
*/
const redact = /*#__PURE__*/ dual(2, (self, key) => {
	const patterns = Array.isArray(key) ? key : [key];
	return self.params.map(([name, value]) => [name, typeof value === "string" && isRedactedName(name, patterns) ? make$2(value) : value]);
});
/**
* Checks whether a parameter name matches one of the redaction patterns.
*
* **Details**
*
* String patterns match case-insensitively; regular expressions test the name.
*
* @stability unstable
* @category combinators
* @since 4.0.0
*/
const isRedactedName = isRedactedName$1;
/**
* Query parameter names or patterns to redact in inspection, spans and errors.
*
* **Details**
*
* Defaults match the OpenTelemetry `url.full` list: `X-Amz-Signature`,
* `X-Amz-Credential`, `X-Amz-Security-Token`, `AWSAccessKeyId`, `Signature`,
* `sig` and `X-Goog-Signature`.
* A custom list replaces the defaults. Matching uses `isRedactedName`.
* Redaction leaves request URLs and parameter values unchanged. `Redacted`
* values are redacted regardless of this list.
*
* @stability unstable
* @category services
* @since 4.0.0
*/
const CurrentRedactedNames = /*#__PURE__*/ Reference("effect/http/UrlParams/CurrentRedactedNames", { defaultValue: () => [
	"X-Amz-Signature",
	"X-Amz-Credential",
	"X-Amz-Security-Token",
	"AWSAccessKeyId",
	"Signature",
	"sig",
	"X-Goog-Signature"
] });
export { CurrentRedactedNames, Equivalence, fromInput, getFirst, isRedactedName, isUrlParams, make, redact, toReadonlyRecord, toRecord };
