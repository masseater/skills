import { symbol } from "./Equal.js";
import { string, symbol as symbol$1 } from "./Hash.js";
import { NodeInspectSymbol } from "./Inspectable.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty } from "./Predicate.js";
import { getOrThrow } from "./Result.js";
import { invalid, parseComponent, prereleaseIdentifier, tryParse } from "./SemVer.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/SemVerRange.js
/**
* npm-style version ranges over `SemVer` values.
*
* A `SemVerRange` keeps the syntax it was parsed from, such as `^1.2`, `~1.2.3`,
* `1.x`, or `1.2.3 - 2.3.4`. Matching follows node-semver's pre-release rules,
* except that wildcard alternatives preserve the union described in {@link matches}.
*
* @stability unstable
* @since 4.0.6
*/
const TypeId = "~effect/SemVerRange";
const SemVerRangeProto = {
	[TypeId]: TypeId,
	[symbol](that) {
		return isSemVerRange(that) && format(this) === format(that);
	},
	[symbol$1]() {
		return string(format(this));
	},
	toString() {
		return `SemVerRange(${format(this)})`;
	},
	toJSON() {
		return {
			_id: "SemVerRange",
			value: format(this)
		};
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
/**
* Checks whether a value is a `SemVerRange`.
*
* @stability unstable
* @category guards
* @since 4.0.6
*/
const isSemVerRange = (u) => hasProperty(u, TypeId);
const wildcard = {
	components: [],
	prerelease: []
};
const operatorPattern = /^(<=|>=|<|>|=|~|\^)?(.*)$/;
const isWildcard = (part) => part === "x" || part === "X" || part === "*";
const componentLabels = [
	"major",
	"minor",
	"patch"
];
const parsePartial = (input) => {
	if (input.length === 0) return invalid("expected a version after the operator");
	if (input.includes("+")) return invalid(`build metadata is not allowed in ranges, received ${JSON.stringify(input)}`);
	const dash = input.indexOf("-");
	const parts = (dash === -1 ? input : input.slice(0, dash)).split(".");
	if (parts.length > 3) return invalid(`expected at most MAJOR.MINOR.PATCH, received ${JSON.stringify(input)}`);
	const components = [];
	for (let i = 0; i < parts.length; i++) {
		if (isWildcard(parts[i])) continue;
		if (components.length < i) return invalid(`a version component cannot follow a wildcard, received ${JSON.stringify(input)}`);
		components.push(parseComponent(parts[i], componentLabels[i]));
	}
	if (dash === -1) return {
		components,
		prerelease: []
	};
	if (components.length < 3) return invalid(`a pre-release requires MAJOR.MINOR.PATCH, received ${JSON.stringify(input)}`);
	return {
		components,
		prerelease: input.slice(dash + 1).split(".").map(prereleaseIdentifier)
	};
};
const parseComparatorSet = (input) => {
	const tokens = input.split(/\s+/).filter((token) => token.length > 0);
	if (tokens.length === 0) return invalid("expected a comparator");
	if (tokens.length === 3 && tokens[1] === "-") return [{
		_tag: "Hyphen",
		from: parsePartial(tokens[0]),
		to: parsePartial(tokens[2])
	}];
	const comparators = [];
	for (let i = 0; i < tokens.length; i++) {
		const [, operator, rest] = operatorPattern.exec(tokens[i]);
		const version = rest.length === 0 && operator !== void 0 && i + 1 < tokens.length ? tokens[++i] : rest;
		comparators.push({
			_tag: "Comparator",
			operator: operator ?? "=",
			version: parsePartial(version)
		});
	}
	return comparators;
};
const makeRange = (sets) => {
	const self = Object.create(SemVerRangeProto);
	self.sets = sets;
	return self;
};
const parseOrThrow = (input) => {
	if (input.trim().length === 0) return any;
	return makeRange(input.split("||").map(parseComparatorSet));
};
/**
* Parses an npm-style version range.
*
* **Details**
*
* Supports:
*
* - comparators `=`, `<`, `<=`, `>`, `>=`, whitespace-separated as AND;
* - alternatives separated by `||`;
* - X-ranges such as `1.x`, `1.2.*`, `1`, and `*`;
* - tilde (`~1.2.3`), caret (`^1.2.3`), and hyphen (`1.2.3 - 2.3.4`) ranges.
*
* An empty string is equivalent to `*`. Invalid input fails with
* `SemVer.SemVerError`.
*
* **Gotchas**
*
* Versions must follow the strict SemVer grammar apart from wildcards, so a
* `v` prefix, leading zeros, build metadata, and empty `||` alternatives are
* rejected.
*
* **Example** (Parsing and matching a caret range)
*
* ```ts import.meta.vitest
* import { Result, SemVerRange } from "effect"
*
* const range = SemVerRange.parseUnsafe("^1.2.0 || >=3.0.0-rc.1")
*
* SemVerRange.matches(range, "1.9.0") // => true
* SemVerRange.matches(range, "2.0.0") // => false
* SemVerRange.matches(range, "3.0.0-rc.2") // => true
* Result.isFailure(SemVerRange.parse("^v1.2.0")) // => true
* ```
*
* @see {@link parseUnsafe} for throwing on invalid input
* @see {@link format} for the inverse operation
* @stability unstable
* @category constructors
* @since 4.0.6
*/
const parse = (input) => tryParse("SemVer range", input, parseOrThrow);
/**
* Parses an npm-style version range and throws `SemVer.SemVerError` for
* invalid input.
*
* @see {@link parse} for non-throwing parsing
* @stability unstable
* @category constructors
* @since 4.0.6
*/
const parseUnsafe = (input) => getOrThrow(parse(input));
/**
* The range matching every release, written `*`.
*
* **Gotchas**
*
* Like every range, `*` only matches pre-releases with `includePrerelease`.
*
* @stability unstable
* @category constants
* @since 4.0.6
*/
const any = /*#__PURE__*/ makeRange([[{
	_tag: "Comparator",
	operator: "=",
	version: wildcard
}]]);
const formatPartial = (self) => {
	if (self.components.length === 0) return "*";
	const core = self.components.join(".");
	return self.prerelease.length === 0 ? core : `${core}-${self.prerelease.join(".")}`;
};
const formatComparator = (self) => self._tag === "Hyphen" ? `${formatPartial(self.from)} - ${formatPartial(self.to)}` : `${self.operator === "=" ? "" : self.operator}${formatPartial(self.version)}`;
/**
* Formats a range in canonical form.
*
* **Details**
*
* Operators and comparators are kept as parsed. Wildcard spellings are
* normalized by dropping trailing wildcard components (`1.x` and `1.*.*`
* format as `1`, and `x` as `*`), and an explicit `=` operator is omitted.
*
* @see {@link parse} for the inverse operation
* @stability unstable
* @category converting
* @since 4.0.6
*/
const format = (self) => self.sets.map((set) => set.map(formatComparator).join(" ")).join(" || ");
export { any, format, isSemVerRange, parse, parseUnsafe };
