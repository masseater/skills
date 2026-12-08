import { hasProperty } from "../Predicate.js";
import { Aead_exports } from "./Aead.js";
import { Cipher_exports } from "./Cipher.js";
import { nameSuffix } from "./Digest.js";
import { checkHash, toBytes as toBytes$1 } from "./internal/asymmetric.js";
import { checkKeyLength, exportRaw, fromBytes, redactedProto, toBytes as toBytes$2 } from "./internal/key.js";
import { Mac_exports } from "./Mac.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/KeyWrap.js
const KeyTypeId = "~effect/crypto/KeyWrap/Key";
const PrivateKeyTypeId = "~effect/crypto/KeyWrap/PrivateKey";
const PublicKeyTypeId = "~effect/crypto/KeyWrap/PublicKey";
/**
* Builds an RSA-OAEP algorithm for a hash and a modulus length in bits.
*
* **Details**
*
* MGF1 uses the same hash. There is no OAEP label.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const rsaOaep = (options) => ({
	_tag: "RsaOaep",
	name: `rsaOaep${nameSuffix(options.hash)}`,
	hash: options.hash,
	modulusLength: options.modulusLength
});
const KeyProto = /*#__PURE__*/ redactedProto(KeyTypeId, "KeyWrap.Key");
const PrivateKeyProto = /*#__PURE__*/ redactedProto(PrivateKeyTypeId, "KeyWrap.PrivateKey");
const PublicKeyProto = /*#__PURE__*/ redactedProto(PublicKeyTypeId, "KeyWrap.PublicKey");
/**
* Checks whether a value is an AES-KW {@link Key}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isKey = (u) => hasProperty(u, KeyTypeId);
/**
* Checks whether a value is an RSA-OAEP {@link PrivateKey}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isPrivateKey = (u) => hasProperty(u, PrivateKeyTypeId);
/**
* Checks whether a value is an RSA-OAEP {@link PublicKey}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isPublicKey = (u) => hasProperty(u, PublicKeyTypeId);
const specOf = (algorithm) => ({
	name: "RSA-OAEP",
	importParams: {
		name: "RSA-OAEP",
		hash: algorithm.hash.name
	},
	privateUsages: ["decrypt"],
	publicUsages: ["encrypt"],
	seedPrefix: void 0,
	publicFormat: "spki",
	check: checkHash(algorithm.hash.name)
});
/** @internal */
const family = {
	module: "KeyWrap",
	specOf,
	privateKeyProto: PrivateKeyProto,
	publicKeyProto: PublicKeyProto,
	isPrivateKey
};
/** @internal */
const secretFamily = (algorithm) => "nonceLength" in algorithm ? Aead_exports : "mode" in algorithm ? Cipher_exports : "_tag" in algorithm ? {
	key,
	toBytes
} : Mac_exports;
/**
* Builds an AES-KW key from its bytes.
*
* **Details**
*
* The bytes are copied. A length other than the algorithm's key length fails
* with an `InvalidKey` reason. RSA-OAEP keys have no raw form, so passing
* them is a type error.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const key = (algorithm, bytes) => fromBytes("KeyWrap", "key", KeyProto, algorithm, bytes, checkKeyLength(algorithm));
/**
* Exports a key's stored bytes.
*
* **Details**
*
* Returns a fresh `Uint8Array`: the AES-KW key, or PKCS#8 or SPKI DER for
* RSA-OAEP. A `CryptoKey`-backed key is exported on the `WebCrypto`
* reference, and fails with a `NotExtractable` reason when the `CryptoKey` is
* not extractable.
*
* @stability unstable
* @category converting
* @since 4.0.0
*/
const toBytes = (key) => isKey(key) ? toBytes$2("KeyWrap", key, exportRaw) : toBytes$1(family, key);
export { family, isKey, isPrivateKey, isPublicKey, key, rsaOaep, secretFamily, toBytes };
