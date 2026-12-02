import { dual } from "./Function.js";
import { assignProperty, ownEnumerableKeys } from "./internal/record.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Struct.js
/**
* Creates a new struct containing only the specified keys.
*
* **When to use**
*
* Use to narrow a struct down to a subset of its properties.
*
* **Details**
*
* Copies only own enumerable string and symbol properties of the input.
* Non-enumerable and inherited properties are ignored even if listed in `keys`.
*
* **Gotchas**
*
* Keys not present in the struct are silently ignored.
*
* **Example** (Selecting specific properties)
*
* ```ts import.meta.vitest
* import { pipe, Struct } from "effect"
*
* const user = { name: "Alice", age: 30, admin: true }
* pipe(user, Struct.pick(["name", "age"])) // => { name: "Alice", age: 30 }
* ```
*
* @see {@link omit} – the inverse (exclude keys instead)
* @see {@link get} – extract a single value
* @stability stable
* @category filtering
* @since 2.0.0
*/
const pick = /*#__PURE__*/ dual(2, (self, keys) => {
	return buildStruct(self, (k, v) => hasPropertyKey(keys, k) ? [k, v] : void 0);
});
/**
* Creates a new struct with the specified keys removed.
*
* **When to use**
*
* Use to exclude sensitive or irrelevant fields from a struct.
*
* **Details**
*
* Copies only own enumerable string and symbol properties of the input, except
* for the specified keys. Non-enumerable and inherited properties are ignored.
*
* **Gotchas**
*
* Keys not present in the struct are silently ignored.
*
* **Example** (Removing a property)
*
* ```ts import.meta.vitest
* import { pipe, Struct } from "effect"
*
* const user = { name: "Alice", age: 30, password: "secret" }
* pipe(user, Struct.omit(["password"])) // => { name: "Alice", age: 30 }
* ```
*
* @see {@link pick} – the inverse (keep only specified keys)
* @stability stable
* @category filtering
* @since 2.0.0
*/
const omit = /*#__PURE__*/ dual(2, (self, keys) => {
	return buildStruct(self, (k, v) => !hasPropertyKey(keys, k) ? [k, v] : void 0);
});
/**
* Merges two structs into a new struct. When both structs share a key, the
* value from `that` (the second struct) wins.
*
* **When to use**
*
* Use when you want `{ ...self, ...that }` with proper types.
*
* **Details**
*
* The result type is `Simplify<Assign<S, O>>`.
* Copies only own enumerable string and symbol properties from each input.
* Non-enumerable and inherited properties are ignored.
*
* **Example** (Merging structs with overlapping keys)
*
* ```ts import.meta.vitest
* import { pipe, Struct } from "effect"
*
* const defaults = { theme: "light", lang: "en" }
* const overrides = { theme: "dark", fontSize: 14 }
* pipe(defaults, Struct.assign(overrides)) // => { theme: "dark", lang: "en", fontSize: 14 }
* ```
*
* @see {@link Assign} – the type-level equivalent
* @see {@link evolve} – transform individual values instead of replacing them
* @stability stable
* @category combining
* @since 4.0.0
*/
const assign = /*#__PURE__*/ dual(2, (self, that) => {
	return {
		...self,
		...that
	};
});
/**
* Renames keys in a struct using a static `{ oldKey: newKey }` mapping. Keys
* not mentioned in the mapping are copied unchanged.
*
* **When to use**
*
* Use when you need simple, declarative key renaming without custom logic.
*
* **Details**
*
* For computed key names, use {@link evolveKeys} instead.
* Traverses only own enumerable string and symbol properties of `self`.
* Non-enumerable and inherited source properties are ignored. Matching entries
* must be own properties of `mapping`, but may be non-enumerable.
*
* **Example** (Renaming keys)
*
* ```ts import.meta.vitest
* import { pipe, Struct } from "effect"
*
* const result = pipe(
*   { firstName: "Alice", lastName: "Smith", age: 30 },
*   Struct.renameKeys({ firstName: "first", lastName: "last" })
* )
* result // => { first: "Alice", last: "Smith", age: 30 }
* ```
*
* @see {@link evolveKeys} – rename keys using functions
* @see {@link evolveEntries} – rename keys and transform values
* @stability stable
* @category transforming
* @since 4.0.0
*/
const renameKeys = /*#__PURE__*/ dual(2, (self, mapping) => {
	return buildStruct(self, (k, v) => [Object.hasOwn(mapping, k) ? mapping[k] : k, v]);
});
/**
* Wraps a plain function as a {@link Lambda} value so it can be used with
* {@link map}, {@link mapPick}, and {@link mapOmit}.
*
* **When to use**
*
* Use to create a typed lambda for struct mapping APIs that need type-level
* input and output tracking.
*
* **Details**
*
* The type parameter `L` encodes both the input and output types at the type
* level, allowing the compiler to track how struct value types change. At
* runtime, the returned value is the same function; `lambda` only adjusts the
* type.
*
* **Example** (Wrapping values in arrays)
*
* ```ts import.meta.vitest
* import { pipe, Struct } from "effect"
*
* interface AsArray extends Struct.Lambda {
*   <A>(self: A): Array<A>
*   readonly "~lambda.out": Array<this["~lambda.in"]>
* }
*
* const asArray = Struct.lambda<AsArray>((a) => [a])
* const result = pipe({ x: 1, y: "hello" }, Struct.map(asArray))
* result // => { x: [1], y: ["hello"] }
* ```
*
* @see {@link Lambda} – the type-level interface
* @see {@link map} – apply a lambda to all struct values
* @stability stable
* @category constructors
* @since 4.0.0
*/
const lambda = (f) => f;
/**
* Applies a {@link Lambda} transformation to every value in a struct.
*
* **When to use**
*
* Use when you want to apply the same function to every value in a struct.
*
* **Details**
*
* The lambda must be created with {@link lambda} so the compiler can track the
* output types.
* Only own enumerable string and symbol properties of the input are mapped.
* Non-enumerable and inherited properties are ignored.
*
* **Example** (Wrapping every value in an array)
*
* ```ts import.meta.vitest
* import { pipe, Struct } from "effect"
*
* interface AsArray extends Struct.Lambda {
*   <A>(self: A): Array<A>
*   readonly "~lambda.out": Array<this["~lambda.in"]>
* }
*
* const asArray = Struct.lambda<AsArray>((a) => [a])
* const result = pipe({ width: 10, height: 20 }, Struct.map(asArray))
* result // => { width: [10], height: [20] }
* ```
*
* @see {@link mapPick} – apply a lambda only to selected keys
* @see {@link mapOmit} – apply a lambda to all keys except selected ones
* @see {@link evolve} – apply different functions to different keys
* @stability stable
* @category mapping
* @since 4.0.0
*/
const map = /*#__PURE__*/ dual(2, (self, lambda) => {
	return buildStruct(self, (k, v) => [k, lambda(v)]);
});
function hasPropertyKey(keys, key) {
	return keys.some((candidate) => candidate === key || typeof candidate === "number" && String(candidate) === key);
}
/**
* Walk `source`; for each key decide what to emit via the small callback.
*
* The callback returns either
*   • `undefined`  → nothing is copied, or
*   • `[newKey, newVal]`
*
* so every public API just supplies a different callback.
*/
function buildStruct(source, f) {
	const out = {};
	for (const k of ownEnumerableKeys(source)) {
		const res = f(k, source[k]);
		if (res) {
			const [nk, nv] = res;
			assignProperty(out, nk, nv);
		}
	}
	return out;
}
export { assign, lambda, map, omit, pick, renameKeys };
