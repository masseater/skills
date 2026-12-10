import { Parser } from "./parser/index.js";
import "./tree-adapters/default.js";
import "./serializer/index.js";
import "./common/error-codes.js";
import "./common/foreign-content.js";
import "./common/html.js";
import "./common/token.js";
import "./tokenizer/index.js";
// ../../node_modules/.pnpm/parse5@8.1.1/node_modules/parse5/dist/index.js
function parseFragment(fragmentContext, html, options) {
	if (typeof fragmentContext === "string") {
		options = html;
		html = fragmentContext;
		fragmentContext = null;
	}
	const parser = Parser.getFragmentParser(fragmentContext, options);
	parser.tokenizer.write(html, true);
	return parser.getFragment();
}
export { parseFragment };
