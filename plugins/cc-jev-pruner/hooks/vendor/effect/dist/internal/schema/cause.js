import { isFailReason } from "../../Cause.js";
import { isIssue } from "../../SchemaIssue.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/cause.js
/** @internal */
function getSchemaIssue(cause) {
	let issue;
	for (const reason of cause.reasons) {
		if (!isFailReason(reason) || !isIssue(reason.error)) return;
		issue ??= reason.error;
	}
	return issue;
}
/** @internal */
function getSchemaIssueOrThrow(cause, message) {
	const issue = getSchemaIssue(cause);
	if (issue === void 0) throw new Error(message, { cause });
	return issue;
}
export { getSchemaIssue, getSchemaIssueOrThrow };
