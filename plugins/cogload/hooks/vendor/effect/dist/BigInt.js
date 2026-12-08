import { dual } from "./Function.js";
import { none, some } from "./Option.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/BigInt.js
/**
* Exposes the global bigint constructor for JavaScript bigint coercion.
*
* **When to use**
*
* Use to access native JavaScript bigint constructor coercion from the Effect
* module namespace.
*
* **Gotchas**
*
* This follows native `BigInt` coercion rules. It throws for invalid strings or
* non-integral numbers, and whitespace-only strings coerce to `0n`.
*
* @see {@link fromString} for parsing strings into an `Option`
* @see {@link fromNumber} for converting safe integers into an `Option`
*
* **Example** (Constructing bigints)
*
* ```ts import.meta.vitest
* import { BigInt } from "effect"
*
* BigInt.BigInt(123) // => 123n
* BigInt.BigInt("456") // => 456n
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const BigInt = globalThis.BigInt;
const bigint0 = /*#__PURE__*/ BigInt(0);
/**
* Determines the absolute value of a given `bigint`.
*
* **When to use**
*
* Use to remove the sign from a `bigint` while preserving its magnitude.
*
* **Example** (Calculating absolute values)
*
* ```ts import.meta.vitest
* import { BigInt } from "effect"
*
* BigInt.abs(-5n) // => 5n
* BigInt.abs(0n) // => 0n
* BigInt.abs(5n) // => 5n
* ```
*
* @stability stable
* @category math
* @since 2.0.0
*/
const abs = (n) => n < bigint0 ? -n : n;
/**
* Determines the greatest common divisor of two `bigint`s.
*
* **When to use**
*
* Use to compute the greatest common divisor of two integer values.
*
* **Example** (Calculating greatest common divisors)
*
* ```ts import.meta.vitest
* import { BigInt } from "effect"
*
* BigInt.gcd(2n, 3n) // => 1n
* BigInt.gcd(2n, 4n) // => 2n
* BigInt.gcd(16n, 24n) // => 8n
* ```
*
* @see {@link lcm} for computing the least common multiple
*
* @stability stable
* @category math
* @since 2.0.0
*/
const gcd = /*#__PURE__*/ dual(2, (self, that) => {
	while (that !== bigint0) {
		const t = that;
		that = self % that;
		self = t;
	}
	return abs(self);
});
/**
* Converts a `bigint` to a `number` safely.
*
* **When to use**
*
* Use to convert a `bigint` to a JavaScript number only when it is a safe
* integer.
*
* **Details**
*
* If the `bigint` is outside the safe integer range for JavaScript (`Number.MAX_SAFE_INTEGER`
* and `Number.MIN_SAFE_INTEGER`), it returns `Option.none()`.
*
* **Example** (Converting bigints to numbers)
*
* ```ts import.meta.vitest
* import { BigInt as BI, Option } from "effect"
*
* BI.toNumber(42n) // => Option.some(42)
* BI.toNumber(9007199254740992n) // => Option.none()
* BI.toNumber(-9007199254740992n) // => Option.none()
* ```
*
* @see {@link fromNumber} for converting a safe integer number to `bigint`
*
* @stability stable
* @category converting
* @since 2.0.0
*/
const toNumber = (b) => {
	if (b > BigInt(Number.MAX_SAFE_INTEGER) || b < BigInt(Number.MIN_SAFE_INTEGER)) return none();
	return some(Number(b));
};
export { BigInt, abs, gcd, toNumber };
