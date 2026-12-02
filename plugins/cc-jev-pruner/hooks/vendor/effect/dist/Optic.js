import { isCanonicalArrayIndex } from "./Array.js";
import { identity } from "./Function.js";
import { assignProperty } from "./internal/record.js";
import { isNotUndefined } from "./Predicate.js";
import { fail, flatMap, getOrElse, isFailure, isSuccess, map, succeed } from "./Result.js";
import { makeFilterByGuard, runChecks } from "./SchemaAST.js";
import { InvalidValue, MissingKey, Pointer } from "./SchemaIssue.js";
import { omit, pick } from "./Struct.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/Optic.js
/**
* Reads and updates focused parts of values without mutating the original
* value.
*
* An optic describes where to look inside a value, such as a record field, a
* union variant, an optional value, or several values in a collection. Different
* optic types describe different kinds of focus: some always find a value,
* some may not, and some can find many. This module includes the optic types,
* constructors, focusing helpers, and operations for replacing, modifying, or
* collecting focused values.
*
* @stability stable
* @since 4.0.0
*/
/**
* Creates an {@link Iso} from a pair of conversion functions.
*
* **When to use**
*
* Use when you have two pure conversion functions that preserve all information
* between `S` and `A`.
*
* **Details**
*
* The returned optic can be composed with any other optic.
*
* **Example** (Wrapping and unwrapping a branded type)
*
* ```ts import.meta.vitest
* import { Optic } from "effect"
*
* type Meters = { readonly value: number }
* const meters = Optic.makeIso<Meters, number>(
*   (m) => m.value,
*   (n) => ({ value: n })
* )
*
* meters.get({ value: 100 }) // => 100
*
* meters.set(42) // => { value: 42 }
* ```
*
* @see {@link Iso} — the type this function returns
* @see {@link id} — identity iso (no conversion)
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeIso(get, set) {
	return make(primitiveNode("Iso", get, set));
}
/**
* Creates a {@link Lens} from a getter and a replacer.
*
* **When to use**
*
* Use when you can always extract `A` from `S` and produce a new `S` by
*   substituting a new `A`.
*
* **Details**
*
* - `replace(a, s)` should return a structurally new `S` with `a` in place
*   of the old focus.
*
* **Example** (Focusing on the first element of a pair)
*
* ```ts import.meta.vitest
* import { Optic } from "effect"
*
* const _first = Optic.makeLens<readonly [string, number], string>(
*   (pair) => pair[0],
*   (s, pair) => [s, pair[1]]
* )
*
* _first.get(["hello", 42]) // => "hello"
*
* _first.replace("world", ["hello", 42]) // => ["world", 42]
* ```
*
* @see {@link Lens} — the type this function returns
* @see {@link makeIso} — when no original `S` is needed for `set`
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeLens(get, replace) {
	return make(primitiveNode("Lens", get, replace));
}
function primitiveNode(kind, get, set) {
	return [{
		_tag: "PrimitiveNode",
		kind,
		get,
		set
	}];
}
const identityOperation = {
	kind: "Iso",
	get: identity,
	set: identity
};
var PathNode = class {
	_tag = "PathNode";
	kind = "Lens";
	path;
	get;
	set;
	constructor(path) {
		this.path = path;
		this.get = (s) => {
			let out = s;
			for (let i = 0; i < path.length; i++) out = out[path[i]];
			return out;
		};
		this.set = (a, s) => {
			const out = cloneShallow(s);
			let current = out;
			let i = 0;
			for (; i < path.length - 1; i++) {
				const key = path[i];
				assignProperty(current, key, cloneShallow(current[key]));
				current = current[key];
			}
			assignProperty(current, path[i], a);
			return out;
		};
	}
};
var CheckNode = class {
	_tag = "CheckNode";
	kind = "Prism";
	checks;
	get;
	set = identity;
	constructor(checks) {
		this.checks = checks;
		this.get = (s) => runChecks(checks, s);
	}
};
function compose(a, b) {
	if (a.length === 0) return b;
	if (b.length === 0) return a;
	const nodes = a.slice();
	for (let i = 0; i < b.length; i++) {
		const node = b[i];
		const last = nodes[nodes.length - 1];
		if (last._tag === "PathNode" && node._tag === "PathNode") nodes[nodes.length - 1] = new PathNode([...last.path, ...node.path]);
		else if (last._tag === "CheckNode" && node._tag === "CheckNode") nodes[nodes.length - 1] = new CheckNode([...last.checks, ...node.checks]);
		else nodes.push(node);
	}
	return nodes;
}
/**
* Creates an {@link Optional} from a fallible getter and a fallible setter.
*
* **When to use**
*
* Use when you need an optic for a focus that may be missing on read and may
* reject updates on write.
*
* **Details**
*
* - `getResult` should return `Result.fail(issue)` on mismatch.
* - `set` should return `Result.fail(issue)` when the update cannot be
*   applied.
* - Issues are not formatted automatically; callers choose how to render them.
*
* **Example** (Accessing record keys safely)
*
* ```ts import.meta.vitest
* import { Optic, Result, SchemaIssue } from "effect"
*
* const atKey = (key: string) => {
*   const issue = new SchemaIssue.Pointer([key], new SchemaIssue.MissingKey(undefined))
*   return Optic.makeOptional<Record<string, number>, number>(
*     (s) =>
*       Object.hasOwn(s, key)
*         ? Result.succeed(s[key])
*         : Result.fail(issue),
*     (a, s) =>
*       Object.hasOwn(s, key)
*         ? Result.succeed({ ...s, [key]: a })
*         : Result.fail(issue)
*   )
* }
*
* atKey("x").getResult({ x: 1 }) // => Result.succeed(1)
* ```
*
* @see {@link Optional} — the type this function returns
* @see {@link makeLens} — when reading always succeeds
* @see {@link makePrism} — when writing always succeeds
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeOptional(getResult, set) {
	return make(primitiveNode("Optional", getResult, set));
}
var OptionalImpl = class {
	/** @internal */
	node;
	getResult;
	replaceResult;
	constructor(node, getResult, replaceResult) {
		this.node = node;
		this.getResult = getResult;
		this.replaceResult = replaceResult;
	}
	replace(a, s) {
		return getOrElse(this.replaceResult(a, s), () => s);
	}
	modify(f) {
		return (s) => getOrElse(flatMap(this.getResult(s), (a) => this.replaceResult(f(a), s)), () => s);
	}
	compose(that) {
		return make(compose(this.node, that.node));
	}
	key(key) {
		return make(compose(this.node, [new PathNode([key])]));
	}
	optionalKey(key) {
		return make(compose(this.node, primitiveNode("Lens", (s) => s[key], (a, s) => {
			const copy = cloneShallow(s);
			if (a === void 0) {
				if (Array.isArray(copy) && (typeof key === "number" || typeof key === "string" && isCanonicalArrayIndex(key))) copy.splice(Number(key), 1);
				else delete copy[key];
			} else assignProperty(copy, key, a);
			return copy;
		})));
	}
	check(...checks) {
		return make(compose(this.node, [new CheckNode(checks)]));
	}
	refine(refinement, annotations) {
		return make(compose(this.node, [new CheckNode([makeFilterByGuard(refinement, annotations)])]));
	}
	tag(tag) {
		const err = fail(new InvalidValue({ expected: `${JSON.stringify(tag)} tag` }));
		return make(compose(this.node, primitiveNode("Prism", (s) => s._tag === tag ? succeed(s) : err, identity)));
	}
	at(key, ..._rest) {
		const err = fail(new Pointer([key], new MissingKey(void 0)));
		return make(compose(this.node, primitiveNode("Optional", (s) => Object.hasOwn(s, key) ? succeed(s[key]) : err, (a, s) => {
			if (Object.hasOwn(s, key)) {
				const copy = cloneShallow(s);
				assignProperty(copy, key, a);
				return succeed(copy);
			} else return err;
		})));
	}
	pick(keys) {
		return this.compose(makeLens(pick(keys), (p, a) => ({
			...omit(a, keys),
			...p
		})));
	}
	omit(keys) {
		return this.compose(makeLens(omit(keys), (o, a) => ({
			...pick(a, keys),
			...o
		})));
	}
	notUndefined() {
		return this.refine(isNotUndefined, { expected: "a value other than `undefined`" });
	}
	forEach(f) {
		const inner = f(id());
		return makeOptional((s) => map(this.getResult(s), (as) => {
			const bs = [];
			for (let i = 0; i < as.length; i++) {
				const r = inner.getResult(as[i]);
				if (isSuccess(r)) bs.push(r.success);
			}
			return bs;
		}), (bs, s) => flatMap(this.getResult(s), (as) => {
			const idxs = [];
			for (let i = 0; i < as.length; i++) if (isSuccess(inner.getResult(as[i]))) idxs.push(i);
			if (bs.length !== idxs.length) return fail(new InvalidValue({ message: `each: replacement length mismatch: ${bs.length} !== ${idxs.length}` }));
			const out = as.slice();
			for (let k = 0; k < idxs.length; k++) {
				const i = idxs[k];
				const r = inner.replaceResult(bs[k], as[i]);
				if (isFailure(r)) return fail(new Pointer([i], r.failure));
				out[i] = r.success;
			}
			return this.replaceResult(out, s);
		}));
	}
	modifyAll(f) {
		return (s) => getOrElse(flatMap(this.getResult(s), (as) => this.replaceResult(as.map(f), s)), () => s);
	}
};
var IsoImpl = class extends OptionalImpl {
	get;
	set;
	constructor(node, get, set) {
		super(node, (s) => succeed(get(s)), (a) => succeed(set(a)));
		this.get = get;
		this.set = set;
	}
	replace(a, _) {
		return this.set(a);
	}
	modify(f) {
		return (s) => this.set(f(this.get(s)));
	}
};
var LensImpl = class extends OptionalImpl {
	get;
	constructor(node, get, replace) {
		super(node, (s) => succeed(get(s)), (a, s) => succeed(replace(a, s)));
		this.get = get;
		this.replace = replace;
	}
	modify(f) {
		return (s) => this.replace(f(this.get(s)), s);
	}
};
var PrismImpl = class extends OptionalImpl {
	set;
	constructor(node, getResult, set) {
		super(node, getResult, (a, _) => succeed(set(a)));
		this.set = set;
	}
	replace(a, _) {
		return this.set(a);
	}
	modify(f) {
		return (s) => getOrElse(map(this.getResult(s), (a) => this.set(f(a))), () => s);
	}
};
function make(node) {
	let op = node[0] ?? identityOperation;
	if (node.length > 1) {
		const kind = node.reduce((kind, step) => composeKind(kind, step.kind), "Iso");
		op = {
			kind,
			get: compileGet(node, kind),
			set: compileSet(node, kind)
		};
	}
	switch (op.kind) {
		case "Iso": return new IsoImpl(node, op.get, op.set);
		case "Lens": return new LensImpl(node, op.get, op.set);
		case "Prism": return new PrismImpl(node, op.get, op.set);
		case "Optional": return new OptionalImpl(node, op.get, op.set);
	}
}
function cloneShallow(pojo) {
	if (Array.isArray(pojo)) return pojo.slice();
	if (typeof pojo === "object" && pojo !== null) {
		const proto = Object.getPrototypeOf(pojo);
		if (proto !== Object.prototype && proto !== null) throw new Error("Cannot clone object with non-Object constructor or null prototype");
		return { ...pojo };
	}
	return pojo;
}
function compileGet(nodes, kind) {
	return (s) => {
		for (let i = 0; i < nodes.length; i++) {
			const op = nodes[i];
			const result = op.get(s);
			if (hasFailingGet(op.kind)) {
				if (isFailure(result)) return result;
				s = result.success;
			} else s = result;
		}
		return hasFailingGet(kind) ? succeed(s) : s;
	};
}
function compileSet(nodes, kind) {
	if (hasSourceFreeSet(kind)) return (a) => {
		for (let i = nodes.length - 1; i >= 0; i--) a = nodes[i].set(a);
		return a;
	};
	return (a, s) => {
		const len = nodes.length;
		const sources = new Array(len);
		for (let i = 0; i < len; i++) {
			sources[i] = s;
			const op = nodes[i];
			if (hasFailingGet(op.kind)) {
				const result = op.get(s);
				if (isFailure(result)) return result;
				s = result.success;
			} else s = op.get(s);
		}
		for (let i = len - 1; i >= 0; i--) {
			const op = nodes[i];
			if (hasSourceFreeSet(op.kind)) a = op.set(a);
			else if (op.kind === "Lens") a = op.set(a, sources[i]);
			else {
				const result = op.set(a, sources[i]);
				if (isFailure(result)) return result;
				a = result.success;
			}
		}
		return kind === "Optional" ? succeed(a) : a;
	};
}
function hasFailingGet(kind) {
	return kind === "Prism" || kind === "Optional";
}
function hasSourceFreeSet(kind) {
	return kind === "Iso" || kind === "Prism";
}
function composeKind(a, b) {
	if (a === "Iso") return b;
	if (b === "Iso" || a === b) return a;
	return "Optional";
}
const identityIso = /*#__PURE__*/ make([]);
/**
* Iso that focuses on the whole value unchanged.
*
* **When to use**
*
* Use when you need to start an optic chain with a focus on the whole value.
*
* **Details**
*
* - `get(s)` returns `s`.
* - `set(a)` returns `a`.
* - Singleton — every call returns the same instance.
*
* **Example** (Starting an optic chain)
*
* ```ts import.meta.vitest
* import { Optic } from "effect"
*
* type S = { readonly x: number }
*
* const _x = Optic.id<S>().key("x")
*
* _x.get({ x: 42 }) // => 42
* ```
*
* @see {@link Iso} — the type this function returns
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function id() {
	return identityIso;
}
export { id, makeIso, makeLens, makeOptional };
