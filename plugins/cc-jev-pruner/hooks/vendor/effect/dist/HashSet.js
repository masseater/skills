import { fromIterable as fromIterable$1, isHashSet as isHashSet$1, size as size$1 } from "./internal/hashSet.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/HashSet.js
/**
* Creates a HashSet from an iterable collection of values.
*
* **Example** (Creating a HashSet from an iterable)
*
* ```ts import.meta.vitest
* import { HashSet } from "effect"
*
* HashSet.fromIterable(["a", "b", "c", "b", "a"]) // => HashSet.make("a", "b", "c")
*
* HashSet.fromIterable(new Set([1, 2, 3])) // => HashSet.make(1, 2, 3)
*
* HashSet.fromIterable("hello") // => HashSet.make("h", "e", "l", "o")
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const fromIterable = fromIterable$1;
/**
* Checks whether a value is a HashSet.
*
* **Example** (Checking for a HashSet)
*
* ```ts import.meta.vitest
* import { HashSet } from "effect"
*
* const set = HashSet.make(1, 2, 3)
* const array = [1, 2, 3]
*
* HashSet.isHashSet(set) // => true
* HashSet.isHashSet(array) // => false
* HashSet.isHashSet(null) // => false
* ```
*
* @stability stable
* @category guards
* @since 2.0.0
*/
const isHashSet = isHashSet$1;
/**
* Returns the number of values in the HashSet.
*
* **Example** (Getting the HashSet size)
*
* ```ts import.meta.vitest
* import { HashSet } from "effect"
*
* HashSet.size(HashSet.empty<string>()) // => 0
*
* HashSet.size(HashSet.make("a", "b")) // => 2
*
* HashSet.size(HashSet.fromIterable(["x", "y", "z", "x", "y"])) // => 3
* ```
*
* @stability stable
* @category getters
* @since 2.0.0
*/
const size = size$1;
export { fromIterable, isHashSet, size };
