import { dual } from "./Function.js";
import { isSome, none, some } from "./Option.js";
import { isBoolean } from "./Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Iterable.js
/**
* Returns the first element that satisfies the specified
* predicate, or `None` if no such element exists.
*
* **Example** (Finding the first match)
*
* ```ts import.meta.vitest
* import { Iterable, Option } from "effect"
*
* const numbers = [1, 3, 4, 6, 8]
* const firstEven = Iterable.findFirst(numbers, (x) => x % 2 === 0)
* firstEven // => Option.some(4)
*
* const firstGreaterThan10 = Iterable.findFirst(numbers, (x) => x > 10)
* firstGreaterThan10 // => Option.none()
*
* // With index
* const letters = ["a", "b", "c", "d"]
* const atEvenIndex = Iterable.findFirst(letters, (_, i) => i % 2 === 0)
* atEvenIndex // => Option.some("a")
*
* // Type refinement
* const mixed: Array<string | number> = [1, "hello", 2, "world"]
* const firstString = Iterable.findFirst(
*   mixed,
*   (x): x is string => typeof x === "string"
* )
* firstString // => Option.some("hello")
*
* // Transform during search
* const findSquareRoot = Iterable.findFirst([1, 4, 9, 16], (x) => {
*   const sqrt = Math.sqrt(x)
*   return Number.isInteger(sqrt) ? Option.some(sqrt) : Option.none()
* })
* findSquareRoot // => Option.some(1)
* ```
*
* @stability stable
* @category searching
* @since 2.0.0
*/
const findFirst = /*#__PURE__*/ dual(2, (self, f) => {
	let i = 0;
	for (const a of self) {
		const o = f(a, i);
		if (isBoolean(o)) {
			if (o) return some(a);
		} else if (isSome(o)) return o;
		i++;
	}
	return none();
});
/**
* Filters an iterable to only include elements that match a predicate.
*
* **Details**
*
* This function creates a new iterable containing only the elements for which
* the predicate function returns true. Like map, this operation is lazy and
* elements are only tested when the iterable is consumed.
*
* **Example** (Filtering elements)
*
* ```ts import.meta.vitest
* import { Iterable } from "effect"
*
* // Filter even numbers
* const numbers = [1, 2, 3, 4, 5, 6]
* const evens = Iterable.filter(numbers, (x) => x % 2 === 0)
* Array.from(evens) // => [2, 4, 6]
*
* // Filter with index
* const items = ["a", "b", "c", "d"]
* const oddPositions = Iterable.filter(items, (_, i) => i % 2 === 1)
* Array.from(oddPositions) // => ["b", "d"]
*
* // Type refinement
* const mixed: Array<string | number> = ["hello", 42, "world", 100]
* const onlyStrings = Iterable.filter(
*   mixed,
*   (x): x is string => typeof x === "string"
* )
* Array.from(onlyStrings) // => ["hello", "world"]
*
* // Combine with map
* const processed = Iterable.map(
*   Iterable.filter([1, 2, 3, 4, 5], (x) => x > 2),
*   (x) => x * 10
* )
* Array.from(processed) // => [30, 40, 50]
* ```
*
* @stability stable
* @category filtering
* @since 2.0.0
*/
const filter = /*#__PURE__*/ dual(2, (self, predicate) => ({ [Symbol.iterator]() {
	const iterator = self[Symbol.iterator]();
	let i = 0;
	return { next() {
		let result = iterator.next();
		while (!result.done) {
			if (predicate(result.value, i++)) return {
				done: false,
				value: result.value
			};
			result = iterator.next();
		}
		return {
			done: true,
			value: void 0
		};
	} };
} }));
export { filter, findFirst };
