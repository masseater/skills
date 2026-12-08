// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/http/MultipartParser/internal/contentType.js
const defaultContentType = {
	value: "",
	parameters: /*#__PURE__*/ Object.create(null)
};
const extValueRE = /^(utf-8|iso-8859-1)'[a-z0-9-]*'((?:%[0-9a-f]{2}|[!#$&+.^_`|~\w-])*)$/i;
const pctEncodedRE = /%([0-9a-f]{2})/gi;
/**
* Decodes an RFC 8187 ext-value, returning `undefined` when it is malformed.
* ISO-8859-1 is decoded byte by byte because `TextDecoder` treats it as
* windows-1252.
*/
function decodeExtValue(value) {
	const match = extValueRE.exec(value);
	if (match === null) return;
	if (match[1].toLowerCase() === "iso-8859-1") return match[2].replace(pctEncodedRE, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
	try {
		return decodeURIComponent(match[2]);
	} catch {
		return;
	}
}
({ ...defaultContentType });
export { decodeExtValue };
