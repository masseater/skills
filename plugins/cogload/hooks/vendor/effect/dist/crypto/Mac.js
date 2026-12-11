import { __exportAll } from "../../../_virtual/effect/_rolldown/runtime.js";
import { Service } from "../Context.js";
import { gen, map, sync } from "../Effect.js";
import { effect } from "../Layer.js";
import { hasProperty } from "../Predicate.js";
import { sha1, sha256, sha384, sha512 } from "./Digest.js";
import { exportRaw, fromBytes, fromCryptoKey as fromCryptoKey$1, makeBytes, makeCache, material, redactedProto, toBytes as toBytes$1 } from "./internal/key.js";
import { run } from "./internal/webCrypto.js";
import { SecureRandom } from "./SecureRandom.js";
import { WebCrypto } from "./WebCrypto.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/Mac.js
/**
* Message authentication codes: HMAC with SHA-1, SHA-256, SHA-384, or
* SHA-512.
*
* The {@link Mac} service generates keys, signs data, and verifies tags. The
* top-level {@link key}, {@link fromCryptoKey}, and {@link toBytes} functions
* build and export keys without a service, and {@link timingSafeEqual}
* compares byte arrays in constant time.
*
* Keys are opaque. They hold either key bytes or a `CryptoKey`, display only
* their algorithm, and compare by reference.
*
* @stability unstable
* @since 4.0.0
*/
var Mac_exports = /* @__PURE__ */ __exportAll({
	Mac: () => Mac,
	fromCryptoKey: () => fromCryptoKey,
	hmacSha1: () => hmacSha1,
	hmacSha256: () => hmacSha256,
	hmacSha384: () => hmacSha384,
	hmacSha512: () => hmacSha512,
	isKey: () => isKey,
	key: () => key,
	layerWebCrypto: () => layerWebCrypto,
	layerWebCryptoWith: () => layerWebCryptoWith,
	timingSafeEqual: () => timingSafeEqual,
	toBytes: () => toBytes
});
const TypeId = "~effect/crypto/Mac/Key";
/**
* HMAC with SHA-1, with a 20-byte tag.
*
* **Gotchas**
*
* HMAC-SHA-1 is still secure as a MAC, but use it only for interoperability
* with existing protocols.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const hmacSha1 = {
	name: "hmacSha1",
	hash: sha1
};
/**
* HMAC with SHA-256, with a 32-byte tag.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const hmacSha256 = {
	name: "hmacSha256",
	hash: sha256
};
/**
* HMAC with SHA-384, with a 48-byte tag.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const hmacSha384 = {
	name: "hmacSha384",
	hash: sha384
};
/**
* HMAC with SHA-512, with a 64-byte tag.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const hmacSha512 = {
	name: "hmacSha512",
	hash: sha512
};
const KeyProto = /*#__PURE__*/ redactedProto(TypeId, "Mac.Key");
/**
* Checks whether a value is a {@link Key}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isKey = (u) => hasProperty(u, TypeId);
const blockSizes = {
	"MD5": 64,
	"SHA-1": 64,
	"SHA-256": 64,
	"SHA-384": 128,
	"SHA-512": 128
};
/**
* Service that generates HMAC keys, signs data, and verifies tags.
*
* **Example** (Signing and verifying a message)
*
* ```ts import.meta.vitest
* import { Effect, Layer } from "effect"
* import { Mac, SecureRandom } from "effect/crypto"
*
* const program = Effect.gen(function*() {
*   const mac = yield* Mac.Mac
*   const key = yield* mac.generateKey(Mac.hmacSha256)
*   const data = new TextEncoder().encode("message")
*   const tag = yield* mac.sign(key, data)
*   return yield* mac.verify(key, tag, data)
* })
*
* const layer = Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto))
* const valid = await Effect.runPromise(program.pipe(Effect.provide(layer)))
* valid // => true
* ```
*
* @stability unstable
* @category services
* @since 4.0.0
*/
var Mac = class extends (/*#__PURE__*/ Service()("effect/crypto/Mac")) {};
const importParams = (algorithm) => ({
	name: "HMAC",
	hash: algorithm.hash.name
});
/**
* Builds a `Mac` layer on the `WebCrypto` reference that can sign and verify
* byte-backed keys with a synchronous HMAC primitive.
*
* **When to use**
*
* Use to run HMAC on a runtime's native code, as `NodeCrypto.layerMac` does
* with `createHmac` from `node:crypto`.
*
* **Details**
*
* `hmac` receives the hash name, the key bytes, and the data, and returns the
* tag. It runs only for byte-backed keys. `CryptoKey`-backed keys run on
* `crypto.subtle`, and generated keys come from `SecureRandom`, as in
* {@link layerWebCrypto}. `verify` computes the tag with `hmac` and compares
* it with {@link timingSafeEqual}. Without `hmac`, the layer is
* {@link layerWebCrypto}.
*
* **Gotchas**
*
* `hmac` receives the key's own bytes, not a copy, so it must not modify or
* keep them.
*
* **Example** (Signing with a native HMAC)
*
* ```ts
* import { Layer } from "effect"
* import { Mac, SecureRandom } from "effect/crypto"
*
* declare const nativeHmac: (hash: string, key: Uint8Array, data: Uint8Array) => Uint8Array
*
* const layer = Mac.layerWebCryptoWith({ hmac: nativeHmac }).pipe(
*   Layer.provide(SecureRandom.layerWebCrypto)
* )
* ```
*
* @stability unstable
* @category layers
* @since 4.0.0
*/
const layerWebCryptoWith = (options) => effect(Mac, gen(function* () {
	const random = yield* SecureRandom;
	const crypto = yield* WebCrypto;
	const cryptoKeyFor = makeCache((subtle, bytes, algorithm) => subtle.importKey("raw", bytes, importParams(algorithm), false, ["sign", "verify"]));
	const hmac = options.hmac;
	const hmacTag = (key) => {
		if (hmac === void 0) return void 0;
		const stored = material(key);
		return stored._tag === "Bytes" ? (data) => hmac(key.algorithm.hash.name, stored.bytes, data) : void 0;
	};
	return Mac.of({
		generateKey: (algorithm) => map(random.randomBytes(blockSizes[algorithm.hash.name]), (bytes) => makeBytes(KeyProto, algorithm, bytes)),
		sign: (key, data) => {
			const tagOf = hmacTag(key);
			return tagOf !== void 0 ? sync(() => tagOf(data)) : run("Mac", "sign", key.algorithm.name, crypto, async (subtle) => new Uint8Array(await subtle.sign("HMAC", await cryptoKeyFor(subtle, key), data)));
		},
		verify: (key, tag, data) => {
			const tagOf = hmacTag(key);
			return tagOf !== void 0 ? sync(() => timingSafeEqual(tagOf(data), tag)) : run("Mac", "verify", key.algorithm.name, crypto, async (subtle) => subtle.verify("HMAC", await cryptoKeyFor(subtle, key), tag, data));
		}
	});
}));
/**
* Layer that provides `Mac` on the `WebCrypto` reference.
*
* **Details**
*
* Signing and verification run on `crypto.subtle`. The layer imports a
* byte-backed key on first use and caches the `CryptoKey`. Generated keys come
* from `SecureRandom`, so a seeded `SecureRandom` gives reproducible keys.
*
* @stability unstable
* @category layers
* @since 4.0.0
*/
const layerWebCrypto = /*#__PURE__*/ layerWebCryptoWith({});
/**
* Builds a key from raw key bytes.
*
* **Details**
*
* The bytes are copied into a new `Uint8Array`, so later changes to the input,
* including a Node.js `Buffer`, do not reach the key. Any non-empty length is
* accepted; RFC 2104 recommends at least the hash's output length. An empty key
* fails with an `InvalidKey` reason.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const key = (algorithm, bytes) => fromBytes("Mac", "key", KeyProto, algorithm, bytes, (bytes) => bytes.length === 0 ? "An HMAC key cannot be empty" : void 0);
/**
* Builds a key from an existing `CryptoKey`, such as a non-extractable one.
*
* **Details**
*
* The `CryptoKey` must be a secret HMAC key with the algorithm's hash and both
* the `sign` and `verify` usages, since a key reaches both operations.
* Otherwise the constructor fails with an `InvalidKey` reason. It must come
* from the `Crypto` object of the `WebCrypto` reference.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const fromCryptoKey = (algorithm, cryptoKey) => fromCryptoKey$1("Mac", "fromCryptoKey", KeyProto, algorithm, cryptoKey, {
	type: "secret",
	name: "HMAC",
	usages: ["sign", "verify"],
	usagePolicy: "all",
	check: (keyAlgorithm) => {
		const hash = keyAlgorithm.hash?.name;
		return hash === algorithm.hash.name ? void 0 : `Expected an HMAC key for ${algorithm.hash.name}, not ${hash}`;
	}
});
/**
* Exports a key's bytes.
*
* **Details**
*
* Returns a fresh `Uint8Array` that shares no memory with the key. A
* `CryptoKey`-backed key is exported on the `WebCrypto` reference, and fails
* with a `NotExtractable` reason when the `CryptoKey` is not extractable.
*
* @stability unstable
* @category converting
* @since 4.0.0
*/
const toBytes = (key) => toBytes$1("Mac", key, exportRaw);
/**
* Compares two byte arrays in constant time.
*
* **When to use**
*
* Use to compare secrets of a fixed, known length, such as tags computed
* outside {@link Mac}. To check an HMAC tag, use `Mac.verify`.
*
* **Gotchas**
*
* Arrays of different lengths return `false` immediately, revealing their
* lengths. Equal-length arrays are compared with an XOR-accumulate loop;
* JavaScript runtimes do not guarantee constant-time execution.
*
* **Example** (Comparing fixed-length secrets)
*
* ```ts import.meta.vitest
* import { Mac } from "effect/crypto"
*
* const expected = new Uint8Array([1, 2, 3])
* const received = new Uint8Array([1, 2, 3])
* Mac.timingSafeEqual(expected, received) // => true
* ```
*
* @stability unstable
* @category utils
* @since 4.0.0
*/
const timingSafeEqual = (a, b) => {
	if (a.length !== b.length) return false;
	let difference = 0;
	for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
	return difference === 0;
};
export { Mac, Mac_exports, fromCryptoKey, hmacSha1, hmacSha256, hmacSha384, hmacSha512, isKey, key, layerWebCrypto, layerWebCryptoWith, timingSafeEqual, toBytes };
