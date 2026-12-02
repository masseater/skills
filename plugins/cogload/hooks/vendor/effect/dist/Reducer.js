// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Reducer.js
/**
* Reusable strategies for reducing many values into one value. A `Reducer<A>`
* extends `Combiner.Combiner` with an `initialValue` for empty collections and
* a `combineAll` method for folding an entire iterable. This module provides a
* constructor for reducers and a helper for reversing the order in which values
* are combined.
*
* @stability stable
* @since 4.0.0
*/
/**
* Creates a `Reducer` from a `combine` function and an `initialValue`.
*
* **When to use**
*
* Use when you have a custom reducing operation not covered by a pre-built reducer.
* - You want to provide an optimized `combineAll` (e.g. short-circuiting on
*   a known absorbing element like `0` for multiplication).
*
* **Details**
*
* - If `combineAll` is omitted, a default left-to-right fold starting from
*   `initialValue` is used.
* - If `combineAll` is provided, it completely replaces the default fold.
*
* **Example** (Multiplying with short-circuit)
*
* ```ts import.meta.vitest
* import { Reducer } from "effect"
*
* const Product = Reducer.make<number>(
*   (a, b) => a * b,
*   1,
*   (collection) => {
*     let acc = 1
*     for (const n of collection) {
*       if (n === 0) return 0
*       acc *= n
*     }
*     return acc
*   }
* )
*
* Product.combineAll([2, 3, 4]) // => 24
* Product.combineAll([2, 0, 4]) // => 0
* ```
*
* @see {@link Reducer} – the interface this creates
* @see {@link flip} – reverse the argument order
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function make(combine, initialValue, combineAll) {
	return {
		combine,
		initialValue,
		combineAll: combineAll ?? ((collection) => {
			let out = initialValue;
			for (const value of collection) out = combine(out, value);
			return out;
		})
	};
}
export { make };
