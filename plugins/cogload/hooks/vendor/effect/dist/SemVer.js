import { TaggedError } from "./Data.js";
import { symbol } from "./Equal.js";
import { Array as Array_, make as make$1, strictEqual } from "./Equivalence.js";
import { string, symbol as symbol$1 } from "./Hash.js";
import { NodeInspectSymbol } from "./Inspectable.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty } from "./Predicate.js";
import { mapError, try as try_ } from "./Result.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/SemVer.js
/**
* Immutable [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)
* values with strict parsing, canonical formatting, spec precedence ordering,
* and version bumps.
*
* A `SemVer` has numeric major, minor, and patch components, optional
* pre-release identifiers, and optional build metadata. Structural equality
* and hashing include build metadata, while `Order` follows spec precedence
* and ignores it. Version ranges live in `SemVerRange`.
*
* @stability unstable
* @since 4.0.6
*/
const TypeId = "~effect/SemVer";
const SemVerErrorTypeId = "~effect/SemVer/SemVerError";
/**
* Error raised for invalid version strings, ranges, or components.
*
* @see {@link isSemVerError} for narrowing unknown values
* @stability unstable
* @category errors
* @since 4.0.6
*/
var SemVerError = class extends (/*#__PURE__*/ TaggedError("SemVerError")) {
	[SemVerErrorTypeId] = SemVerErrorTypeId;
};
/**
* Checks whether a value is a `SemVerError`.
*
* @stability unstable
* @category guards
* @since 4.0.6
*/
const isSemVerError = (u) => hasProperty(u, SemVerErrorTypeId);
/** @internal */
const invalid = (message) => {
	throw new SemVerError({ message });
};
const attempt = (evaluate) => try_({
	try: evaluate,
	catch: (error) => {
		if (!isSemVerError(error)) throw error;
		return error;
	}
});
/** @internal */
const tryParse = (label, input, parse) => mapError(attempt(() => parse(input)), (error) => new SemVerError({
	message: `Invalid ${label} ${JSON.stringify(input)}: ${error.message}`,
	input
}));
const numericPattern = /^(?:0|[1-9]\d*)$/;
const digitsPattern = /^\d+$/;
const identifierPattern = /^[0-9A-Za-z-]+$/;
const checkComponent = (value, label) => {
	if (!Number.isSafeInteger(value) || value < 0) return invalid(`${label} must be a non-negative safe integer, received ${value}`);
	return value;
};
/** @internal */
const parseComponent = (value, label) => {
	if (!numericPattern.test(value)) return invalid(`${label} must be a non-negative integer without leading zeros, received ${JSON.stringify(value)}`);
	return checkComponent(Number(value), label);
};
/** @internal */
const prereleaseIdentifier = (identifier) => {
	if (typeof identifier === "number") return checkComponent(identifier, "numeric pre-release identifier");
	if (!identifierPattern.test(identifier)) return invalid(`pre-release identifier must be non-empty [0-9A-Za-z-], received ${JSON.stringify(identifier)}`);
	return digitsPattern.test(identifier) ? parseComponent(identifier, "numeric pre-release identifier") : identifier;
};
const buildIdentifier = (identifier) => {
	if (!identifierPattern.test(identifier)) return invalid(`build identifier must be non-empty [0-9A-Za-z-], received ${JSON.stringify(identifier)}`);
	return identifier;
};
const SemVerProto = {
	[TypeId]: TypeId,
	[symbol](that) {
		return isSemVer(that) && Equivalence(this, that);
	},
	[symbol$1]() {
		return string(format(this));
	},
	toString() {
		return `SemVer(${format(this)})`;
	},
	toJSON() {
		return {
			_id: "SemVer",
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
const unchecked = (major, minor, patch, prerelease, build) => {
	const self = Object.create(SemVerProto);
	self.major = major;
	self.minor = minor;
	self.patch = patch;
	self.prerelease = prerelease;
	self.build = build;
	return self;
};
/**
* Checks whether a value is a `SemVer`.
*
* @stability unstable
* @category guards
* @since 4.0.6
*/
const isSemVer = (u) => hasProperty(u, TypeId);
/**
* Creates a version from its components and throws `SemVerError` for invalid
* components.
*
* **Details**
*
* Components must be non-negative safe integers. Identifiers must be non-empty
* and contain only ASCII alphanumerics and hyphens. Digit-only pre-release
* strings are normalized to numbers and must not have leading zeros.
*
* A `SemVer` spreads into exactly these components, so `make({ ...version,
* patch: version.patch + 1 })` derives a validated version from an existing
* one.
*
* **Example** (Creating a pre-release version)
*
* ```ts import.meta.vitest
* import { SemVer } from "effect"
*
* SemVer.format(SemVer.make({ major: 1, minor: 0, patch: 0, prerelease: ["beta", "2"] })) // => "1.0.0-beta.2"
* ```
*
* @see {@link parse} for decoding version strings
* @stability unstable
* @category constructors
* @since 4.0.6
*/
const make = (components) => unchecked(checkComponent(components.major, "major"), checkComponent(components.minor, "minor"), checkComponent(components.patch, "patch"), components.prerelease?.map(prereleaseIdentifier) ?? [], components.build?.map(buildIdentifier) ?? []);
const parseOrThrow = (input) => {
	let rest = input;
	let build = [];
	const plus = rest.indexOf("+");
	if (plus !== -1) {
		build = rest.slice(plus + 1).split(".").map(buildIdentifier);
		rest = rest.slice(0, plus);
	}
	let prerelease = [];
	const dash = rest.indexOf("-");
	if (dash !== -1) {
		prerelease = rest.slice(dash + 1).split(".").map(prereleaseIdentifier);
		rest = rest.slice(0, dash);
	}
	const core = rest.split(".");
	if (core.length !== 3) return invalid("expected MAJOR.MINOR.PATCH");
	return unchecked(parseComponent(core[0], "major"), parseComponent(core[1], "minor"), parseComponent(core[2], "patch"), prerelease, build);
};
/**
* Parses a strict Semantic Versioning 2.0.0 string.
*
* **Details**
*
* The input must match the spec grammar exactly. Leading zeros in numeric
* components or pre-release identifiers, empty identifiers, and numbers above
* `Number.MAX_SAFE_INTEGER` are rejected.
*
* **Gotchas**
*
* A `v` prefix, surrounding whitespace, and partial versions such as `1.2` are
* rejected because they are not semantic versions.
*
* **Example** (Parsing version strings)
*
* ```ts import.meta.vitest
* import { Result, SemVer } from "effect"
*
* Result.isSuccess(SemVer.parse("1.2.3-alpha.1+001")) // => true
* Result.isFailure(SemVer.parse("v1.2.3")) // => true
* ```
*
* @see {@link parseUnsafe} for throwing on invalid input
* @see {@link format} for the inverse operation
* @stability unstable
* @category constructors
* @since 4.0.6
*/
const parse = (input) => tryParse("SemVer", input, parseOrThrow);
/**
* Formats a version as its canonical string, including pre-release identifiers
* and build metadata.
*
* @see {@link parse} for the inverse operation
* @stability unstable
* @category converting
* @since 4.0.6
*/
const format = (self) => {
	let out = `${self.major}.${self.minor}.${self.patch}`;
	if (self.prerelease.length > 0) out += `-${self.prerelease.join(".")}`;
	if (self.build.length > 0) out += `+${self.build.join(".")}`;
	return out;
};
const identifiersEqual = /*#__PURE__*/ Array_(/*#__PURE__*/ strictEqual());
/**
* Provides structural equivalence for versions, including build metadata.
*
* @see {@link Order} for precedence that ignores build metadata
* @stability unstable
* @category instances
* @since 4.0.6
*/
const Equivalence = /*#__PURE__*/ make$1((self, that) => self.major === that.major && self.minor === that.minor && self.patch === that.patch && identifiersEqual(self.prerelease, that.prerelease) && identifiersEqual(self.build, that.build));
export { Equivalence, SemVerError, format, invalid, isSemVer, isSemVerError, make, parse, parseComponent, prereleaseIdentifier, tryParse };
