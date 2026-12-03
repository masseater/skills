// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/count.js
/**
* Normalizes a collection count to a non-negative integer. `NaN` and
* non-positive values become `0`; positive infinity is preserved.
*
* @internal
*/
const normalize = (n) => n > 0 ? Math.floor(n) : 0;
/**
* Normalizes a collection count to an integer greater than or equal to `1`.
*
* @internal
*/
const normalizeNonEmpty = (n) => Math.max(1, normalize(n));
export { normalize, normalizeNonEmpty };
