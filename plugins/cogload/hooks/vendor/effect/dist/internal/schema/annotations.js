import { memoize } from "../../Function.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/annotations.js
/** @internal */
function resolve(ast) {
	return ast.checks ? ast.checks[ast.checks.length - 1].annotations : ast.annotations;
}
/** @internal */
function resolveAt(key) {
	return (ast) => resolve(ast)?.[key];
}
/** @internal */
const STRUCTURAL_ANNOTATION_KEY = "~structural";
/** @internal */
const IDENTIFIER_FALLBACK_KEY = "~identifier";
/** @internal */
const SENTINELS_ANNOTATION_KEY = "~sentinels";
/** @internal */
const CONSTRUCTOR_ANNOTATION_KEY = "~constructor";
/** @internal */
const jsonSchemaAnnotationKeys = [
	"title",
	"description",
	"default",
	"examples",
	"readOnly",
	"writeOnly",
	"format",
	"contentEncoding",
	"contentMediaType",
	"contentSchema"
];
/** @internal */
const resolveIdentifier = /*#__PURE__*/ resolveAt("identifier");
/** @internal */
const resolveIdentifierFallback = /*#__PURE__*/ resolveAt(IDENTIFIER_FALLBACK_KEY);
/** @internal */
const resolveTitle = /*#__PURE__*/ resolveAt("title");
/** @internal */
const getExpected = /*#__PURE__*/ memoize((ast) => {
	const identifier = resolve(ast)?.identifier;
	if (typeof identifier === "string") return identifier;
	return ast.getExpected(getExpected);
});
/** @internal */
const annotationExcludedKeys = /*#__PURE__*/ new Set([
	SENTINELS_ANNOTATION_KEY,
	STRUCTURAL_ANNOTATION_KEY,
	"representation",
	"arbitraryConstraint",
	"toJsonSchema",
	"toCode",
	"toEquivalence",
	"toFormatter",
	"toCodec",
	"toCodecJson",
	"toCodecStringTree",
	"toCodecIso",
	"toCodecArbitrary"
]);
export { CONSTRUCTOR_ANNOTATION_KEY, IDENTIFIER_FALLBACK_KEY, SENTINELS_ANNOTATION_KEY, STRUCTURAL_ANNOTATION_KEY, annotationExcludedKeys, getExpected, jsonSchemaAnnotationKeys, resolve, resolveAt, resolveIdentifier, resolveIdentifierFallback, resolveTitle };
