// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/schema/content.js
const ContentTypeId = /*#__PURE__*/ Symbol.for("~effect/Schema/content");
/** @internal */
function setContent(operation, content) {
	Object.defineProperty(operation, ContentTypeId, { value: content });
	return operation;
}
/** @internal */
function getContent(operation) {
	return operation[ContentTypeId];
}
export { getContent, setContent };
