// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/redacted.js
/** @internal */
const redactedRegistry = /*#__PURE__*/ new WeakMap();
/** @internal */
const value = (self) => {
	if (redactedRegistry.has(self)) return redactedRegistry.get(self);
	else throw new Error("Unable to get redacted value" + (self.label ? ` with label: "${self.label}"` : ""));
};
export { redactedRegistry, value };
