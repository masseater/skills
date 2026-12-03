import { id, makeIso } from "../../Optic.js";
import { decodeSync, encodeSync } from "../../SchemaParser.js";
import { toCodecIso } from "./toCodec.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/schema/toIso.js
/** @internal */
function toIso(schema) {
	const serializer = toCodecIso(schema);
	return makeIso(encodeSync(serializer), decodeSync(serializer));
}
/** @internal */
function toIsoSource(_) {
	return id();
}
/** @internal */
function toIsoFocus(_) {
	return id();
}
export { toIso, toIsoFocus, toIsoSource };
