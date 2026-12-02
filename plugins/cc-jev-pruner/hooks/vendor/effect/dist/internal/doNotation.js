import { dual } from "../Function.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/doNotation.js
/** @internal */
const let_ = (map) => dual(3, (self, name, f) => map(self, (a) => ({
	...a,
	[name]: f(a)
})));
/** @internal */
const bindTo = (map) => dual(2, (self, name) => map(self, (a) => ({ [name]: a })));
/** @internal */
const bind = (map, flatMap) => dual(3, (self, name, f) => flatMap(self, (a) => map(f(a), (b) => ({
	...a,
	[name]: b
}))));
export { bind, bindTo, let_ };
