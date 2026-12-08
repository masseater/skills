// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/record.js
/**
* Lists own enumerable string and symbol keys without reading property values.
* Use this when discovering struct fields; explicitly selected fields are read
* independently of their enumerability.
*
* @internal
*/
function ownEnumerableKeys(self) {
	const keys = Object.keys(self);
	for (const key of Object.getOwnPropertySymbols(self)) if (Object.prototype.propertyIsEnumerable.call(self, key)) keys.push(key);
	return keys;
}
/** @internal */
function assignProperty(self, key, value) {
	if (key === "__proto__") Object.defineProperty(self, key, {
		value,
		writable: true,
		enumerable: true,
		configurable: true
	});
	else self[key] = value;
}
/** @internal */
function assignProperties(self, source) {
	if (!Object.hasOwn(source, "__proto__")) {
		Object.assign(self, source);
		return;
	}
	for (const key of ownEnumerableKeys(source)) assignProperty(self, key, source[key]);
}
export { assignProperties, assignProperty, ownEnumerableKeys };
