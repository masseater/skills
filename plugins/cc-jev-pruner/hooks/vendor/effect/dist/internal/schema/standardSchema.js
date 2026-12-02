import { pretty } from "../../Cause.js";
import { match, runFork } from "../../Effect.js";
import { isSuccess } from "../../Exit.js";
import { META_SCHEMA_URI_DRAFT_07, META_SCHEMA_URI_DRAFT_2020_12, toDocumentDraft07 } from "../../JsonSchema.js";
import { MixedScheduler } from "../../Scheduler.js";
import { toType } from "../../SchemaAST.js";
import { makeFormatterStandardSchemaV1 } from "../../SchemaIssue.js";
import { decodeUnknownEffect } from "../../SchemaParser.js";
import { toCodecJsonAST } from "./toCodec.js";
import { toJsonSchemaDocument as toJsonSchemaDocument$1 } from "./toJsonSchemaDocument.js";
import { toRepresentation } from "./toRepresentation.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/schema/standardSchema.js
function makeStandardResult(exit) {
	return isSuccess(exit) ? exit.value : { issues: [{ message: pretty(exit.cause) }] };
}
/** @internal */
function toStandardSchemaV1(self, options) {
	const decodeUnknownEffect$1 = decodeUnknownEffect(self);
	const parseOptions = {
		errors: "all",
		...options?.parseOptions
	};
	const formatter = makeFormatterStandardSchemaV1(options);
	const validate = (value) => {
		const scheduler = new MixedScheduler("sync");
		const fiber = runFork(match(decodeUnknownEffect$1(value, parseOptions), {
			onFailure: formatter,
			onSuccess: (value) => ({ value })
		}), { scheduler });
		fiber.currentDispatcher?.flush();
		const exit = fiber.pollUnsafe();
		if (exit) return makeStandardResult(exit);
		return new Promise((resolve) => {
			fiber.addObserver((exit) => {
				resolve(makeStandardResult(exit));
			});
		});
	};
	return attach(self, { validate });
}
function attach(self, members) {
	const standard = {
		version: 1,
		vendor: "effect",
		...Object.hasOwn(self, "~standard") ? self["~standard"] : void 0,
		...members
	};
	const out = typeof self === "function" ? Function.prototype.bind.call(self, void 0) : Object.create(Object.getPrototypeOf(self));
	return Object.defineProperties(out, {
		...Object.getOwnPropertyDescriptors(self),
		ast: {
			value: self.ast,
			enumerable: true,
			configurable: true
		},
		"~standard": {
			value: standard,
			writable: true,
			enumerable: true,
			configurable: true
		}
	});
}
function toJsonSchemaDocument(ast) {
	const document = toRepresentation(toCodecJsonAST(ast));
	return toJsonSchemaDocument$1(document);
}
function toBaseStandardJSONSchemaV1(ast, target) {
	const doc2020_12 = toJsonSchemaDocument(ast);
	if (target === "draft-2020-12") {
		const schema = {
			$schema: META_SCHEMA_URI_DRAFT_2020_12,
			...doc2020_12.schema
		};
		if (Object.keys(doc2020_12.definitions).length > 0) schema.$defs = doc2020_12.definitions;
		return schema;
	} else if (target === "draft-07") {
		const doc07 = toDocumentDraft07(doc2020_12);
		const schema = {
			$schema: META_SCHEMA_URI_DRAFT_07,
			...doc07.schema
		};
		if (Object.keys(doc07.definitions).length > 0) schema.definitions = doc07.definitions;
		return schema;
	}
	throw new globalThis.Error(`Unsupported target: ${target}`);
}
/** @internal */
function toStandardJSONSchemaV1(self) {
	return attach(self, { jsonSchema: {
		input(options) {
			return toBaseStandardJSONSchemaV1(self.ast, options.target);
		},
		output(options) {
			return toBaseStandardJSONSchemaV1(toType(self.ast), options.target);
		}
	} });
}
export { toStandardJSONSchemaV1, toStandardSchemaV1 };
