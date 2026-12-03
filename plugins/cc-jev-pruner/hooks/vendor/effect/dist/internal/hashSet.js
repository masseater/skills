import { symbol } from "../Equal.js";
import { format } from "../Formatter.js";
import { combine, hash, optimize, string, symbol as symbol$1 } from "../Hash.js";
import { NodeInspectSymbol, toJson } from "../Inspectable.js";
import { pipeArguments } from "../Pipeable.js";
import { hasProperty } from "../Predicate.js";
import { empty, has as has$1, keys, set, size as size$1 } from "./hashMap.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/hashSet.js
/**
* @since 2.0.0
*/
/** @internal */
const HashSetTypeId = "~effect/HashSet";
const hashSetSeed = /*#__PURE__*/ string(HashSetTypeId);
const HashSetProto = {
	[symbol$1]() {
		return optimize(combine(hashSetSeed, hash(keyMap(this))));
	},
	[symbol](that) {
		return isHashSet(that) && size(this) === size(that) && every(this, (value) => has(that, value));
	},
	[Symbol.iterator]() {
		return keys(keyMap(this));
	},
	toString() {
		return `HashSet(${format(Array.from(this))})`;
	},
	toJSON() {
		return {
			_id: "HashSet",
			values: toJson(Array.from(this))
		};
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
const makeImpl = (keyMap) => {
	const set = Object.create(HashSetProto);
	set[HashSetTypeId] = HashSetTypeId;
	set.keyMap = keyMap;
	return set;
};
/** @internal */
const isHashSet = (u) => hasProperty(u, HashSetTypeId);
/** @internal */
const keyMap = (self) => self.keyMap;
/** @internal */
const fromIterable = (values) => {
	let map = empty();
	for (const value of values) map = set(map, value, true);
	return makeImpl(map);
};
/** @internal */
const has = (self, value) => has$1(keyMap(self), value);
/** @internal */
const size = (self) => size$1(keyMap(self));
/** @internal */
const every = (self, predicate) => {
	for (const value of self) if (!predicate(value)) return false;
	return true;
};
export { HashSetTypeId, every, fromIterable, has, isHashSet, keyMap, size };
