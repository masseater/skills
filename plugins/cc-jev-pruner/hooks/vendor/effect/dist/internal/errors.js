import { formatPath } from "../Formatter.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/errors.js
/** @internal */
function errorWithPath(message, path) {
	if (path.length > 0) message += `\n  at ${formatPath(path)}`;
	return new Error(message);
}
export { errorWithPath };
