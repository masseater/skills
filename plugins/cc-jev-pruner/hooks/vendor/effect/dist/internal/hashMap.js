import { equals, symbol } from "../Equal.js";
import { format } from "../Formatter.js";
import { dual, identity, pipe } from "../Function.js";
import { combine, hash, optimize, string, symbol as symbol$1 } from "../Hash.js";
import { NodeInspectSymbol, toJson } from "../Inspectable.js";
import { isNone, none, some } from "../Option.js";
import { pipeArguments } from "../Pipeable.js";
import { hasProperty } from "../Predicate.js";
import { backEdges } from "./equal.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/hashMap.js
/**
* @since 2.0.0
*/
/** @internal */
const HashMapTypeId = "~effect/HashMap";
/** @internal */
const SHIFT = 5;
/** @internal */
const BUCKET_SIZE = 32;
/** @internal */
/** @internal */
const MIN_ARRAY_NODE = BUCKET_SIZE / 4;
/** @internal */
const MAX_INDEX_NODE = BUCKET_SIZE / 2;
/** @internal */
const BITMAP_INDEX_MASK = 31;
/** @internal */
const popcount = (n) => {
	n = n - (n >>> 1 & 0x55555555);
	n = (n & 858993459) + (n >>> 2 & 858993459);
	return (n + (n >>> 4) & 0xf0f0f0f) * 16843009 >>> 24;
};
/** @internal */
const mask = (hash, shift) => hash >>> shift & BITMAP_INDEX_MASK;
const insertAt = (array, index, value) => {
	const out = new Array(array.length + 1);
	let i = 0;
	for (; i < index; i++) out[i] = array[i];
	out[index] = value;
	for (; i < array.length; i++) out[i + 1] = array[i];
	return out;
};
const removeAt = (array, index) => {
	const out = new Array(array.length - 1);
	let i = 0;
	for (; i < index; i++) out[i] = array[i];
	for (i++; i < array.length; i++) out[i - 1] = array[i];
	return out;
};
/** @internal */
const bitpos = (hash, shift) => 1 << mask(hash, shift);
/** @internal */
const index = (bitmap, bit) => popcount(bitmap & bit - 1);
/** @internal */
function mergeLeaves(edit, shift, hash1, node1, hash2, node2) {
	if (shift > 32) throw new Error("HashMap: max depth exceeded");
	const bit1 = bitpos(hash1, shift);
	const bit2 = bitpos(hash2, shift);
	if (bit1 === bit2) return new IndexedNode(edit, bit1, [mergeLeaves(edit, shift + SHIFT, hash1, node1, hash2, node2)]);
	return new IndexedNode(edit, bit1 | bit2, bit1 >>> 0 < bit2 >>> 0 ? [node1, node2] : [node2, node1]);
}
const hashMapSeed = /*#__PURE__*/ string("HashMap");
const entryHash = (key, value) => combine(hash(key), hash(value));
const childrenHash = (children) => {
	let h = 0;
	for (let i = 0; i < children.length; i++) {
		const child = children[i];
		if (child) h ^= child.subtreeHash();
	}
	return h;
};
/** @internal */
var Node = class {
	canEdit(edit) {
		return this.edit === edit;
	}
	subtreeHash() {
		let h = this._hash;
		if (h === void 0) {
			const seen = backEdges;
			h = this.computeHash();
			if (seen === backEdges) this._hash = h;
		}
		return h;
	}
};
/** @internal */
var EmptyNode = class extends Node {
	_tag = "EmptyNode";
	edit = 0;
	get size() {
		return 0;
	}
	get(_shift, _hash, _key) {
		return none();
	}
	has(_shift, _hash, _key) {
		return false;
	}
	set(edit, _shift, hash, key, value, added) {
		added.value = true;
		return new LeafNode(edit, hash, key, value);
	}
	remove(_edit, _shift, _hash, _key, _removed) {
		return this;
	}
	canEdit(_edit) {
		return false;
	}
	computeHash() {
		return 0;
	}
};
/** @internal */
var LeafNode = class LeafNode extends Node {
	_tag = "LeafNode";
	edit;
	hash;
	key;
	value;
	constructor(edit, hash, key, value) {
		super();
		this.edit = edit;
		this.hash = hash;
		this.key = key;
		this.value = value;
	}
	get size() {
		return 1;
	}
	get(_shift, hash, key) {
		if (this.hash === hash && equals(this.key, key)) return some(this.value);
		return none();
	}
	has(_shift, hash, key) {
		return this.hash === hash && equals(this.key, key);
	}
	set(edit, shift, hash, key, value, added) {
		if (this.canEdit(edit)) this._hash = void 0;
		if (this.hash === hash && equals(this.key, key)) {
			if (Object.is(this.value, value)) return this;
			if (this.canEdit(edit)) {
				this.value = value;
				return this;
			}
			return new LeafNode(edit, hash, key, value);
		}
		added.value = true;
		if (this.hash === hash) return new CollisionNode(edit, hash, [[this.key, this.value], [key, value]]);
		const newBit = bitpos(hash, shift);
		const existingBit = bitpos(this.hash, shift);
		if (newBit === existingBit) return new IndexedNode(edit, newBit, [this.set(edit, shift + SHIFT, hash, key, value, added)]);
		return new IndexedNode(edit, newBit | existingBit, newBit >>> 0 < existingBit >>> 0 ? [new LeafNode(edit, hash, key, value), this] : [this, new LeafNode(edit, hash, key, value)]);
	}
	remove(_edit, _shift, hash, key, removed) {
		if (this.hash === hash && equals(this.key, key)) {
			removed.value = true;
			return;
		}
		return this;
	}
	computeHash() {
		return entryHash(this.key, this.value);
	}
};
/** @internal */
var CollisionNode = class CollisionNode extends Node {
	_tag = "CollisionNode";
	edit;
	hash;
	entries;
	constructor(edit, hash, entries) {
		super();
		this.edit = edit;
		this.hash = hash;
		this.entries = entries;
	}
	get size() {
		return this.entries.length;
	}
	get(_shift, hash, key) {
		if (this.hash !== hash) return none();
		for (const [k, v] of this.entries) if (equals(k, key)) return some(v);
		return none();
	}
	has(_shift, hash, key) {
		if (this.hash !== hash) return false;
		for (const [k] of this.entries) if (equals(k, key)) return true;
		return false;
	}
	set(edit, shift, hash, key, value, added) {
		if (this.canEdit(edit)) this._hash = void 0;
		if (this.hash !== hash) {
			added.value = true;
			return mergeLeaves(edit, shift, this.hash, this, hash, new LeafNode(edit, hash, key, value));
		}
		for (let i = 0; i < this.entries.length; i++) if (equals(this.entries[i][0], key)) {
			if (Object.is(this.entries[i][1], value)) return this;
			if (this.canEdit(edit)) {
				this.entries[i] = [key, value];
				return this;
			}
			const newEntries = this.entries.slice();
			newEntries[i] = [key, value];
			return new CollisionNode(edit, this.hash, newEntries);
		}
		added.value = true;
		if (this.canEdit(edit)) {
			this.entries.push([key, value]);
			return this;
		}
		return new CollisionNode(edit, this.hash, [...this.entries, [key, value]]);
	}
	remove(edit, _shift, hash, key, removed) {
		if (this.canEdit(edit)) this._hash = void 0;
		if (this.hash !== hash) return this;
		const idx = this.entries.findIndex(([k]) => equals(k, key));
		if (idx === -1) return this;
		removed.value = true;
		if (this.entries.length === 1) return;
		if (this.entries.length === 2) {
			const remaining = this.entries[idx === 0 ? 1 : 0];
			return new LeafNode(edit, this.hash, remaining[0], remaining[1]);
		}
		if (this.canEdit(edit)) {
			this.entries.splice(idx, 1);
			return this;
		}
		return new CollisionNode(edit, this.hash, removeAt(this.entries, idx));
	}
	computeHash() {
		let h = 0;
		const entries = this.entries;
		for (let i = 0; i < entries.length; i++) h ^= entryHash(entries[i][0], entries[i][1]);
		return h;
	}
};
/** @internal */
var IndexedNode = class IndexedNode extends Node {
	_tag = "IndexedNode";
	edit;
	_size;
	bitmap;
	children;
	constructor(edit, bitmap, children) {
		super();
		this.edit = edit;
		this.bitmap = bitmap;
		this.children = children;
	}
	get size() {
		if (this._size === void 0) this._size = this.children.reduce((acc, child) => acc + child.size, 0);
		return this._size;
	}
	get(shift, hash, key) {
		const bit = bitpos(hash, shift);
		if ((this.bitmap & bit) === 0) return none();
		const idx = index(this.bitmap, bit);
		return this.children[idx].get(shift + SHIFT, hash, key);
	}
	has(shift, hash, key) {
		const bit = bitpos(hash, shift);
		if ((this.bitmap & bit) === 0) return false;
		const idx = index(this.bitmap, bit);
		return this.children[idx].has(shift + SHIFT, hash, key);
	}
	set(edit, shift, hash, key, value, added) {
		if (this.canEdit(edit)) this._hash = void 0;
		const bit = bitpos(hash, shift);
		const idx = index(this.bitmap, bit);
		if ((this.bitmap & bit) !== 0) {
			const child = this.children[idx];
			const newChild = child.set(edit, shift + SHIFT, hash, key, value, added);
			if (child === newChild) return this;
			if (this.canEdit(edit)) {
				this.children[idx] = newChild;
				return this;
			}
			const newChildren = this.children.slice();
			newChildren[idx] = newChild;
			return new IndexedNode(edit, this.bitmap, newChildren);
		} else {
			added.value = true;
			const newChild = new LeafNode(edit, hash, key, value);
			const newBitmap = this.bitmap | bit;
			if (this.canEdit(edit)) {
				this.children.splice(idx, 0, newChild);
				this.bitmap = newBitmap;
				this._size = void 0;
				if (this.children.length > MAX_INDEX_NODE) return this.expand(edit, newBitmap, this.children);
				return this;
			}
			const newChildren = insertAt(this.children, idx, newChild);
			if (newChildren.length > MAX_INDEX_NODE) return this.expand(edit, newBitmap, newChildren);
			return new IndexedNode(edit, newBitmap, newChildren);
		}
	}
	remove(edit, shift, hash, key, removed) {
		if (this.canEdit(edit)) this._hash = void 0;
		const bit = bitpos(hash, shift);
		if ((this.bitmap & bit) === 0) return this;
		const idx = index(this.bitmap, bit);
		const child = this.children[idx];
		const newChild = child.remove(edit, shift + SHIFT, hash, key, removed);
		if (!removed.value) return this;
		if (newChild === void 0) {
			const newBitmap = this.bitmap ^ bit;
			if (newBitmap === 0) return;
			if (this.children.length === 2) {
				const remaining = this.children[idx === 0 ? 1 : 0];
				if (remaining._tag === "LeafNode") return remaining;
			}
			if (this.canEdit(edit)) {
				this.children.splice(idx, 1);
				this.bitmap = newBitmap;
				this._size = void 0;
				return this;
			}
			return new IndexedNode(edit, newBitmap, removeAt(this.children, idx));
		}
		if (child === newChild) return this;
		if (this.canEdit(edit)) {
			this.children[idx] = newChild;
			return this;
		}
		const newChildren = this.children.slice();
		newChildren[idx] = newChild;
		return new IndexedNode(edit, this.bitmap, newChildren);
	}
	expand(edit, bitmap, children) {
		const nodes = new globalThis.Array(BUCKET_SIZE);
		let j = 0;
		for (let i = 0; i < BUCKET_SIZE; i++) if ((bitmap & 1 << i) !== 0) nodes[i] = children[j++];
		return new ArrayNode(edit, children.length, nodes);
	}
	computeHash() {
		return childrenHash(this.children);
	}
};
/** @internal */
var ArrayNode = class ArrayNode extends Node {
	_tag = "ArrayNode";
	edit;
	_size;
	count;
	children;
	constructor(edit, count, children) {
		super();
		this.edit = edit;
		this.count = count;
		this.children = children;
	}
	get size() {
		if (this._size === void 0) this._size = this.children.reduce((acc, child) => acc + (child?.size ?? 0), 0);
		return this._size;
	}
	get(shift, hash, key) {
		const idx = mask(hash, shift);
		const child = this.children[idx];
		return child ? child.get(shift + SHIFT, hash, key) : none();
	}
	has(shift, hash, key) {
		const idx = mask(hash, shift);
		const child = this.children[idx];
		return child ? child.has(shift + SHIFT, hash, key) : false;
	}
	set(edit, shift, hash, key, value, added) {
		if (this.canEdit(edit)) this._hash = void 0;
		const idx = mask(hash, shift);
		const child = this.children[idx];
		if (child) {
			const newChild = child.set(edit, shift + SHIFT, hash, key, value, added);
			if (child === newChild) return this;
			if (this.canEdit(edit)) {
				this.children[idx] = newChild;
				return this;
			}
			const newChildren = this.children.slice();
			newChildren[idx] = newChild;
			return new ArrayNode(edit, this.count, newChildren);
		} else {
			added.value = true;
			const newChild = new LeafNode(edit, hash, key, value);
			if (this.canEdit(edit)) {
				this.children[idx] = newChild;
				this.count++;
				this._size = void 0;
				return this;
			}
			const newChildren = this.children.slice();
			newChildren[idx] = newChild;
			return new ArrayNode(edit, this.count + 1, newChildren);
		}
	}
	remove(edit, shift, hash, key, removed) {
		if (this.canEdit(edit)) this._hash = void 0;
		const idx = mask(hash, shift);
		const child = this.children[idx];
		if (!child) return this;
		const newChild = child.remove(edit, shift + SHIFT, hash, key, removed);
		if (!removed.value) return this;
		const newCount = this.count - (newChild ? 0 : 1);
		if (newCount < MIN_ARRAY_NODE) return this.pack(edit, idx, newChild);
		if (child === newChild) return this;
		if (this.canEdit(edit)) {
			this.children[idx] = newChild;
			if (!newChild) this.count = newCount;
			this._size = void 0;
			return this;
		}
		const newChildren = this.children.slice();
		newChildren[idx] = newChild;
		return new ArrayNode(edit, newCount, newChildren);
	}
	pack(edit, excludeIdx, newChild) {
		const children = [];
		let bitmap = 0;
		let bit = 1;
		for (let i = 0; i < this.children.length; i++) {
			const child = i === excludeIdx ? newChild : this.children[i];
			if (child) {
				children.push(child);
				bitmap |= bit;
			}
			bit <<= 1;
		}
		return new IndexedNode(edit, bitmap, children);
	}
	computeHash() {
		return childrenHash(this.children);
	}
};
var HashMapIterator = class {
	stack;
	project;
	entries = [];
	index = 0;
	constructor(root, project) {
		this.stack = [root];
		this.project = project;
	}
	next() {
		while (true) {
			if (this.index < this.entries.length) {
				const entry = this.entries[this.index++];
				return {
					done: false,
					value: this.project(entry[0], entry[1])
				};
			}
			if (this.stack.length === 0) return {
				done: true,
				value: void 0
			};
			const node = this.stack.pop();
			switch (node._tag) {
				case "LeafNode": {
					const leaf = node;
					return {
						done: false,
						value: this.project(leaf.key, leaf.value)
					};
				}
				case "CollisionNode":
					this.entries = node.entries;
					this.index = 0;
					break;
				case "IndexedNode":
				case "ArrayNode": {
					const children = node.children;
					for (let i = children.length - 1; i >= 0; i--) {
						const child = children[i];
						if (child) this.stack.push(child);
					}
				}
			}
		}
	}
	[Symbol.iterator]() {
		return this;
	}
};
const toEntry = (key, value) => [key, value];
/** @internal */
var HashMapImpl = class {
	[HashMapTypeId] = HashMapTypeId;
	_editable;
	_edit;
	_root;
	_size;
	constructor(editable, edit, root, size) {
		this._editable = editable;
		this._edit = edit;
		this._root = root;
		this._size = size;
	}
	get size() {
		return this._size;
	}
	[Symbol.iterator]() {
		return new HashMapIterator(this._root, toEntry);
	}
	[symbol](that) {
		if (isHashMap(that)) {
			const thatImpl = that;
			if (this.size !== thatImpl.size) return false;
			for (const [key, value] of this) {
				const otherValue = pipe(that, get(key));
				if (isNone(otherValue) || !equals(value, otherValue.value)) return false;
			}
			return true;
		}
		return false;
	}
	[symbol$1]() {
		return optimize(hashMapSeed ^ this._root.subtreeHash());
	}
	[NodeInspectSymbol]() {
		return toJson(this);
	}
	toString() {
		return `HashMap(${format(Array.from(this))})`;
	}
	toJSON() {
		return {
			_id: "HashMap",
			values: Array.from(this).map(([k, v]) => [toJson(k), toJson(v)])
		};
	}
	pipe() {
		return pipeArguments(this, arguments);
	}
};
/** @internal */
const emptyNode = /*#__PURE__*/ new EmptyNode();
/** @internal */
const isHashMap = (u) => hasProperty(u, HashMapTypeId);
/** @internal */
const empty = () => new HashMapImpl(false, 0, emptyNode, 0);
/** @internal */
const fromIterable = (entries) => {
	let root = emptyNode;
	let size = 0;
	const added = { value: false };
	for (const [key, value] of entries) {
		const hash$1 = hash(key) | 0;
		added.value = false;
		root = root.set(NaN, 0, hash$1, key, value, added);
		if (added.value) size++;
	}
	return new HashMapImpl(false, 0, root, size);
};
/** @internal */
const get = /*#__PURE__*/ dual(2, (self, key) => {
	return self._root.get(0, hash(key) | 0, key);
});
/** @internal */
const has = /*#__PURE__*/ dual(2, (self, key) => {
	return self._root.has(0, hash(key) | 0, key);
});
const setHash = (self, key, hash, value) => {
	const impl = self;
	const added = { value: false };
	const edit = impl._editable ? impl._edit : NaN;
	const newRoot = impl._root.set(edit, 0, hash | 0, key, value, added);
	if (impl._editable) {
		impl._root = newRoot;
		if (added.value) impl._size++;
		return self;
	}
	if (impl._root === newRoot) return self;
	return new HashMapImpl(false, impl._edit, newRoot, impl._size + (added.value ? 1 : 0));
};
/** @internal */
const set = /*#__PURE__*/ dual(3, (self, key, value) => {
	return setHash(self, key, hash(key), value);
});
/** @internal */
const keys = (self) => new HashMapIterator(self._root, identity);
/** @internal */
const entries = (self) => self[Symbol.iterator]();
/** @internal */
const size = (self) => self.size;
export { HashMapTypeId, empty, entries, fromIterable, get, has, isHashMap, keys, set, size };
