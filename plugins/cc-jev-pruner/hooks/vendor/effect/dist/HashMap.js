import { entries as entries$1, fromIterable as fromIterable$1, isHashMap as isHashMap$1, size as size$1 } from "./internal/hashMap.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/HashMap.js
/**
* Stores key/value entries in an immutable hash map.
*
* A `HashMap<Key, Value>` hashes keys and resolves matches with Effect's
* structural equality rules. Lookup, insertion, removal, and transformation
* operations return new maps, while temporary mutation helpers support efficient
* batch updates. This module also includes constructors, iteration, conversion,
* mapping, filtering, and reducing helpers.
*
* @stability stable
* @since 2.0.0
*/
/**
* Checks whether a value is a HashMap.
*
* **Example** (Checking HashMap values)
*
* ```ts import.meta.vitest
* import { HashMap } from "effect"
*
* const map = HashMap.make(["a", 1], ["b", 2])
* const notMap = { a: 1 }
*
* HashMap.isHashMap(map) // => true
* HashMap.isHashMap(notMap) // => false
* HashMap.isHashMap(null) // => false
* ```
*
* @stability stable
* @category guards
* @since 2.0.0
*/
const isHashMap = isHashMap$1;
/**
* Creates a new `HashMap` from an iterable collection of key/value pairs.
*
* **Example** (Creating a HashMap from an iterable)
*
* ```ts import.meta.vitest
* import { HashMap } from "effect"
*
* const entries = [["a", 1], ["b", 2], ["c", 3]] as const
* HashMap.fromIterable(entries) // => HashMap.make(["a", 1], ["b", 2], ["c", 3])
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const fromIterable = fromIterable$1;
/**
* Returns an `IterableIterator` of the entries within the `HashMap`.
*
* **Example** (Iterating entries)
*
* ```ts import.meta.vitest
* import { HashMap } from "effect"
*
* // Create a configuration map
* const config = HashMap.make(
*   ["database.host", "localhost"],
*   ["database.port", "5432"],
*   ["cache.enabled", "true"]
* )
*
* // Sort the derived array for deterministic output
* const settings = Array.from(HashMap.entries(config))
*   .sort(([left], [right]) => left.localeCompare(right))
*   .map(([key, value]) => `Setting ${key} = ${value}`)
*
* settings // => ["Setting cache.enabled = true", "Setting database.host = localhost", "Setting database.port = 5432"]
*
* // Convert to array when you need all entries at once
* Array.from(HashMap.entries(config)).length // => 3
* ```
*
* @stability stable
* @category getters
* @since 2.0.0
*/
const entries = entries$1;
/**
* Returns an `Array<[K, V]>` of the entries within the `HashMap`.
*
* **Example** (Converting entries to an array)
*
* ```ts import.meta.vitest
* import { HashMap } from "effect"
*
* const gameScores = HashMap.make(
*   ["alice", 1250],
*   ["bob", 980],
*   ["charlie", 1100]
* )
*
* // Convert to entries for processing
* const scoreEntries = HashMap.toEntries(gameScores)
*
* // Sort by score (descending)
* const leaderboard = scoreEntries
*   .sort(([, a], [, b]) => b - a)
*   .map(([player, score], rank) => `${rank + 1}. ${player}: ${score}`)
*
* leaderboard // => ["1. alice: 1250", "2. charlie: 1100", "3. bob: 980"]
*
* // Convert back to HashMap if needed
* HashMap.fromIterable(scoreEntries) // => HashMap.make(["alice", 1250], ["charlie", 1100], ["bob", 980])
* ```
*
* @stability stable
* @category getters
* @since 2.0.0
*/
const toEntries = (self) => Array.from(entries(self));
/**
* Returns the number of entries within the `HashMap`.
*
* **Example** (Getting the size)
*
* ```ts import.meta.vitest
* import { HashMap } from "effect"
*
* const emptyMap = HashMap.empty<string, number>()
* const map = HashMap.make(["a", 1], ["b", 2], ["c", 3])
*
* HashMap.size(emptyMap) // => 0
* HashMap.size(map) // => 3
* ```
*
* @stability stable
* @category getters
* @since 2.0.0
*/
const size = size$1;
export { entries, fromIterable, isHashMap, size, toEntries };
