import { succeed, suspend } from "../../Effect.js";
import { byReferenceUnsafe } from "../../Equal.js";
import { format } from "../../Formatter.js";
import { NodeInspectSymbol } from "../../Inspectable.js";
import { hasProperty } from "../../Predicate.js";
import { invalidKey, notExtractable, runWithReference } from "./webCrypto.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/internal/key.js
/**
* The property holding a key's material. Only this package reads it: platform
* layers pass primitives to a family's `layerWebCryptoWith` instead, and
* third-party layers use the family's public `toBytes`.
*
* This is not a secrecy mechanism. Being non-enumerable keeps the material out
* of `JSON.stringify` and `inspect`, but anyone holding a key can reach it
* through `Object.getOwnPropertySymbols`.
*
* @internal
*/
const MaterialId = /*#__PURE__*/ Symbol("~effect/crypto/Key/material");
/**
* Copies bytes into a plain `Uint8Array` with its own buffer. A subclass's
* `slice` may not copy: a Node.js `Buffer`'s returns a view of the same memory.
*
* @internal
*/
const copyBytes = (bytes) => new Uint8Array(bytes);
/** @internal */
const material = (key) => key[MaterialId];
/**
* Builds a key prototype that displays only its algorithm.
*
* @internal
*/
const redactedProto = (typeId, label) => ({
	[typeId]: typeId,
	toJSON() {
		return {
			_id: label,
			algorithm: this.algorithm.name
		};
	},
	toString() {
		return format(this.toJSON());
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	}
});
/**
* Builds a key. Keys compare by reference: comparing key bytes is not constant
* time, and structural equality would let secret keys act as `HashMap` keys.
*/
const make = (proto, algorithm, material) => byReferenceUnsafe(Object.create(proto, {
	algorithm: {
		value: algorithm,
		enumerable: true
	},
	[MaterialId]: { value: material }
}));
/** @internal */
const makeBytes = (proto, algorithm, bytes) => make(proto, algorithm, {
	_tag: "Bytes",
	bytes
});
/**
* Checks the length of a symmetric key against its algorithm.
*
* @internal
*/
const checkKeyLength = (algorithm) => (bytes) => bytes.length === algorithm.keyLength ? void 0 : `Expected a ${algorithm.keyLength}-byte key for ${algorithm.name}, not ${bytes.length} bytes`;
/**
* Copies raw key bytes into a byte-backed key, rejecting other values and
* bytes that fail `check`.
*
* @internal
*/
const fromBytes = (module, method, proto, algorithm, bytes, check) => suspend(() => {
	if (!(bytes instanceof Uint8Array)) return invalidKey(module, method, "Expected the key as a Uint8Array");
	const problem = check(bytes);
	return problem === void 0 ? succeed(makeBytes(proto, algorithm, copyBytes(bytes))) : invalidKey(module, method, problem);
});
/**
* Checks that an AES `CryptoKey` has the algorithm's length.
*
* @internal
*/
const checkAesLength = (name, keyLength) => (algorithm) => {
	const length = algorithm.length;
	return length === keyLength * 8 ? void 0 : `Expected a ${keyLength * 8}-bit ${name} key, not ${length} bits`;
};
const checkCryptoKey = (cryptoKey, expected) => {
	if (!hasProperty(cryptoKey, "type") || !hasProperty(cryptoKey, "algorithm") || !hasProperty(cryptoKey, "usages") || !Array.isArray(cryptoKey.usages)) return "Expected a CryptoKey";
	if (cryptoKey.algorithm.name !== expected.name) return `Expected a ${expected.name} key, not ${cryptoKey.algorithm.name}`;
	if (cryptoKey.type !== expected.type) return `Expected a ${expected.type} key, not ${cryptoKey.type}`;
	const problem = expected.check?.(cryptoKey.algorithm);
	if (problem !== void 0) return problem;
	const usages = cryptoKey.usages;
	if (expected.usagePolicy === "all") {
		if (!expected.usages.every((usage) => usages.includes(usage))) return `Expected a key with the usages ${expected.usages.join(" and ")}, not ${usages.join(", ") || "none"}`;
	} else if (!expected.usages.some((usage) => usages.includes(usage))) return `Expected a key with one of the usages ${expected.usages.join(", ")}`;
};
/**
* The algorithm of a key imported from `cryptoKey`. An RSA algorithm's
* `modulusLength` is only read by key generation, so the key reports the real
* size of `cryptoKey` instead.
*
* @internal
*/
const importedAlgorithm = (algorithm, cryptoKey) => {
	const modulusLength = cryptoKey.algorithm.modulusLength;
	return hasProperty(algorithm, "modulusLength") && modulusLength !== void 0 && algorithm.modulusLength !== modulusLength ? {
		...algorithm,
		modulusLength
	} : algorithm;
};
/**
* Synchronously validates and wraps a `CryptoKey`. The structural key only
* becomes the native `CryptoKey` once it passes the check.
*
* @internal
*/
const fromCryptoKey = (module, method, proto, algorithm, cryptoKey, expected) => suspend(() => {
	const problem = checkCryptoKey(cryptoKey, expected);
	return problem === void 0 ? succeed(make(proto, importedAlgorithm(algorithm, cryptoKey), {
		_tag: "CryptoKey",
		cryptoKey
	})) : invalidKey(module, method, problem);
});
/** @internal */
const exportRaw = async (subtle, cryptoKey) => new Uint8Array(await subtle.exportKey("raw", cryptoKey));
/**
* Exports a key's stored representation as fresh bytes. `CryptoKey`-backed
* keys are exported on the `WebCrypto` reference with `exportKey`.
*
* @internal
*/
const toBytes = (module, key, exportKey) => suspend(() => {
	const stored = material(key);
	if (stored._tag === "Bytes") return succeed(copyBytes(stored.bytes));
	if (!stored.cryptoKey.extractable) return notExtractable(module, "toBytes");
	return runWithReference(module, "toBytes", key.algorithm.name, (subtle) => exportKey(subtle, stored.cryptoKey));
});
/**
* A per-layer cache of the `CryptoKey`s imported from byte-backed keys.
*
* @internal
*/
const makeCache = (importKey) => {
	const cache = /* @__PURE__ */ new WeakMap();
	return async (subtle, key) => {
		const stored = material(key);
		if (stored._tag === "CryptoKey") return stored.cryptoKey;
		let cryptoKey = cache.get(key);
		if (cryptoKey === void 0) {
			cryptoKey = await importKey(subtle, stored.bytes, key.algorithm);
			cache.set(key, cryptoKey);
		}
		return cryptoKey;
	};
};
export { MaterialId, checkAesLength, checkKeyLength, copyBytes, exportRaw, fromBytes, fromCryptoKey, importedAlgorithm, makeBytes, makeCache, material, redactedProto, toBytes };
