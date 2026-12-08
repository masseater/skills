// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/crypto/internal/der.js
/**
* The few DER operations `KeyFormat` needs to turn PKCS#1 and SEC1 private
* keys into PKCS#8, and to find the public point of an EC private key.
*/
/**
* Reads the element at `offset`, returning `undefined` when it does not fit
* in `end` or its length is not in definite form of at most 3 bytes.
*
* @internal
*/
const read = (bytes, offset, end = bytes.length) => {
	if (offset + 2 > end) return void 0;
	const tag = bytes[offset];
	const first = bytes[offset + 1];
	let start = offset + 2;
	let length = first;
	if (first >= 128) {
		const size = first & 127;
		if (size === 0 || size > 3 || start + size > end) return void 0;
		length = 0;
		for (let i = 0; i < size; i++) length = length * 256 + bytes[start++];
	}
	return start + length > end ? void 0 : {
		tag,
		offset,
		start,
		end: start + length
	};
};
/**
* Reads a whole input as one element, with nothing after it.
*
* @internal
*/
const readOnly = (bytes, tag) => {
	const element = read(bytes, 0);
	return element !== void 0 && element.tag === tag && element.end === bytes.length ? element : void 0;
};
/**
* Reads the elements inside a constructed element, returning `undefined`
* when they do not fill it exactly.
*
* @internal
*/
const children = (bytes, parent) => {
	const out = [];
	let offset = parent.start;
	while (offset < parent.end) {
		const element = read(bytes, offset, parent.end);
		if (element === void 0) return void 0;
		out.push(element);
		offset = element.end;
	}
	return out;
};
/** @internal */
const slice = (bytes, element) => bytes.subarray(element.offset, element.end);
const length = (n) => n < 128 ? [n] : n < 256 ? [129, n] : n < 65536 ? [
	130,
	n >> 8,
	n & 255
] : [
	131,
	n >> 16,
	n >> 8 & 255,
	n & 255
];
/**
* Encodes an element from its tag and contents.
*
* @internal
*/
const encode = (tag, ...contents) => {
	const size = contents.reduce((sum, part) => sum + part.length, 0);
	const header = [tag, ...length(size)];
	const out = new Uint8Array(header.length + size);
	out.set(header);
	let offset = header.length;
	for (const part of contents) {
		out.set(part, offset);
		offset += part.length;
	}
	return out;
};
/** @internal */
const equals = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i]);
export { children, encode, equals, read, readOnly, slice };
