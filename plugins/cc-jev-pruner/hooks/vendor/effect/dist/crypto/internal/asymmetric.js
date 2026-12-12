import { Unsupported } from "../CryptoError.js";
import { toBytes as toBytes$1 } from "./key.js";
import { Failure } from "./webCrypto.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/internal/asymmetric.js
const seedPrefix = (oid) => Uint8Array.of(48, 46, 2, 1, 0, 48, 5, 6, 3, 43, 101, oid, 4, 34, 4, 32);
/** @internal */
const ed25519Prefix = /*#__PURE__*/ seedPrefix(112);
/** @internal */
const x25519Prefix = /*#__PURE__*/ seedPrefix(110);
const seedLength = 32;
/**
* Coordinate sizes in bytes, which are also the sizes of an ECDSA signature's
* `r` and `s` and of an ECDH shared secret.
*
* @internal
*/
const coordinateSizes = {
	"P-256": 32,
	"P-384": 48,
	"P-521": 66
};
/** @internal */
const checkLength = (length, what) => (bytes) => bytes.length === length ? void 0 : `Expected a ${length}-byte ${what}, not ${bytes.length} bytes`;
/**
* Checks raw Ed25519 or X25519 key length, with guidance for 64-byte seeds.
*
* @internal
*/
const checkSeedLength = (name, role) => (bytes) => {
	if (bytes.length === seedLength) return void 0;
	if (role === "private" && bytes.length === 64) return `Expected the 32-byte ${name} seed, not the 64-byte seed\u2016public key form: pass its first 32 bytes`;
	return `Expected a ${seedLength}-byte ${name} ${role} key, not ${bytes.length} bytes`;
};
/**
* Checks the encoding of a raw EC public key: an uncompressed SEC1 point,
* `0x04` followed by both coordinates. Whether the point is on the curve is
* checked when the key is first used.
*
* @internal
*/
const checkPoint = (curve) => (bytes) => {
	const length = 1 + 2 * coordinateSizes[curve];
	if (bytes.length !== length) return `Expected a ${length}-byte uncompressed ${curve} point, not ${bytes.length} bytes`;
	return bytes[0] === 4 ? void 0 : `Expected an uncompressed ${curve} point, starting with 0x04`;
};
/** @internal */
const checkNamedCurve = (curve) => (algorithm) => {
	const namedCurve = algorithm.namedCurve;
	return namedCurve === curve ? void 0 : `Expected a ${curve} key, not ${namedCurve}`;
};
/** @internal */
const checkHash = (hash) => (algorithm) => {
	const keyHash = algorithm.hash?.name;
	return keyHash === hash ? void 0 : `Expected a key for ${hash}, not ${keyHash}`;
};
/** @internal */
const concat = (prefix, bytes) => {
	if (prefix === void 0) return bytes.slice();
	const out = new Uint8Array(prefix.length + bytes.length);
	out.set(prefix);
	out.set(bytes, prefix.length);
	return out;
};
/** @internal */
const importPrivate = (subtle, bytes, spec, extractable) => subtle.importKey("pkcs8", spec.seedPrefix === void 0 ? bytes : concat(spec.seedPrefix, bytes), spec.importParams, extractable, spec.privateUsages);
/** @internal */
const importPublic = (subtle, bytes, spec) => subtle.importKey(spec.publicFormat, spec.publicPrefix === void 0 ? bytes : concat(spec.publicPrefix, bytes), spec.importParams, true, spec.publicUsages);
/**
* Strips the fixed prefix from an export of a `length`-byte key. An export in
* another form is one the layer cannot read, so it fails with `Unsupported`.
*/
const stripPrefix = (exported, prefix, length, description) => {
	const bytes = new Uint8Array(exported);
	if (prefix === void 0) return bytes;
	if (bytes.length !== prefix.length + length || !prefix.every((byte, i) => bytes[i] === byte)) throw new Failure(new Unsupported({ description }));
	return bytes.subarray(prefix.length);
};
/**
* Exports a private `CryptoKey` to its stored form: the seed for Ed25519,
* X25519 and ML-DSA, PKCS#8 otherwise.
*/
const exportPrivate = async (subtle, cryptoKey, spec) => stripPrefix(await subtle.exportKey("pkcs8", cryptoKey), spec.seedPrefix, seedLength, `${spec.name} private key was exported in an unexpected PKCS#8 form`);
const exportPublic = async (subtle, cryptoKey, spec) => stripPrefix(await subtle.exportKey(spec.publicFormat, cryptoKey), spec.publicPrefix, spec.publicLength, `${spec.name} public key was exported in an unexpected SPKI form`);
/** @internal */
const exportKey = (subtle, cryptoKey, spec, role) => role === "private" ? exportPrivate(subtle, cryptoKey, spec) : exportPublic(subtle, cryptoKey, spec);
/**
* Exports a key's stored representation as fresh bytes, reading the
* `WebCrypto` reference for `CryptoKey`-backed keys.
*
* @internal
*/
const toBytes = (family, key) => toBytes$1(family.module, key, (subtle, cryptoKey) => exportKey(subtle, cryptoKey, family.specOf(key.algorithm), family.isPrivateKey(key) ? "private" : "public"));
export { checkHash, checkLength, checkNamedCurve, checkPoint, checkSeedLength, concat, coordinateSizes, ed25519Prefix, exportKey, importPrivate, importPublic, toBytes, x25519Prefix };
