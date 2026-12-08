import { hasProperty } from "../Predicate.js";
import { checkNamedCurve, checkPoint, checkSeedLength, toBytes as toBytes$1, x25519Prefix } from "./internal/asymmetric.js";
import { fromBytes, redactedProto } from "./internal/key.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/KeyAgreement.js
const PrivateKeyTypeId = "~effect/crypto/KeyAgreement/PrivateKey";
const PublicKeyTypeId = "~effect/crypto/KeyAgreement/PublicKey";
const PrivateKeyProto = /*#__PURE__*/ redactedProto(PrivateKeyTypeId, "KeyAgreement.PrivateKey");
const PublicKeyProto = /*#__PURE__*/ redactedProto(PublicKeyTypeId, "KeyAgreement.PublicKey");
/**
* Checks whether a value is a {@link PrivateKey}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isPrivateKey = (u) => hasProperty(u, PrivateKeyTypeId);
/**
* Checks whether a value is a {@link PublicKey}.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isPublicKey = (u) => hasProperty(u, PublicKeyTypeId);
const specOf = (algorithm) => algorithm._tag === "X25519" ? {
	name: "X25519",
	importParams: { name: "X25519" },
	privateUsages: ["deriveBits"],
	publicUsages: [],
	seedPrefix: x25519Prefix,
	publicFormat: "raw"
} : {
	name: "ECDH",
	importParams: {
		name: "ECDH",
		namedCurve: algorithm.namedCurve
	},
	privateUsages: ["deriveBits"],
	publicUsages: [],
	seedPrefix: void 0,
	publicFormat: "raw",
	check: checkNamedCurve(algorithm.namedCurve)
};
/** @internal */
const family = {
	module: "KeyAgreement",
	specOf,
	privateKeyProto: PrivateKeyProto,
	publicKeyProto: PublicKeyProto,
	isPrivateKey
};
/**
* Builds an X25519 private key from its 32 bytes.
*
* **Details**
*
* The bytes are copied. Another length fails with an `InvalidKey` reason,
* including the 64-byte `private key‖public key` form libsodium uses: pass
* its first 32 bytes. ECDH private keys have no raw form, so passing them is
* a type error.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const privateKey = (algorithm, bytes) => fromBytes("KeyAgreement", "privateKey", PrivateKeyProto, algorithm, bytes, checkSeedLength("X25519", "private"));
/**
* Builds a public key from its raw form: 32 bytes for X25519, or an
* uncompressed SEC1 point for ECDH.
*
* **Details**
*
* The bytes are copied. A wrong length, or a compressed point, fails with an
* `InvalidKey` reason. Only uncompressed points are taken because Safari and
* Firefox before 146 reject compressed ones in raw import, though they accept
* them inside SPKI: decode a compressed point with `KeyFormat.spki`. Whether a
* point is on the curve is checked when the key is first used.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const publicKey = (algorithm, bytes) => fromBytes("KeyAgreement", "publicKey", PublicKeyProto, algorithm, bytes, algorithm._tag === "Ecdh" ? checkPoint(algorithm.namedCurve) : checkSeedLength("X25519", "public"));
/**
* Exports a key's stored bytes.
*
* **Details**
*
* Returns a fresh `Uint8Array`: the raw key for X25519, and PKCS#8 or the
* uncompressed point for ECDH. A `CryptoKey`-backed key is exported on the
* `WebCrypto` reference, and fails with a `NotExtractable` reason when the
* `CryptoKey` is not extractable.
*
* @stability unstable
* @category converting
* @since 4.0.0
*/
const toBytes = (key) => toBytes$1(family, key);
export { family, isPrivateKey, isPublicKey, privateKey, publicKey, toBytes };
