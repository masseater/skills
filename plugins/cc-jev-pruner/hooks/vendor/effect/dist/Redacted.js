import { equals, symbol } from "./Equal.js";
import { make as make$1 } from "./Equivalence.js";
import { hash, symbol as symbol$1 } from "./Hash.js";
import { PipeInspectableProto } from "./internal/core.js";
import { redactedRegistry, value as value$1 } from "./internal/redacted.js";
import { hasProperty, isString } from "./Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Redacted.js
/**
* Wraps sensitive values so normal output does not reveal them.
*
* A `Redacted<A>` shows a redacted placeholder in string, JSON, and inspection
* output, while still storing the original value for trusted code that needs to
* recover it. This helps reduce accidental leaks in logs and diagnostics. This
* module includes constructors, runtime checks, value recovery, wiping of stored
* values, and comparison helpers that avoid exposing the wrapped value at the
* call site.
*
* @stability stable
* @since 3.3.0
*/
const TypeId = "~effect/Redacted";
/**
* Returns `true` if a value is a `Redacted` wrapper.
*
* **When to use**
*
* Use to validate unknown input and narrow it to `Redacted`.
*
* **Details**
*
* When this function returns `true`, TypeScript narrows the value to
* `Redacted<unknown>`.
*
* **Example** (Checking for redacted values)
*
* ```ts import.meta.vitest
* import { Redacted } from "effect"
*
* const secret = Redacted.make("my-secret")
* const plainString = "not-secret"
*
* Redacted.isRedacted(secret) // => true
* Redacted.isRedacted(plainString) // => false
* ```
*
* @stability stable
* @category guards
* @since 3.3.0
*/
const isRedacted = (u) => hasProperty(u, TypeId);
/**
* Creates a `Redacted` wrapper for a sensitive value.
*
* **When to use**
*
* Use to wrap a sensitive value so normal string, JSON, and inspection output
* is redacted.
*
* **Details**
*
* The wrapper redacts string, JSON, and inspection output to reduce accidental
* disclosure. The original value remains retrievable with `Redacted.value`
* until the wrapper is wiped or becomes unreachable.
*
* **Example** (Creating a redacted value)
*
* ```ts import.meta.vitest
* import { Redacted } from "effect"
*
* const API_KEY = Redacted.make("1234567890")
* String(API_KEY) // => "<redacted>"
* ```
*
* @stability stable
* @category constructors
* @since 3.3.0
*/
const make = (value, options) => {
	const self = Object.create(Proto);
	if (options?.label) self.label = options.label;
	redactedRegistry.set(self, value);
	return self;
};
const Proto = {
	[TypeId]: { _A: (_) => _ },
	label: void 0,
	...PipeInspectableProto,
	toJSON() {
		return this.toString();
	},
	toString() {
		return `<redacted${isString(this.label) ? ":" + this.label : ""}>`;
	},
	[symbol$1]() {
		return hash(redactedRegistry.get(this));
	},
	[symbol](that) {
		return isRedacted(that) && equals(redactedRegistry.get(this), redactedRegistry.get(that));
	}
};
/**
* Retrieves the original value from a `Redacted` instance. Use this function
* with caution, as it exposes the sensitive data.
*
* **When to use**
*
* Use when you need the underlying sensitive value at a trusted boundary.
*
* **Example** (Retrieving a redacted value)
*
* ```ts import.meta.vitest
* import { Redacted } from "effect"
*
* const API_KEY = Redacted.make("1234567890")
*
* Redacted.value(API_KEY) // => "1234567890"
* ```
*
* @stability stable
* @category getters
* @since 3.3.0
*/
const value = value$1;
/**
* Generates an equivalence relation for `Redacted<A>` values based on an
* equivalence relation for the underlying values `A`. This function is useful
* for comparing `Redacted` instances without exposing their contents.
*
* **When to use**
*
* Use when you need to compare wrapped secrets through an approved equality
* rule without exposing the underlying values at each comparison site.
*
* **Example** (Comparing redacted values)
*
* ```ts import.meta.vitest
* import { Equivalence, Redacted } from "effect"
*
* const API_KEY1 = Redacted.make("1234567890")
* const API_KEY2 = Redacted.make("1-34567890")
* const API_KEY3 = Redacted.make("1234567890")
*
* const equivalence = Redacted.makeEquivalence(Equivalence.strictEqual<string>())
*
* equivalence(API_KEY1, API_KEY2) // => false
* equivalence(API_KEY1, API_KEY3) // => true
* ```
*
* @stability stable
* @category instances
* @since 4.0.0
*/
const makeEquivalence = (isEquivalent) => make$1((x, y) => isEquivalent(value(x), value(y)));
export { isRedacted, make, makeEquivalence, value };
