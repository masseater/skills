import { make } from "./Equivalence.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Bytes.js
/**
* Joins and compares byte sequences stored in `Uint8Array` values.
*
* Byte-to-text conversions live in `TextEncoder` / `TextDecoder`, and hex or
* base64 conversions live in the `Encoding` modules.
*
* @stability unstable
* @since 4.0.6
*/
/**
* Compares byte sequences for equality, byte by byte.
*
* **Gotchas**
*
* This returns as soon as a byte differs, so it is not constant-time. Do not
* use it to compare secrets.
*
* **Example** (Comparing byte sequences)
*
* ```ts import.meta.vitest
* import { Bytes } from "effect"
*
* Bytes.Equivalence(new Uint8Array([1, 2]), new Uint8Array([1, 2])) // => true
* Bytes.Equivalence(new Uint8Array([1, 2]), new Uint8Array([1])) // => false
* ```
*
* @stability unstable
* @category instances
* @since 4.0.6
*/
const Equivalence = /*#__PURE__*/ make((self, that) => {
	if (self.length !== that.length) return false;
	for (let i = 0; i < self.length; i++) if (self[i] !== that[i]) return false;
	return true;
});
export { Equivalence };
