import "./Predicate.js";
import { Tuple } from "./Equivalence.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Tuple.js
/**
* Creates a tuple from the provided arguments.
*
* **When to use**
*
* Use when you need a properly typed tuple without writing `[a, b, c] as const`
* or another manual cast.
*
* **Details**
*
* The returned value has the exact tuple type, with each element's literal type
* preserved.
*
* **Example** (Creating a tuple)
*
* ```ts import.meta.vitest
* import { Tuple } from "effect"
*
* Tuple.make(10, 20, "red") // => [10, 20, "red"]
* ```
*
* @see {@link get} – access a single element by index
* @see {@link appendElement} – append an element to a tuple
* @stability stable
* @category constructors
* @since 2.0.0
*/
const make = (...elements) => elements;
/**
* Creates an `Equivalence` for tuples by comparing corresponding elements
* using the provided per-position `Equivalence`s. Two tuples are equivalent
* when all their corresponding elements are equivalent.
*
* **When to use**
*
* Use when you need an `Equivalence` to compare tuples element-by-element.
*
* **Details**
*
* This is an alias of `Equivalence.Tuple`.
*
* **Example** (Comparing tuples for equivalence)
*
* ```ts import.meta.vitest
* import { Equivalence, Tuple } from "effect"
*
* const eq = Tuple.makeEquivalence([
*   Equivalence.strictEqual<string>(),
*   Equivalence.strictEqual<number>()
* ])
*
* eq(["Alice", 30], ["Alice", 30]) // => true
* eq(["Alice", 30], ["Bob", 30]) // => false
* ```
*
* @see {@link makeOrder} – create an `Order` for tuples
* @stability stable
* @category instances
* @since 4.0.0
*/
const makeEquivalence = Tuple;
export { make, makeEquivalence };
