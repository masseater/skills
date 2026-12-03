import { decodeNative, encodeBuffer, stripCrlf } from "../internal/base64.js";
import { fail, map, succeed } from "../Result.js";
import { EncodingError } from "./EncodingError.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/encoding/Base64Url.js
/**
* URL-safe Base64 encoding and decoding helpers.
*
* @stability stable
* @since 4.0.0
*/
/**
* Encodes the given value into an unpadded URL-safe Base64 string.
*
* **When to use**
*
* Use to encode text or bytes in contexts that require the URL-safe alphabet.
*
* **Details**
*
* String inputs are encoded as UTF-8 bytes before Base64Url encoding.
* Each unpaired UTF-16 surrogate is replaced with U+FFFD (�).
* `Uint8Array` inputs are encoded directly. The output removes `=` padding
* and replaces `+` with `-` and `/` with `_`.
*
* **Example** (Encoding URL-safe Base64)
*
* ```ts import.meta.vitest
* import { Base64Url } from "effect/encoding"
*
* Base64Url.encode("hello?") // => "aGVsbG8_"
*
* const bytes = new Uint8Array([72, 101, 108, 108, 111, 63])
* Base64Url.encode(bytes) // => "SGVsbG8_"
* ```
*
* @see {@link encodePadded} for output that keeps `=` padding
* @see {@link decode} for decoding URL-safe Base64 to bytes
* @see {@link decodeString} for decoding URL-safe Base64 to UTF-8 text
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const encode = (input) => encodeBytes(toBytes(input), false);
/**
* Encodes the given value into a padded URL-safe Base64 string.
*
* **When to use**
*
* Use when a consumer requires `=` padding on URL-safe Base64, such as Go's
* `base64.URLEncoding`.
*
* **Details**
*
* Same as {@link encode}, but keeps the `=` padding. {@link decode} accepts
* both forms.
*
* **Example** (Encoding padded URL-safe Base64)
*
* ```ts import.meta.vitest
* import { Base64Url } from "effect/encoding"
*
* Base64Url.encodePadded("fo") // => "Zm8="
* ```
*
* @see {@link encode} for unpadded output
*
* @stability stable
* @category encoding
* @since 4.0.6
*/
const encodePadded = (input) => encodeBytes(toBytes(input), true);
/**
* Decodes a padded or unpadded URL-safe Base64 string into bytes safely.
*
* **When to use**
*
* Use to decode Base64Url text into bytes without throwing on invalid input.
*
* **Details**
*
* Returns `Result.succeed` with a `Uint8Array` when decoding succeeds, or
* `Result.fail` with an `EncodingError` when the input is not valid
* Base64Url. Both padded and unpadded forms are accepted when otherwise valid.
*
* **Example** (Decoding URL-safe Base64 bytes)
*
* ```ts import.meta.vitest
* import { Result } from "effect"
* import { Base64Url } from "effect/encoding"
*
* Base64Url.decode("SGVsbG8_") // => Result.succeed(new Uint8Array([72, 101, 108, 108, 111, 63]))
* ```
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decode = (str) => {
	const stripped = stripCrlf(str);
	const length = stripped.length;
	const padded = stripped.endsWith("=");
	if (padded ? length % 4 !== 0 : length % 4 === 1) return fail(new EncodingError({
		module: "Base64Url",
		kind: "Decode",
		input: stripped,
		message: padded ? `Padded length should be a multiple of 4, but is ${length}` : `Unpadded length should not be 1 more than a multiple of 4, but is ${length}`
	}));
	const end = !padded ? length : stripped.charCodeAt(length - 2) === 61 ? length - 2 : length - 1;
	const decodedLength = Math.floor(end * 3 / 4);
	const native = decodeNative(stripped, decodedLength, nativeDecodeOptions);
	if (native) return succeed(native);
	if (!/^[-_A-Z0-9]*?={0,2}$/i.test(stripped)) return fail(new EncodingError({
		module: "Base64Url",
		kind: "Decode",
		input: stripped,
		message: "Invalid input"
	}));
	const fullEnd = end & -4;
	const result = new Uint8Array(decodedLength);
	let j = 0;
	for (let i = 0; i < fullEnd; i += 4) {
		const a = codes[stripped.charCodeAt(i)];
		const b = codes[stripped.charCodeAt(i + 1)];
		const c = codes[stripped.charCodeAt(i + 2)];
		const d = codes[stripped.charCodeAt(i + 3)];
		result[j++] = a << 2 | b >> 4;
		result[j++] = b << 4 | c >> 2;
		result[j++] = c << 6 | d;
	}
	if (end > fullEnd) {
		const a = codes[stripped.charCodeAt(fullEnd)];
		const b = codes[stripped.charCodeAt(fullEnd + 1)];
		result[j++] = a << 2 | b >> 4;
		if (end - fullEnd === 3) result[j] = b << 4 | codes[stripped.charCodeAt(fullEnd + 2)] >> 2;
	}
	return succeed(result);
};
const encoder = /*#__PURE__*/ new TextEncoder();
const toBytes = (input) => typeof input === "string" ? encoder.encode(input) : input;
const unpaddedOptions = {
	alphabet: "base64url",
	omitPadding: true
};
const paddedOptions = {
	alphabet: "base64url",
	omitPadding: false
};
const encodeBytes = (bytes, pad) => {
	const length = bytes.length;
	const toBase64 = Uint8Array.prototype.toBase64;
	if (length >= 32) {
		if (typeof toBase64 === "function") return toBase64.call(bytes, pad ? paddedOptions : unpaddedOptions);
		const encoded = encodeBuffer(bytes, "base64url");
		if (encoded !== void 0) return pad ? encoded + padding[encoded.length & 3] : encoded;
	}
	return length < 128 ? encodeShort(bytes, pad) : encodeLong(bytes, pad);
};
const encodeShort = (bytes, pad) => {
	const length = bytes.length;
	let result = "";
	let i = 2;
	for (; i < length; i += 3) {
		result += alphabet[bytes[i - 2] >> 2];
		result += alphabet[(bytes[i - 2] & 3) << 4 | bytes[i - 1] >> 4];
		result += alphabet[(bytes[i - 1] & 15) << 2 | bytes[i] >> 6];
		result += alphabet[bytes[i] & 63];
	}
	if (i === length + 1) {
		result += alphabet[bytes[i - 2] >> 2];
		result += alphabet[(bytes[i - 2] & 3) << 4];
		if (pad) result += "==";
	}
	if (i === length) {
		result += alphabet[bytes[i - 2] >> 2];
		result += alphabet[(bytes[i - 2] & 3) << 4 | bytes[i - 1] >> 4];
		result += alphabet[(bytes[i - 1] & 15) << 2];
		if (pad) result += "=";
	}
	return result;
};
const encodeLong = (bytes, pad) => {
	const length = bytes.length;
	const rest = length % 3;
	const result = new Uint8Array((length - rest) / 3 * 4 + (rest === 0 ? 0 : pad ? 4 : rest + 1));
	let i;
	let j = 0;
	for (i = 2; i < length; i += 3, j += 4) {
		result[j] = alphabetCodes[bytes[i - 2] >> 2];
		result[j + 1] = alphabetCodes[(bytes[i - 2] & 3) << 4 | bytes[i - 1] >> 4];
		result[j + 2] = alphabetCodes[(bytes[i - 1] & 15) << 2 | bytes[i] >> 6];
		result[j + 3] = alphabetCodes[bytes[i] & 63];
	}
	if (i === length + 1) {
		result[j] = alphabetCodes[bytes[i - 2] >> 2];
		result[j + 1] = alphabetCodes[(bytes[i - 2] & 3) << 4];
		if (pad) {
			result[j + 2] = paddingCode;
			result[j + 3] = paddingCode;
		}
	}
	if (i === length) {
		result[j] = alphabetCodes[bytes[i - 2] >> 2];
		result[j + 1] = alphabetCodes[(bytes[i - 2] & 3) << 4 | bytes[i - 1] >> 4];
		result[j + 2] = alphabetCodes[(bytes[i - 1] & 15) << 2];
		if (pad) result[j + 3] = paddingCode;
	}
	return decoder.decode(result);
};
const nativeDecodeOptions = { alphabet: "base64url" };
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const alphabetCodes = /*#__PURE__*/ encoder.encode(alphabet);
const paddingCode = /*#__PURE__*/ "=".charCodeAt(0);
const padding = [
	"",
	"",
	"==",
	"="
];
const codes = /*#__PURE__*/ new Uint8Array(128);
for (let i = 0; i < 64; i++) codes[/*#__PURE__*/ alphabet.charCodeAt(i)] = i;
/**
* Decodes a padded or unpadded URL-safe Base64 string into UTF-8 text safely.
*
* **When to use**
*
* Use to decode Base64Url text into UTF-8 text without throwing on invalid
* input.
*
* **Details**
*
* Returns `Result.succeed` with the decoded text when decoding succeeds, or
* `Result.fail` with an `EncodingError` when the input is not valid
* Base64Url.
*
* **Example** (Decoding URL-safe Base64 strings)
*
* ```ts import.meta.vitest
* import { Result } from "effect"
* import { Base64Url } from "effect/encoding"
*
* Base64Url.decodeString("aGVsbG8_") // => Result.succeed("hello?")
* ```
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decodeString = (str) => map(decode(str), (_) => decoder.decode(_));
const decoder = /*#__PURE__*/ new TextDecoder("utf-8", { ignoreBOM: true });
export { decode, decodeString, encode, encodePadded };
