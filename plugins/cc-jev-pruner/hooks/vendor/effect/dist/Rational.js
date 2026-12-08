import { gcd } from "./BigInt.js";
import { symbol } from "./Equal.js";
import { make as make$1 } from "./Equivalence.js";
import { combine, hash, symbol as symbol$1 } from "./Hash.js";
import { NodeInspectSymbol } from "./Inspectable.js";
import { none, some } from "./Option.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty } from "./Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Rational.js
const TypeId = "~effect/Rational";
const bigint0 = /*#__PURE__*/ BigInt(0);
const bigint1 = /*#__PURE__*/ BigInt(1);
const FRACTION_REGEXP = /^([+-]?\d+)(?:\/([+-]?\d+))?$/;
const RationalProto = {
	[TypeId]: TypeId,
	[symbol$1]() {
		return combine(hash(this.numerator), hash(this.denominator));
	},
	[symbol](that) {
		return isRational(that) && Equivalence(this, that);
	},
	toString() {
		return `Rational(${format(this)})`;
	},
	toJSON() {
		return {
			_id: "Rational",
			numerator: String(this.numerator),
			denominator: String(this.denominator)
		};
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
const canonical = (numerator, denominator) => {
	const rational = Object.create(RationalProto);
	rational.numerator = numerator;
	rational.denominator = denominator;
	return rational;
};
const reduce = (numerator, denominator) => {
	if (denominator < bigint0) {
		numerator = -numerator;
		denominator = -denominator;
	}
	const divisor = gcd(numerator, denominator);
	return canonical(numerator / divisor, denominator / divisor);
};
/**
* Checks whether a given value is a `Rational`.
*
* **Example** (Checking Rational values)
*
* ```ts import.meta.vitest
* import { Rational } from "effect"
*
* Rational.isRational(Rational.fromBigInt(1n)) // => true
* Rational.isRational("1/3") // => false
* ```
*
* @stability unstable
* @category guards
* @since 4.1.3
*/
const isRational = (u) => hasProperty(u, TypeId);
/**
* Creates a `Rational` from a numerator and denominator, returning
* `Option.none()` when the denominator is zero.
*
* **Details**
*
* The result is reduced to lowest terms with a positive denominator, so
* `make(6n, -4n)` and `make(-3n, 2n)` produce the same value.
*
* **Example** (Creating rationals safely)
*
* ```ts import.meta.vitest
* import { Option, Rational } from "effect"
*
* Rational.make(6n, -4n) // => Option.some(Rational.makeUnsafe(-3n, 2n))
* Rational.make(1n, 0n) // => Option.none()
* ```
*
* @see {@link makeUnsafe} for throwing on a zero denominator
*
* @stability unstable
* @category constructors
* @since 4.1.3
*/
const make = (numerator, denominator) => denominator === bigint0 ? none() : some(reduce(numerator, denominator));
/**
* Creates a `Rational` from a numerator and denominator.
*
* **Gotchas**
*
* Throws a `RangeError` if the denominator is zero.
*
* **Example** (Creating rationals from bigint pairs)
*
* ```ts import.meta.vitest
* import { Rational } from "effect"
*
* Rational.format(Rational.makeUnsafe(2n, 6n)) // => "1/3"
* ```
*
* @see {@link make} for returning `Option.none` on a zero denominator
*
* @stability unstable
* @category constructors
* @since 4.1.3
*/
const makeUnsafe = (numerator, denominator) => {
	if (denominator === bigint0) throw new RangeError("Denominator must be non-zero");
	return reduce(numerator, denominator);
};
/**
* Parses an integer or fraction string into a `Rational` safely.
*
* **Details**
*
* Accepts `[+-]digits` or `[+-]digits/[+-]digits`. Reducible fractions and
* negative denominators are normalized. Whitespace, decimal points, exponents,
* the empty string and a zero denominator produce `Option.none()`.
*
* **Example** (Parsing fraction strings)
*
* ```ts import.meta.vitest
* import { Option, Rational } from "effect"
*
* Rational.fromString("-4/-6") // => Option.some(Rational.makeUnsafe(2n, 3n))
* Rational.fromString("3") // => Option.some(Rational.fromBigInt(3n))
* Rational.fromString("1.5") // => Option.none()
* ```
*
* @see {@link fromStringUnsafe} for parsing that throws on invalid input
* @see {@link format} for the inverse operation
*
* @stability unstable
* @category constructors
* @since 4.1.3
*/
const fromString = (s) => {
	const match = FRACTION_REGEXP.exec(s);
	if (match === null) return none();
	return make(BigInt(match[1]), match[2] === void 0 ? bigint1 : BigInt(match[2]));
};
/**
* An `Equivalence` instance for rationals. Canonical form makes this a field
* comparison.
*
* @stability unstable
* @category instances
* @since 4.1.3
*/
const Equivalence = /*#__PURE__*/ make$1((self, that) => self.numerator === that.numerator && self.denominator === that.denominator);
/**
* Formats a rational as `numerator/denominator`.
*
* **Details**
*
* The output is always a fraction in lowest terms, so integers render as
* `3/1` and zero as `0/1`. It is the inverse of {@link fromString}.
*
* **Example** (Formatting rationals)
*
* ```ts import.meta.vitest
* import { Rational } from "effect"
*
* Rational.format(Rational.makeUnsafe(12n, 10n)) // => "6/5"
* Rational.format(Rational.fromBigInt(0n)) // => "0/1"
* ```
*
* @stability unstable
* @category converting
* @since 4.1.3
*/
const format = (n) => `${n.numerator}/${n.denominator}`;
export { Equivalence, format, fromString, isRational, make, makeUnsafe };
