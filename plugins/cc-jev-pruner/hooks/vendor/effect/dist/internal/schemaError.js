import { hasProperty } from "../Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/schemaError.js
const SchemaErrorTypeId = "~effect/Schema/SchemaError";
function isSchemaError(u) {
	return hasProperty(u, "~effect/Schema/SchemaError") && u["~effect/Schema/SchemaError"] === "~effect/Schema/SchemaError";
}
export { SchemaErrorTypeId, isSchemaError };
