// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Combiner.js
/**
* Creates a `Combiner` from a binary function.
*
* **When to use**
*
* Use when you have a custom combining operation that is not covered by
* the built-in constructors (`min`, `max`, `first`, `last`, `constant`).
*
* **Details**
*
* The returned combiner's `combine` method delegates to the provided function.
* Any purity, associativity, or mutation behavior comes from that function.
*
* **Example** (Multiplying numbers)
*
* ```ts import.meta.vitest
* import { Combiner } from "effect"
*
* const Product = Combiner.make<number>((self, that) => self * that)
*
* Product.combine(3, 5) // => 15
* ```
*
* @see {@link Combiner} – the interface this creates
* @stability stable
* @category constructors
* @since 4.0.0
*/
function make(combine) {
	return { combine };
}
export { make };
