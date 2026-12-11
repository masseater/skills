import { __exportAll } from "../../../_virtual/effect/_rolldown/runtime.js";
import { Service } from "../Context.js";
import { gen, map, suspend } from "../Effect.js";
import { effect } from "../Layer.js";
import { hasProperty } from "../Predicate.js";
import { DecryptionFailed, InvalidArgument } from "./CryptoError.js";
import { checkAesLength, checkKeyLength, exportRaw, fromBytes, fromCryptoKey as fromCryptoKey$1, makeBytes, makeCache, redactedProto, toBytes as toBytes$1 } from "./internal/key.js";
import { fail as fail$1, run, webCryptoError } from "./internal/webCrypto.js";
import { SecureRandom } from "./SecureRandom.js";
import { WebCrypto } from "./WebCrypto.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/Cipher.js
/**
* Unauthenticated encryption with no integrity: compose with `Mac`.
*
* AES-CTR and AES-CBC with PKCS#7 padding, for protocols that pair them with a
* MAC, such as SSH, SRTP, JWE, CMS, and Matrix. Anyone can change the
* ciphertext without being detected, so authenticate it with `Mac`
* (encrypt-then-MAC), or use `Aead` instead.
*
* The {@link Cipher} service generates keys, encrypts, and decrypts. The
* top-level {@link key}, {@link fromCryptoKey}, and {@link toBytes} functions
* build and export keys without a service. Both modes run on `crypto.subtle`.
*
* Keys are opaque. They hold either key bytes or a `CryptoKey`, display only
* their algorithm, and compare by reference.
*
* **Gotchas**
*
* - Never reuse an IV with the same key. For AES-CTR a repeated counter block
*   reveals the XOR of two plaintexts. For AES-CBC the IV must also be
*   unpredictable.
* - AES-CTR decryption never fails, whatever the ciphertext. AES-CBC
*   decryption fails with one `DecryptionFailed` reason for both bad padding
*   and a bad length, so callers cannot tell them apart. Verify a MAC before
*   decrypting, or the error itself becomes a padding oracle.
*
* @stability unstable
* @since 4.0.0
*/
var Cipher_exports = /* @__PURE__ */ __exportAll({
	Cipher: () => Cipher,
	aes128Cbc: () => aes128Cbc,
	aes128Ctr: () => aes128Ctr,
	aes256Cbc: () => aes256Cbc,
	aes256Ctr: () => aes256Ctr,
	fromCryptoKey: () => fromCryptoKey,
	isKey: () => isKey,
	key: () => key,
	layerWebCrypto: () => layerWebCrypto,
	toBytes: () => toBytes
});
const TypeId = "~effect/crypto/Cipher/Key";
/**
* AES-128-CTR, with a 16-byte key.
*
* **Details**
*
* The 16-byte `iv` is the initial counter block, and the whole 128-bit block
* is the counter, as in OpenSSL, Node.js, Go's `cipher.NewCTR`, and noble.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const aes128Ctr = {
	name: "aes128Ctr",
	mode: "AES-CTR",
	keyLength: 16
};
/**
* AES-256-CTR, with a 32-byte key.
*
* **Details**
*
* The 16-byte `iv` is the initial counter block, and the whole 128-bit block
* is the counter, as in OpenSSL, Node.js, Go's `cipher.NewCTR`, and noble.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const aes256Ctr = {
	name: "aes256Ctr",
	mode: "AES-CTR",
	keyLength: 32
};
/**
* AES-128-CBC with PKCS#7 padding, with a 16-byte key.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const aes128Cbc = {
	name: "aes128Cbc",
	mode: "AES-CBC",
	keyLength: 16
};
/**
* AES-256-CBC with PKCS#7 padding, with a 32-byte key.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const aes256Cbc = {
	name: "aes256Cbc",
	mode: "AES-CBC",
	keyLength: 32
};
const KeyProto = /*#__PURE__*/ redactedProto(TypeId, "Cipher.Key");
/**
* Checks whether a value is a {@link Key}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isKey = (u) => hasProperty(u, TypeId);
/**
* Service that generates keys, encrypts, and decrypts without
* authentication.
*
* **Example** (Encrypting with AES-CBC)
*
* ```ts import.meta.vitest
* import { Effect, Layer } from "effect"
* import { Cipher, SecureRandom } from "effect/crypto"
*
* const program = Effect.gen(function*() {
*   const cipher = yield* Cipher.Cipher
*   const random = yield* SecureRandom.SecureRandom
*   const key = yield* cipher.generateKey(Cipher.aes256Cbc)
*   const iv = yield* random.randomBytes(16)
*   const ciphertext = yield* cipher.encrypt(key, new TextEncoder().encode("secret"), { iv })
*   const plaintext = yield* cipher.decrypt(key, ciphertext, { iv })
*   return [ciphertext.length, new TextDecoder().decode(plaintext)]
* })
*
* const layer = Cipher.layerWebCrypto.pipe(Layer.provideMerge(SecureRandom.layerWebCrypto))
* await Effect.runPromise(program.pipe(Effect.provide(layer))) // => [16, "secret"]
* ```
*
* @stability unstable
* @category services
* @since 4.0.0
*/
var Cipher = class extends (/*#__PURE__*/ Service()("effect/crypto/Cipher")) {};
const fail = (method, reason) => fail$1("Cipher", method, reason);
const blockLength = 16;
const params = (algorithm, iv) => algorithm.mode === "AES-CTR" ? {
	name: "AES-CTR",
	counter: iv,
	length: 128
} : {
	name: "AES-CBC",
	iv
};
/**
* Layer that provides `Cipher` on the `WebCrypto` reference.
*
* **Details**
*
* Encryption and decryption run on `crypto.subtle`. The layer imports a
* byte-backed key on first use and caches the `CryptoKey`. AES-CTR uses the
* whole 128-bit block as the counter (`length: 128`), which every runtime
* supports. Generated keys come from `SecureRandom`, so a seeded
* `SecureRandom` gives reproducible keys.
*
* @stability unstable
* @category layers
* @since 4.0.0
*/
const layerWebCrypto = /*#__PURE__*/ effect(Cipher, /*#__PURE__*/ gen(function* () {
	const random = yield* SecureRandom;
	const crypto = yield* WebCrypto;
	const cryptoKeyFor = makeCache((subtle, bytes, algorithm) => subtle.importKey("raw", bytes, algorithm.mode, false, ["encrypt", "decrypt"]));
	const run$1 = (method) => (key, data, options) => suspend(() => {
		if (options.iv.length !== blockLength) return fail(method, new InvalidArgument({ description: "IVs must contain exactly 16 bytes" }));
		const cbc = key.algorithm.mode === "AES-CBC";
		if (method === "decrypt" && cbc && (data.length === 0 || data.length % blockLength !== 0)) return fail(method, new DecryptionFailed());
		return run("Cipher", method, key.algorithm.name, crypto, async (subtle) => new Uint8Array(await subtle[method](params(key.algorithm, options.iv), await cryptoKeyFor(subtle, key), data)), (cause) => webCryptoError("Cipher", method, key.algorithm.name, cause, method === "decrypt" && cbc ? () => new DecryptionFailed() : void 0));
	});
	return Cipher.of({
		generateKey: (algorithm) => map(random.randomBytes(algorithm.keyLength), (bytes) => makeBytes(KeyProto, algorithm, bytes)),
		encrypt: run$1("encrypt"),
		decrypt: run$1("decrypt")
	});
}));
/**
* Builds a key from raw key bytes.
*
* **Details**
*
* Copies the bytes, including Node.js `Buffer` inputs. A length other than
* the algorithm's key length fails with an `InvalidKey` reason. AES-192 is
* not supported.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const key = (algorithm, bytes) => fromBytes("Cipher", "key", KeyProto, algorithm, bytes, checkKeyLength(algorithm));
/**
* Builds a key from an existing `CryptoKey`, such as a non-extractable one.
*
* **Details**
*
* The `CryptoKey` must be a secret key for the algorithm's mode (`AES-CTR` or
* `AES-CBC`) and length, with both the `encrypt` and `decrypt` usages, since
* a key reaches both operations. Otherwise the constructor fails with an
* `InvalidKey` reason. It must come from the `Crypto` object of the
* `WebCrypto` reference.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const fromCryptoKey = (algorithm, cryptoKey) => fromCryptoKey$1("Cipher", "fromCryptoKey", KeyProto, algorithm, cryptoKey, {
	type: "secret",
	name: algorithm.mode,
	usages: ["encrypt", "decrypt"],
	usagePolicy: "all",
	check: checkAesLength(algorithm.mode, algorithm.keyLength)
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
const toBytes = (key) => toBytes$1("Cipher", key, exportRaw);
export { Cipher, Cipher_exports, aes128Cbc, aes128Ctr, aes256Cbc, aes256Ctr, fromCryptoKey, isKey, key, layerWebCrypto, toBytes };
