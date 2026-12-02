import { catch as catch_, map, succeed, suspend } from "../Effect.js";
import { decode, encode as encode$1 } from "../encoding/Base64.js";
import { decode as decode$1, encode as encode$2 } from "../encoding/Base64Url.js";
import { isObject } from "../Predicate.js";
import { isFailure, isSuccess } from "../Result.js";
import { Unsupported } from "./CryptoError.js";
import { concat, exportKey, importPrivate, importPublic } from "./internal/asymmetric.js";
import { children, encode as encode$3, equals, read, readOnly, slice } from "./internal/der.js";
import { copyBytes, importedAlgorithm, makeBytes, material } from "./internal/key.js";
import { fail, invalidKey as invalidKey$1, notExtractable, rehome, runWithReference } from "./internal/webCrypto.js";
import { family } from "./KeyAgreement.js";
import { family as family$1, secretFamily } from "./KeyWrap.js";
import { family as family$2 } from "./Signature.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/crypto/KeyFormat.js
/**
* Key formats: SPKI, PKCS#8, JWK, and PEM, with import-only PKCS#1 and SEC1.
*
* {@link decodePublic}, {@link decodePrivate}, and {@link decodeSecret} build
* typed keys from encoded data, and {@link encode} writes a key in a named
* format. They are plain functions, not a service: each returns an Effect that
* requires nothing and runs on the `WebCrypto` reference.
*
* The algorithm decides the family of the result. Decoding with
* `Signature.ecdsaP256` gives a `Signature` key, and with
* `KeyAgreement.ecdhP256` a `KeyAgreement` key. Raw bytes are not a format
* here: each family's own constructors read them.
*
* Format values carry their role, direction, and data type in the types:
*
* - {@link spki} (public) and {@link pkcs8} (private) read and write DER
*   bytes;
* - {@link jwk} reads and writes JWK objects for every role;
* - {@link pkcs1} (RSA) and {@link sec1} (EC) read private DER keys and
*   cannot be written;
* - {@link pem} turns any DER format into PEM text.
*
* Decoded keys always hold bytes, in the forms each family stores, so they
* work with every layer.
*
* **Gotchas**
*
* - EC private keys must include their public point. Safari and Firefox
*   before 132 cannot import one without it, so every runtime fails with an
*   `Unsupported` reason.
* - SPKI accepts compressed EC points. Safari and Firefox before 146 reject
*   them in raw import, so the families' raw constructors take only
*   uncompressed points.
* - Ed25519 and X25519 private JWKs need a correct `x`. Bun and Deno accept
*   `d` alone, and other runtimes reject it.
* - ML-DSA keys have no JWK form. A PKCS#8 key holding both the seed and the
*   expanded key, as OpenSSL writes by default, is reduced to the seed without
*   checking the expanded key. One without the seed fails with an
*   `Unsupported` reason.
* - JWK members other than `kty`, `crv`, `alg`, and the key material are
*   ignored on import, and written JWKs contain only `kty`, `crv`, and the key
*   material.
* - Callers parse and serialize JSON themselves.
*
* @stability unstable
* @since 4.0.0
*/
const invalidKey = (method, description) => invalidKey$1("KeyFormat", method, description);
const unsupported = (method, description) => fail("KeyFormat", method, new Unsupported({ description }));
const mlDsaJwk = "ML-DSA keys are not read or written as JWK";
const familyOf = (algorithm) => {
	switch ("_tag" in algorithm ? algorithm._tag : void 0) {
		case "Ed25519":
		case "Ecdsa":
		case "RsaPss":
		case "RsaPkcs1v15":
		case "MlDsa": return family$2;
		case "X25519":
		case "Ecdh": return family;
		case "RsaOaep": return family$1;
		default: return;
	}
};
const labels = {
	spki: "PUBLIC KEY",
	pkcs8: "PRIVATE KEY",
	pkcs1: "RSA PRIVATE KEY",
	sec1: "EC PRIVATE KEY",
	jwk: ""
};
const pemPattern = /^-----BEGIN ([A-Z0-9 ]+)-----\r?\n([A-Za-z0-9+/=\r\n]+)-----END ([A-Z0-9 ]+)-----$/;
const fromPem = (label, text) => {
	const match = pemPattern.exec(text.trim());
	if (match === null || match[1] !== label || match[3] !== label) return `Expected exactly one PEM block labelled ${label}`;
	const der = decode(match[2].replace(/\r?\n/g, ""));
	return isSuccess(der) ? der.success : `The ${label} PEM block is not valid base64`;
};
const toPem = (label, der) => {
	const base64 = encode$1(der);
	const lines = [];
	for (let i = 0; i < base64.length; i += 64) lines.push(base64.slice(i, i + 64));
	return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----\n`;
};
const rsaEncryption = /*#__PURE__*/ Uint8Array.of(48, 13, 6, 9, 42, 134, 72, 134, 247, 13, 1, 1, 1, 5, 0);
const ecPublicKey = /*#__PURE__*/ Uint8Array.of(6, 7, 42, 134, 72, 206, 61, 2, 1);
const curveOids = {
	"P-256": /*#__PURE__*/ Uint8Array.of(6, 8, 42, 134, 72, 206, 61, 3, 1, 7),
	"P-384": /*#__PURE__*/ Uint8Array.of(6, 5, 43, 129, 4, 0, 34),
	"P-521": /*#__PURE__*/ Uint8Array.of(6, 5, 43, 129, 4, 0, 35)
};
const ecAlgorithm = (curve) => encode$3(48, ecPublicKey, curveOids[curve]);
const version0 = /*#__PURE__*/ Uint8Array.of(2, 1, 0);
const missingPoint = {
	reason: "Unsupported",
	description: "EC private keys must include the public point, which Safari cannot import without"
};
const pkcs1ToPkcs8 = (pkcs1) => readOnly(pkcs1, 48) === void 0 ? {
	reason: "InvalidKey",
	description: "Malformed PKCS#1 RSAPrivateKey"
} : encode$3(48, version0, rsaEncryption, encode$3(4, pkcs1));
const sec1ToPkcs8 = (sec1, curve) => {
	const malformed = {
		reason: "InvalidKey",
		description: "Malformed SEC1 ECPrivateKey"
	};
	const outer = readOnly(sec1, 48);
	const fields = outer === void 0 ? void 0 : children(sec1, outer);
	if (fields === void 0 || fields.length < 2) return malformed;
	const [version, privateKey, ...rest] = fields;
	if (version.tag !== 2 || privateKey.tag !== 4) return malformed;
	const params = rest.find((field) => field.tag === 160);
	const point = rest.find((field) => field.tag === 161);
	if (params !== void 0) {
		const oid = read(sec1, params.start, params.end);
		if (oid === void 0 || oid.tag !== 6 || oid.end !== params.end) return malformed;
		if (!equals(slice(sec1, oid), curveOids[curve])) return {
			reason: "InvalidKey",
			description: `Expected a ${curve} key`
		};
	}
	if (point === void 0) return missingPoint;
	const ecPrivateKey = encode$3(48, slice(sec1, version), slice(sec1, privateKey), slice(sec1, point));
	return encode$3(48, version0, ecAlgorithm(curve), encode$3(4, ecPrivateKey));
};
const checkEcPkcs8 = (pkcs8, curve) => {
	const outer = readOnly(pkcs8, 48);
	const fields = outer === void 0 ? void 0 : children(pkcs8, outer);
	if (fields === void 0 || fields.length < 3) return void 0;
	if (!equals(slice(pkcs8, fields[1]), ecAlgorithm(curve))) return {
		reason: "InvalidKey",
		description: `Expected a ${curve} EC private key`
	};
	const octets = fields[2];
	if (octets.tag !== 4) return void 0;
	const inner = read(pkcs8, octets.start, octets.end);
	if (inner === void 0 || inner.tag !== 48) return void 0;
	const ecFields = children(pkcs8, inner);
	if (ecFields === void 0) return void 0;
	return ecFields.some((field) => field.tag === 161) ? void 0 : missingPoint;
};
const mlDsaExpandedLengths = {
	44: 2560,
	65: 4032,
	87: 4896
};
const mlDsaPkcs8 = (pkcs8, algorithm, spec) => {
	const outer = readOnly(pkcs8, 48);
	const fields = outer === void 0 ? void 0 : children(pkcs8, outer);
	if (fields === void 0 || fields.length < 3 || fields[2].tag !== 4) return pkcs8;
	if (!equals(slice(pkcs8, fields[1]), spec.seedPrefix.subarray(5, 18))) return {
		reason: "InvalidKey",
		description: `Expected an ${spec.name} private key`
	};
	const key = read(pkcs8, fields[2].start, fields[2].end);
	if (key === void 0 || key.end !== fields[2].end) return pkcs8;
	const expandedLength = mlDsaExpandedLengths[algorithm.parameterSet];
	const malformed = {
		reason: "InvalidKey",
		description: `Malformed ${spec.name} private key`
	};
	if (key.tag === 4) return key.end - key.start === expandedLength ? {
		reason: "Unsupported",
		description: `${spec.name} private keys must include the seed`
	} : malformed;
	if (key.tag !== 48) return pkcs8;
	const both = children(pkcs8, key);
	if (both?.length !== 2 || both.some((part) => part.tag !== 4) || both[0].end - both[0].start !== 32 || both[1].end - both[1].start !== expandedLength) return malformed;
	const seed = encode$3(4, Uint8Array.of(128, 32), pkcs8.subarray(both[0].start, both[0].end));
	return encode$3(48, pkcs8.subarray(outer.start, fields[2].offset), seed, pkcs8.subarray(fields[2].end, outer.end));
};
const ecdhAlgs = [
	"ECDH-ES",
	"ECDH-ES+A128KW",
	"ECDH-ES+A192KW",
	"ECDH-ES+A256KW"
];
const hashBits = (hash) => hash.name.slice(4);
const secretAlgs = {
	aes128Gcm: "A128GCM",
	aes256Gcm: "A256GCM",
	chacha20Poly1305: "C20P",
	xchacha20Poly1305: "XC20P",
	aes128Ctr: "A128CTR",
	aes256Ctr: "A256CTR",
	aes128Cbc: "A128CBC",
	aes256Cbc: "A256CBC",
	hmacSha1: "HS1",
	hmacSha256: "HS256",
	hmacSha384: "HS384",
	hmacSha512: "HS512",
	aes128Kw: "A128KW",
	aes256Kw: "A256KW"
};
const joseOf = (algorithm) => {
	if (!("_tag" in algorithm) || algorithm._tag === "AesKw") return {
		kty: "oct",
		crv: void 0,
		algs: [secretAlgs[algorithm.name]]
	};
	switch (algorithm._tag) {
		case "Ed25519": return {
			kty: "OKP",
			crv: "Ed25519",
			algs: ["EdDSA", "Ed25519"]
		};
		case "X25519": return {
			kty: "OKP",
			crv: "X25519",
			algs: ecdhAlgs
		};
		case "Ecdsa": return {
			kty: "EC",
			crv: algorithm.namedCurve,
			algs: [`ES${hashBits(algorithm.hash)}`]
		};
		case "Ecdh": return {
			kty: "EC",
			crv: algorithm.namedCurve,
			algs: ecdhAlgs
		};
		case "RsaPss": return {
			kty: "RSA",
			crv: void 0,
			algs: [`PS${hashBits(algorithm.hash)}`]
		};
		case "RsaPkcs1v15": return {
			kty: "RSA",
			crv: void 0,
			algs: [`RS${hashBits(algorithm.hash)}`]
		};
		case "RsaOaep": return {
			kty: "RSA",
			crv: void 0,
			algs: [algorithm.hash.name === "SHA-1" ? "RSA-OAEP" : `RSA-OAEP-${hashBits(algorithm.hash)}`]
		};
	}
};
const publicMembers = [
	"kty",
	"crv",
	"x",
	"y",
	"n",
	"e"
];
const privateMembers = [
	...publicMembers,
	"d",
	"p",
	"q",
	"dp",
	"dq",
	"qi"
];
const pick = (jwk, members) => {
	const out = {};
	for (const member of members) {
		const value = jwk[member];
		if (value !== void 0) out[member] = value;
	}
	return out;
};
const checkJwk = (data, algorithm, role) => {
	if (!isObject(data)) return "Expected a JWK object";
	const expected = joseOf(algorithm);
	if (data.kty !== void 0 && data.kty !== expected.kty) return `Expected a JWK with kty ${expected.kty}, not ${String(data.kty)}`;
	if (data.crv !== void 0 && data.crv !== expected.crv) return expected.crv === void 0 ? `Expected a JWK without crv, not ${String(data.crv)}` : `Expected a JWK with crv ${expected.crv}, not ${String(data.crv)}`;
	if (data.alg !== void 0 && !expected.algs.includes(data.alg)) return `Expected a JWK with alg ${expected.algs.join(" or ")}, not ${String(data.alg)}`;
	switch (role) {
		case "public":
			if (data.d !== void 0) return "A public JWK cannot contain d";
			return pick({
				...data,
				kty: expected.kty
			}, publicMembers);
		case "private":
			if (typeof data.d !== "string") return "A private JWK must contain d";
			return pick({
				...data,
				kty: expected.kty
			}, privateMembers);
		case "secret":
			if (typeof data.k !== "string") return "A secret JWK must contain k";
			return {
				kty: "oct",
				k: data.k
			};
	}
};
const decodeAsymmetric = (method, role, format, algorithm, data) => suspend(() => {
	const family = familyOf(algorithm);
	if (family === void 0) return invalidKey(method, "Expected an asymmetric algorithm");
	const spec = family.specOf(algorithm);
	let input;
	if (format._tag === "jwk") {
		if (algorithm._tag === "MlDsa") return unsupported(method, mlDsaJwk);
		const checked = checkJwk(data, algorithm, role);
		if (typeof checked === "string") return invalidKey(method, checked);
		input = {
			format: "jwk",
			data: checked
		};
	} else {
		let der;
		if (format.pem) {
			if (typeof data !== "string") return invalidKey(method, "Expected PEM text");
			const decoded = fromPem(labels[format._tag], data);
			if (typeof decoded === "string") return invalidKey(method, decoded);
			der = decoded;
		} else {
			if (!(data instanceof Uint8Array)) return invalidKey(method, "Expected DER bytes as a Uint8Array");
			der = copyBytes(data);
		}
		let converted = der;
		if (format._tag === "pkcs1") converted = algorithm._tag === "RsaPss" || algorithm._tag === "RsaPkcs1v15" || algorithm._tag === "RsaOaep" ? pkcs1ToPkcs8(der) : {
			reason: "InvalidKey",
			description: "PKCS#1 holds RSA private keys only"
		};
		else if (format._tag === "sec1") converted = algorithm._tag === "Ecdsa" || algorithm._tag === "Ecdh" ? sec1ToPkcs8(der, algorithm.namedCurve) : {
			reason: "InvalidKey",
			description: "SEC1 holds EC private keys only"
		};
		else if (format._tag === "pkcs8" && (algorithm._tag === "Ecdsa" || algorithm._tag === "Ecdh")) converted = checkEcPkcs8(der, algorithm.namedCurve) ?? der;
		else if (format._tag === "pkcs8" && algorithm._tag === "MlDsa") converted = mlDsaPkcs8(der, algorithm, spec);
		if (!(converted instanceof Uint8Array)) return converted.reason === "Unsupported" ? unsupported(method, converted.description) : invalidKey(method, converted.description);
		input = {
			format: format._tag === "spki" ? "spki" : "pkcs8",
			data: converted
		};
	}
	return runWithReference("KeyFormat", method, algorithm.name, async (subtle) => {
		const usages = role === "private" ? spec.privateUsages : spec.publicUsages;
		const cryptoKey = input.format === "jwk" ? await subtle.importKey("jwk", input.data, spec.importParams, true, [...usages]) : await subtle.importKey(input.format, input.data, spec.importParams, true, [...usages]);
		return makeBytes(role === "private" ? family.privateKeyProto : family.publicKeyProto, importedAlgorithm(algorithm, cryptoKey), await exportKey(subtle, cryptoKey, spec, role));
	});
});
/**
* Decodes a public key.
*
* **Details**
*
* The format must hold public keys: {@link spki}, {@link jwk}, or
* `pem(spki)`. The key is imported on the `WebCrypto` reference and stored as
* bytes. Malformed data, a key of another algorithm or curve, or a JWK with
* `d` fails with an `InvalidKey` reason.
*
* **Example** (Reading a PEM public key)
*
* ```ts
* import { Effect } from "effect"
* import { KeyFormat, Signature } from "effect/crypto"
*
* declare const text: string
*
* const publicKey = KeyFormat.decodePublic(KeyFormat.pem(KeyFormat.spki), Signature.ecdsaP256, text)
* ```
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const decodePublic = (format, algorithm, data) => decodeAsymmetric("decodePublic", "public", format, algorithm, data);
/**
* Decodes a private key.
*
* **Details**
*
* The format must hold private keys: {@link pkcs8}, {@link jwk},
* {@link pkcs1}, {@link sec1}, or their PEM forms. PKCS#1 and SEC1 are
* converted to PKCS#8 before the import. Malformed data, a key of another
* algorithm or curve, or a JWK without `d` fails with an `InvalidKey` reason.
* An EC private key without its public point fails with an `Unsupported`
* reason on every runtime, because Safari and Firefox before 132 cannot import
* it. An ML-DSA key holding the expanded key is reduced to its seed, and one
* without the seed fails with an `Unsupported` reason.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const decodePrivate = (format, algorithm, data) => decodeAsymmetric("decodePrivate", "private", format, algorithm, data);
/**
* Decodes a secret key from a JWK.
*
* **Details**
*
* The JWK must have `kty` `oct` when `kty` is present, and an `alg` matching
* the algorithm when `alg` is present. The key bytes go through the family's
* raw constructor, so a wrong length fails with an `InvalidKey` reason.
* Secret keys never touch `crypto.subtle` here.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const decodeSecret = (format, algorithm, data) => suspend(() => {
	if (format._tag !== "jwk") return invalidKey("decodeSecret", "Secret keys are only read from JWK");
	const checked = checkJwk(data, algorithm, "secret");
	if (typeof checked === "string") return invalidKey("decodeSecret", checked);
	const bytes = decode$1(checked.k);
	if (isFailure(bytes)) return invalidKey("decodeSecret", "The JWK k member is not valid base64url");
	return secretFamily(algorithm).key(algorithm, bytes.success).pipe(catch_(rehome("KeyFormat", "decodeSecret")));
});
const encodeAsymmetric = (format, key, family) => suspend(() => {
	const spec = family.specOf(key.algorithm);
	const role = family.isPrivateKey(key) ? "private" : "public";
	const stored = material(key);
	if (stored._tag === "CryptoKey" && !stored.cryptoKey.extractable) return notExtractable("KeyFormat", "encode");
	const target = format._tag === "jwk" ? "jwk" : format._tag === "spki" ? "spki" : "pkcs8";
	if (target === "jwk" && key.algorithm._tag === "MlDsa") return unsupported("encode", mlDsaJwk);
	if (stored._tag === "Bytes") {
		if (target === "pkcs8" && role === "private") return succeed(concat(spec.seedPrefix, stored.bytes));
		if (target === "spki" && role === "public" && spec.publicFormat === "spki") return succeed(concat(spec.publicPrefix, stored.bytes));
	}
	return runWithReference("KeyFormat", "encode", key.algorithm.name, async (subtle) => {
		const cryptoKey = stored._tag === "CryptoKey" ? stored.cryptoKey : role === "private" ? await importPrivate(subtle, stored.bytes, spec, true) : await importPublic(subtle, stored.bytes, spec);
		if (target === "jwk") return pick(await subtle.exportKey("jwk", cryptoKey), role === "private" ? privateMembers : publicMembers);
		return new Uint8Array(await subtle.exportKey(target, cryptoKey));
	});
});
/**
* Encodes a key in a format.
*
* **Details**
*
* The format must hold the key's role and be writable: {@link spki} for
* public keys, {@link pkcs8} for private keys, {@link jwk} for every role,
* and the PEM forms of SPKI and PKCS#8. PKCS#1 and SEC1 cannot be written.
*
* PEM output uses 64-column lines. JWK output contains only `kty`, `crv`, and
* the key material. A non-extractable `CryptoKey`-backed key fails with a
* `NotExtractable` reason.
*
* **Example** (Writing a public key as JWK)
*
* ```ts import.meta.vitest
* import { Effect, Layer } from "effect"
* import { KeyFormat, SecureRandom, Signature } from "effect/crypto"
*
* const program = Effect.gen(function*() {
*   const signature = yield* Signature.Signature
*   const { publicKey } = yield* signature.generateKeyPair(Signature.ed25519)
*   const jwk = yield* KeyFormat.encode(KeyFormat.jwk, publicKey)
*   return [jwk.kty, jwk.crv]
* })
*
* const layer = Signature.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto))
* await Effect.runPromise(program.pipe(Effect.provide(layer))) // => ["OKP", "Ed25519"]
* ```
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const encode = (format, key) => {
	const generic = format;
	const family = familyOf(key.algorithm);
	const encoded = family !== void 0 ? encodeAsymmetric(generic, key, family) : generic._tag !== "jwk" ? invalidKey("encode", "Secret keys are only written as JWK") : secretFamily(key.algorithm).toBytes(key).pipe(catch_(rehome("KeyFormat", "encode")), map((bytes) => ({
		kty: "oct",
		k: encode$2(bytes)
	})));
	return generic.pem ? map(encoded, (der) => toPem(labels[generic._tag], der)) : encoded;
};
export { decodePrivate, decodePublic, decodeSecret, encode };
