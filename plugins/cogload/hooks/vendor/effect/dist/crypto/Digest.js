import "./internal/md5.js";
/**
* SHA-1, with a 20-byte output.
*
* **Gotchas**
*
* SHA-1 is broken for collision resistance. Use it only for interoperability
* with existing protocols.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const sha1 = {
	name: "SHA-1",
	outputLength: 20,
	implementation: void 0
};
/**
* SHA-256, with a 32-byte output.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const sha256 = {
	name: "SHA-256",
	outputLength: 32,
	implementation: void 0
};
/**
* SHA-384, with a 48-byte output.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const sha384 = {
	name: "SHA-384",
	outputLength: 48,
	implementation: void 0
};
/**
* SHA-512, with a 64-byte output.
*
* @stability unstable
* @category algorithms
* @since 4.0.0
*/
const sha512 = {
	name: "SHA-512",
	outputLength: 64,
	implementation: void 0
};
/**
* Converts a hash name to an algorithm-name suffix: `"SHA-256"` to `"Sha256"`.
*
* @internal
*/
const nameSuffix = (hash) => hash.name.charAt(0) + hash.name.slice(1).toLowerCase().replace("-", "");
export { nameSuffix, sha1, sha256, sha384, sha512 };
