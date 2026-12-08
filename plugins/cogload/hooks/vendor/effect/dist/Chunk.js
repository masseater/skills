import { equals, symbol } from "./Equal.js";
import { make } from "./Equivalence.js";
import { format } from "./Formatter.js";
import { array, symbol as symbol$1 } from "./Hash.js";
import { NodeInspectSymbol, toJson } from "./Inspectable.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty } from "./Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Chunk.js
const TypeId = "~effect/Chunk";
function copy(src, srcPos, dest, destPos, len) {
	for (let i = srcPos; i < Math.min(src.length, srcPos + len); i++) dest[destPos + i - srcPos] = src[i];
	return dest;
}
const emptyArray = [];
/**
* Creates an `Equivalence` for chunks that compares chunk lengths and then
* compares corresponding elements with the provided element equivalence.
*
* **Example** (Comparing chunks for equivalence)
*
* ```ts import.meta.vitest
* import { Chunk, Equivalence } from "effect"
*
* const chunk1 = Chunk.make(1, 2, 3)
* const chunk2 = Chunk.make(1, 2, 3)
* const chunk3 = Chunk.make(1, 2, 4)
*
* const eq = Chunk.makeEquivalence(Equivalence.strictEqual<number>())
* eq(chunk1, chunk2) // => true
* eq(chunk1, chunk3) // => false
* ```
*
* @stability stable
* @category instances
* @since 4.0.0
*/
const makeEquivalence = (isEquivalent) => make((self, that) => {
	if (self.length !== that.length) return false;
	const as = toReadonlyArray(self);
	const bs = toReadonlyArray(that);
	for (let i = 0; i < as.length; i++) if (!isEquivalent(as[i], bs[i])) return false;
	return true;
});
const _equivalence = /*#__PURE__*/ makeEquivalence(equals);
const ChunkProto = {
	[TypeId]: { _A: (_) => _ },
	toString() {
		return `Chunk(${format(toReadonlyArray(this))})`;
	},
	toJSON() {
		return {
			_id: "Chunk",
			values: toJson(toReadonlyArray(this))
		};
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	},
	[symbol](that) {
		return isChunk(that) && _equivalence(this, that);
	},
	[symbol$1]() {
		return array(toReadonlyArray(this));
	},
	[Symbol.iterator]() {
		switch (this.backing._tag) {
			case "IArray": return this.backing.array[Symbol.iterator]();
			case "IEmpty": return emptyArray[Symbol.iterator]();
			default: return toReadonlyArray(this)[Symbol.iterator]();
		}
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
const makeChunk = (backing) => {
	const chunk = Object.create(ChunkProto);
	chunk.backing = backing;
	switch (backing._tag) {
		case "IEmpty":
			chunk.length = 0;
			chunk.depth = 0;
			chunk.left = chunk;
			chunk.right = chunk;
			break;
		case "IConcat":
			chunk.length = backing.left.length + backing.right.length;
			chunk.depth = 1 + Math.max(backing.left.depth, backing.right.depth);
			chunk.left = backing.left;
			chunk.right = backing.right;
			break;
		case "IArray":
			chunk.length = backing.array.length;
			chunk.depth = 0;
			chunk.left = _empty;
			chunk.right = _empty;
			break;
		case "ISingleton":
			chunk.length = 1;
			chunk.depth = 0;
			chunk.left = _empty;
			chunk.right = _empty;
			break;
		case "ISlice":
			chunk.length = backing.length;
			chunk.depth = 0;
			chunk.left = _empty;
			chunk.right = _empty;
	}
	return chunk;
};
/**
* Checks whether `u` is a `Chunk<unknown>`
*
* **Example** (Checking for chunks)
*
* ```ts import.meta.vitest
* import { Chunk } from "effect"
*
* const chunk = Chunk.make(1, 2, 3)
* const array = [1, 2, 3]
*
* Chunk.isChunk(chunk) // => true
* Chunk.isChunk(array) // => false
* Chunk.isChunk("string") // => false
* ```
*
* @stability stable
* @category guards
* @since 2.0.0
*/
const isChunk = (u) => hasProperty(u, TypeId);
const _empty = /*#__PURE__*/ makeChunk({ _tag: "IEmpty" });
/**
* Creates an empty `Chunk`.
*
* **Example** (Creating an empty chunk)
*
* ```ts import.meta.vitest
* import { Chunk } from "effect"
*
* Chunk.size(Chunk.empty()) // => 0
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const empty = () => _empty;
/**
* Builds a `NonEmptyChunk` from a single element.
*
* **Example** (Creating a single-element chunk)
*
* ```ts import.meta.vitest
* import { Chunk } from "effect"
*
* Chunk.toArray(Chunk.of("hello")) // => ["hello"]
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const of = (a) => makeChunk({
	_tag: "ISingleton",
	a
});
const copyToArray = (self, array, initial) => {
	switch (self.backing._tag) {
		case "IArray":
			copy(self.backing.array, 0, array, initial, self.length);
			break;
		case "IConcat":
			copyToArray(self.left, array, initial);
			copyToArray(self.right, array, initial + self.left.length);
			break;
		case "ISingleton":
			array[initial] = self.backing.a;
			break;
		case "ISlice": copy(toReadonlyArray(self.backing.chunk), self.backing.offset, array, initial, self.length);
	}
};
const toReadonlyArray_ = (self) => {
	switch (self.backing._tag) {
		case "IEmpty": return emptyArray;
		case "IArray": return self.backing.array;
		default: {
			const arr = new Array(self.length);
			copyToArray(self, arr, 0);
			self.backing = {
				_tag: "IArray",
				array: arr
			};
			self.left = _empty;
			self.right = _empty;
			self.depth = 0;
			return arr;
		}
	}
};
/**
* Converts a `Chunk` into a `ReadonlyArray`. If the provided `Chunk` is
* non-empty (`NonEmptyChunk`), the function will return a
* `NonEmptyReadonlyArray`, ensuring the non-empty property is preserved.
*
* **Example** (Converting chunks to readonly arrays)
*
* ```ts import.meta.vitest
* import { Chunk } from "effect"
*
* const chunk = Chunk.make(1, 2, 3)
* const readonlyArray = Chunk.toReadonlyArray(chunk)
* readonlyArray // => [1, 2, 3]
*
* // The result is read-only, modifications would cause TypeScript errors
* // readonlyArray[0] = 10 // TypeScript error
*
* // With empty chunk
* Chunk.toReadonlyArray(Chunk.empty<number>()) // => []
* ```
*
* @stability stable
* @category converting
* @since 2.0.0
*/
const toReadonlyArray = toReadonlyArray_;
/**
* Wraps an array into a chunk without copying.
*
* **When to use**
*
* Use when the input array can be shared with the resulting `Chunk` and avoiding
* a copy matters.
*
* **Gotchas**
*
* Mutating the source array after wrapping can mutate the resulting `Chunk`.
*
* **Example** (Creating chunks without copying arrays)
*
* ```ts import.meta.vitest
* import { Chunk } from "effect"
*
* const array = [1, 2, 3, 4, 5]
* const chunk = Chunk.fromArrayUnsafe(array)
* Chunk.toArray(chunk) // => [1, 2, 3, 4, 5]
*
* // Warning: Since this doesn't copy the array, mutations affect the chunk
* array[0] = 999
* Chunk.toArray(chunk) // => [999, 2, 3, 4, 5]
* ```
*
* @stability stable
* @category unsafe
* @since 4.0.0
*/
const fromArrayUnsafe = (self) => self.length === 0 ? empty() : self.length === 1 ? of(self[0]) : makeChunk({
	_tag: "IArray",
	array: self
});
/**
* Retrieves the size of the chunk.
*
* **Example** (Getting chunk size)
*
* ```ts import.meta.vitest
* import { Chunk } from "effect"
*
* Chunk.size(Chunk.make(1, 2, 3)) // => 3
* ```
*
* @stability stable
* @category getters
* @since 2.0.0
*/
const size = (self) => self.length;
export { empty, fromArrayUnsafe, isChunk, makeEquivalence, of, size, toReadonlyArray };
