// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/base64.js
/**
* Decodes `str` with native `Uint8Array.fromBase64`, falling back to `Buffer`.
*
* Returns `undefined` when native decoding is unavailable or skipped for a
* short input, and `null` when native decoding rejected the input. In both
* cases the caller's JS path produces the module's own result or error.
*
* Native decoding also skips ASCII whitespace and accepts missing padding, so
* callers validate the length and padding first and pass the byte length a
* valid input decodes to. Skipped whitespace always yields fewer bytes, so a
* result of any other length counts as rejected.
*
* @internal
*/
const decodeNative = (str, decodedLength, options) => {
	if (str.length < 128) return void 0;
	const NativeUint8Array = Uint8Array;
	if (typeof NativeUint8Array.fromBase64 !== "function") {
		const Buffer = getBuffer();
		if (Buffer === void 0) return void 0;
		const encoding = options?.alphabet ?? "base64";
		const bytes = new Uint8Array(decodedLength);
		const buffer = Buffer.from(bytes.buffer);
		const canonical = options !== void 0 && str.endsWith("=") ? str.slice(0, str.indexOf("=")) : str;
		return buffer.write(str, encoding) === decodedLength && buffer.toString(encoding) === canonical ? bytes : null;
	}
	try {
		const bytes = NativeUint8Array.fromBase64(str, options);
		return bytes.length === decodedLength ? bytes : null;
	} catch {
		return null;
	}
};
const typedArrayPrototype = /*#__PURE__*/ Object.getPrototypeOf(Uint8Array.prototype);
const typedArrayBuffer = (/*#__PURE__*/ Object.getOwnPropertyDescriptor(typedArrayPrototype, "buffer")).get;
const typedArrayByteOffset = (/*#__PURE__*/ Object.getOwnPropertyDescriptor(typedArrayPrototype, "byteOffset")).get;
const typedArrayByteLength = (/*#__PURE__*/ Object.getOwnPropertyDescriptor(typedArrayPrototype, "byteLength")).get;
const getBuffer = () => {
	const global = globalThis;
	return typeof global.process?.versions?.node === "string" && typeof global.Buffer === "function" ? global.Buffer : void 0;
};
/**
* Encodes `bytes` with `Buffer` ("base64" padded, "base64url" unpadded), or returns `undefined` if unavailable.
*
* @internal
*/
const encodeBuffer = (bytes, encoding) => {
	const Buffer = getBuffer();
	if (Buffer === void 0) return void 0;
	const byteLength = typedArrayByteLength.call(bytes);
	if (byteLength < 32) return void 0;
	return Buffer.from(typedArrayBuffer.call(bytes), typedArrayByteOffset.call(bytes), byteLength).toString(encoding);
};
/** @internal */
const stripCrlf = (str) => str.indexOf("\n") === -1 && str.indexOf("\r") === -1 ? str : str.replace(/[\n\r]/g, "");
export { decodeNative, encodeBuffer, stripCrlf };
