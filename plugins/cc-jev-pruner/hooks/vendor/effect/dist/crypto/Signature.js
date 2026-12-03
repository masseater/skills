import { hasProperty } from "../Predicate.js";
import { nameSuffix } from "./Digest.js";
import { checkHash, checkLength, checkNamedCurve, checkPoint, checkSeedLength, ed25519Prefix, toBytes as toBytes$1 } from "./internal/asymmetric.js";
import { fromBytes, redactedProto } from "./internal/key.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/crypto/Signature.js
const PrivateKeyTypeId = "~effect/crypto/Signature/PrivateKey";
const PublicKeyTypeId = "~effect/crypto/Signature/PublicKey";
/**
* Builds an RSA-PSS algorithm for a hash and a modulus length in bits.
*
* **Details**
*
* MGF1 uses the same hash. The salt length defaults to the hash's output
* length.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const rsaPss = (options) => ({
	_tag: "RsaPss",
	name: `rsaPss${nameSuffix(options.hash)}`,
	hash: options.hash,
	modulusLength: options.modulusLength,
	saltLength: options.saltLength ?? options.hash.outputLength
});
/**
* Builds an RSASSA-PKCS1-v1_5 algorithm for a hash and a modulus length in
* bits.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const rsaPkcs1v15 = (options) => ({
	_tag: "RsaPkcs1v15",
	name: `rsaPkcs1v15${nameSuffix(options.hash)}`,
	hash: options.hash,
	modulusLength: options.modulusLength
});
const PrivateKeyProto = /*#__PURE__*/ redactedProto(PrivateKeyTypeId, "Signature.PrivateKey");
const PublicKeyProto = /*#__PURE__*/ redactedProto(PublicKeyTypeId, "Signature.PublicKey");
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
const mlDsaSizes = {
	44: {
		publicKey: 1312,
		signature: 2420,
		oid: 17
	},
	65: {
		publicKey: 1952,
		signature: 3309,
		oid: 18
	},
	87: {
		publicKey: 2592,
		signature: 4627,
		oid: 19
	}
};
const mlDsaName = (algorithm) => `ML-DSA-${algorithm.parameterSet}`;
const mlDsaIdentifier = (oid) => [
	48,
	11,
	6,
	9,
	96,
	134,
	72,
	1,
	101,
	3,
	4,
	3,
	oid
];
const specOf = (algorithm) => {
	const base = {
		privateUsages: ["sign"],
		publicUsages: ["verify"]
	};
	switch (algorithm._tag) {
		case "Ed25519": return {
			...base,
			name: "Ed25519",
			importParams: { name: "Ed25519" },
			seedPrefix: ed25519Prefix,
			publicFormat: "raw"
		};
		case "Ecdsa": return {
			...base,
			name: "ECDSA",
			importParams: {
				name: "ECDSA",
				namedCurve: algorithm.namedCurve
			},
			seedPrefix: void 0,
			publicFormat: "raw",
			check: checkNamedCurve(algorithm.namedCurve)
		};
		case "RsaPss":
		case "RsaPkcs1v15": {
			const name = algorithm._tag === "RsaPss" ? "RSA-PSS" : "RSASSA-PKCS1-v1_5";
			return {
				...base,
				name,
				importParams: {
					name,
					hash: algorithm.hash.name
				},
				seedPrefix: void 0,
				publicFormat: "spki",
				check: checkHash(algorithm.hash.name)
			};
		}
		case "MlDsa": {
			const name = mlDsaName(algorithm);
			const { oid, publicKey } = mlDsaSizes[algorithm.parameterSet];
			const spkiLength = publicKey + 18;
			return {
				...base,
				name,
				importParams: { name },
				seedPrefix: Uint8Array.of(48, 52, 2, 1, 0, ...mlDsaIdentifier(oid), 4, 34, 128, 32),
				publicFormat: "spki",
				publicPrefix: Uint8Array.of(48, 130, spkiLength >> 8, spkiLength & 255, ...mlDsaIdentifier(oid), 3, 130, publicKey + 1 >> 8, publicKey + 1 & 255, 0),
				publicLength: publicKey
			};
		}
	}
};
/** @internal */
const family = {
	module: "Signature",
	specOf,
	privateKeyProto: PrivateKeyProto,
	publicKeyProto: PublicKeyProto,
	isPrivateKey
};
/**
* Builds an Ed25519 or ML-DSA private key from its 32-byte seed.
*
* **Details**
*
* The bytes are copied. Another length fails with an `InvalidKey` reason,
* including the 64-byte Ed25519 `seed‖public key` form libsodium and
* TweetNaCl use: pass its first 32 bytes. ECDSA and RSA private keys have no
* raw form, so passing them is a type error.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const privateKey = (algorithm, bytes) => fromBytes("Signature", "privateKey", PrivateKeyProto, algorithm, bytes, algorithm._tag === "MlDsa" ? checkLength(32, `${mlDsaName(algorithm)} seed`) : checkSeedLength("Ed25519", "private"));
/**
* Builds a public key from its raw form: 32 bytes for Ed25519, an
* uncompressed SEC1 point for ECDSA, or the FIPS 204 encoding for ML-DSA.
*
* **Details**
*
* The bytes are copied. A wrong length, or a compressed point, fails with an
* `InvalidKey` reason. Only uncompressed points are taken because Safari and
* Firefox before 146 reject compressed ones in raw import, though they accept
* them inside SPKI: decode a compressed point with `KeyFormat.spki`. Whether a
* point is on the curve is checked when the key is first used. RSA public keys have
* no raw form, so passing them is a type error.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const publicKey = (algorithm, bytes) => fromBytes("Signature", "publicKey", PublicKeyProto, algorithm, bytes, algorithm._tag === "Ecdsa" ? checkPoint(algorithm.namedCurve) : algorithm._tag === "MlDsa" ? checkLength(mlDsaSizes[algorithm.parameterSet].publicKey, `${mlDsaName(algorithm)} public key`) : checkSeedLength("Ed25519", "public"));
/**
* Exports a key's stored bytes.
*
* **Details**
*
* Returns a fresh `Uint8Array`: the seed or raw public key for Ed25519 and
* ML-DSA, PKCS#8 or the uncompressed point for ECDSA, and PKCS#8 or SPKI DER
* for RSA. A `CryptoKey`-backed key is exported on the `WebCrypto` reference,
* and fails with a `NotExtractable` reason when the `CryptoKey` is not
* extractable.
*
* @stability unstable
* @category converting
* @since 4.0.0
*/
const toBytes = (key) => toBytes$1(family, key);
export { family, isPrivateKey, isPublicKey, privateKey, publicKey, rsaPkcs1v15, rsaPss, toBytes };
