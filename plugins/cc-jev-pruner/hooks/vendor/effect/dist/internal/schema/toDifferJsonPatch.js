import { apply, get } from "../../JsonPatch.js";
import { decodeSync, encodeSync } from "../../SchemaParser.js";
import { toCodecJson } from "./toCodec.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/schema/toDifferJsonPatch.js
/** @internal */
function toDifferJsonPatch(schema) {
	const serializer = toCodecJson(schema);
	const get$1 = encodeSync(serializer);
	const set = decodeSync(serializer);
	return {
		empty: [],
		diff: (oldValue, newValue) => get(get$1(oldValue), get$1(newValue)),
		combine: (first, second) => [...first, ...second],
		patch: (oldValue, patch) => {
			const value = get$1(oldValue);
			const patched = apply(patch, value);
			return Object.is(patched, value) ? oldValue : set(patched);
		}
	};
}
export { toDifferJsonPatch };
