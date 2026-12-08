import { identity, memoize, memoizeIdempotent } from "../../Function.js";
import { none } from "../../Option.js";
import { isFunction } from "../../Predicate.js";
import { Arrays, Context, Link, Literal, Union, applyToSelfOrLastLinkEncoding, applyToSelfOrLastLinkEncodingIdempotent, decodeTo, getContextOwner, getLastEncoding, isArrays, isObjects, isOptional, isSuspend, isUnion, mapLink, never, null as null_, objectKeywordToJson, optionalKey, parameterFromString, record, replaceChecks, replaceContext, replaceContextLastLink, replaceEncoding, string, toEncoded, toType, unknown, unknownToJson, unknownToStringTree } from "../../SchemaAST.js";
import { String, forbidden, passthrough, transform, transformOptional } from "../../SchemaGetter.js";
import { is } from "../../SchemaParser.js";
import { Transformation } from "../../SchemaTransformation.js";
import { make } from "./make.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/toCodec.js
/** @internal */
function toCodecJson(schema) {
	return make(toCodecJsonAST(schema.ast), { schema });
}
/** @internal */
const toCodecJsonAST = /*#__PURE__*/ makeCodecDerivation(toCodecJsonASTStep);
function makeCodecDerivation(step, options) {
	const deriveBody = memoize((owner) => {
		const body = replaceContext(owner, void 0);
		const out = step(body, recur);
		return out === body ? null : out;
	});
	const recur = applyToSelfOrLastLinkEncodingIdempotent((ast) => {
		const derived = deriveBody(getContextOwner(ast));
		if (derived === null) return ast;
		const out = replaceContext(derived, ast.context);
		return ast.context === void 0 ? out : replaceContextLastLink(out, withoutConstructorDefault(ast.context));
	}, options);
	return recur;
}
function withoutConstructorDefault(context) {
	return context.constructorDefault === void 0 ? context : new Context(context.isOptional, context.isMutable, void 0, context.annotations);
}
function validateCanonicalObjectPropertyNames(ast) {
	if (ast.propertySignatures.some((ps) => typeof ps.name !== "string")) throw new globalThis.Error("Objects property names must be strings", { cause: ast });
}
function makeReorder(getPriority) {
	return (types) => {
		const sortedTypes = [...types].sort((a, b) => getPriority(toEncoded(a)) - getPriority(toEncoded(b)));
		if (!sortedTypes.some((ast, index) => ast !== types[index])) return types;
		return sortedTypes;
	};
}
const toCodecJsonReorder = /*#__PURE__*/ makeReorder((ast) => {
	switch (ast._tag) {
		case "BigInt":
		case "Symbol":
		case "UniqueSymbol": return 0;
		default: return 1;
	}
});
function toCodecJsonASTStep(ast, recur) {
	switch (ast._tag) {
		case "Declaration": {
			const getLink = ast.annotations?.toCodecJson ?? ast.annotations?.toCodec;
			if (!isFunction(getLink)) return replaceEncoding(ast, [unknownToJson]);
			const link = getLink(ast.typeParameters.map((tp) => make(toEncoded(tp))));
			return link === void 0 ? ast : replaceEncoding(ast, [mapLink(link, recur)]);
		}
		case "Unknown": return replaceEncoding(ast, [unknownToJson]);
		case "ObjectKeyword": return replaceEncoding(ast, [objectKeywordToJson]);
		case "Undefined":
		case "Void":
		case "Literal":
		case "Number": return ast.toCodecJson();
		case "UniqueSymbol":
		case "Symbol":
		case "BigInt": return ast.toCodecStringTree();
		case "Objects":
			validateCanonicalObjectPropertyNames(ast);
			return ast.recur(recur, parameterFromString);
		case "Union": {
			const sortedTypes = toCodecJsonReorder(ast.types);
			if (sortedTypes !== ast.types) return new Union(sortedTypes, ast.options, ast.annotations, ast.checks, ast.encoding, ast.context, ast.encodingChecks).recur(recur);
			return ast.recur(recur);
		}
		case "Arrays":
		case "Suspend": return ast.recur(recur);
	}
	return ast;
}
/** @internal */
function toCodecIso(schema) {
	return make(toCodecIsoAST(toType(schema.ast)));
}
const toCodecIsoAST = /*#__PURE__*/ memoize((ast) => {
	const out = toCodecIsoASTStep(ast, toCodecIsoAST);
	return out !== ast && ast.context !== void 0 ? replaceContextLastLink(out, withoutConstructorDefault(ast.context)) : out;
});
function toCodecIsoASTStep(ast, recur) {
	switch (ast._tag) {
		case "Declaration": {
			const getLink = ast.annotations?.toCodecIso ?? ast.annotations?.toCodec;
			if (isFunction(getLink)) {
				const link = getLink(ast.typeParameters.map((tp) => make(tp)));
				return replaceEncoding(ast, [mapLink(link, recur)]);
			}
			return ast;
		}
		case "Arrays":
		case "Objects":
		case "Union":
		case "Suspend": return ast.recur(recur);
	}
	return ast;
}
/** @internal */
function toCodecStringTree(schema) {
	return make(toCodecStringTreeAST(schema.ast), { schema });
}
/** @internal */
function toCodecArrayFromSingle(schema) {
	return make(toCodecArrayFromSingleAST(schema.ast));
}
const toStringTreeReorder = /*#__PURE__*/ makeReorder((ast) => {
	switch (ast._tag) {
		case "Null":
		case "Boolean":
		case "Number":
		case "BigInt":
		case "Symbol":
		case "UniqueSymbol": return 0;
		default: return 1;
	}
});
function toCodecStringTreeASTStep(ast, recur, onMissingAnnotation) {
	switch (ast._tag) {
		case "Declaration": {
			const typeParameters = ast.typeParameters.map((tp) => make(recur(toEncoded(tp))));
			const getStringTreeLink = ast.annotations?.toCodecStringTree;
			if (isFunction(getStringTreeLink)) {
				const link = getStringTreeLink(typeParameters);
				if (link === void 0) return ast;
				return replaceEncoding(ast, [mapLink(link, recur)]);
			}
			const getJsonLink = ast.annotations?.toCodecJson;
			const jsonLink = isFunction(getJsonLink) ? getJsonLink(typeParameters) : void 0;
			const getLink = jsonLink === void 0 ? ast.annotations?.toCodec : void 0;
			const link = jsonLink ?? (isFunction(getLink) ? getLink(typeParameters) : void 0);
			return link === void 0 ? onMissingAnnotation(ast) : replaceEncoding(ast, [mapLink(link, recur)]);
		}
		case "Null": return replaceEncoding(ast, [nullToString]);
		case "Boolean": return replaceEncoding(ast, [booleanToString]);
		case "Unknown":
		case "ObjectKeyword": return replaceEncoding(ast, [unknownToStringTree]);
		case "Enum":
		case "Number":
		case "Literal":
		case "UniqueSymbol":
		case "Symbol":
		case "BigInt": return ast.toCodecStringTree();
		case "Objects":
			validateCanonicalObjectPropertyNames(ast);
			return ast.recur(recur, parameterFromString);
		case "Union": {
			const sortedTypes = toStringTreeReorder(ast.types);
			if (sortedTypes !== ast.types) return new Union(sortedTypes, ast.options, ast.annotations, ast.checks, ast.encoding, ast.context, ast.encodingChecks).recur(recur);
			return ast.recur(recur);
		}
		case "Arrays":
		case "Suspend": return ast.recur(recur);
	}
	return ast;
}
const nullToString = /*#__PURE__*/ new Link(/*#__PURE__*/ new Literal("null"), /*#__PURE__*/ new Transformation(/*#__PURE__*/ transform(() => null), /*#__PURE__*/ transform(() => "null")));
const booleanToString = /*#__PURE__*/ new Link(/*#__PURE__*/ new Union([/*#__PURE__*/ new Literal("true"), /*#__PURE__*/ new Literal("false")]), /*#__PURE__*/ new Transformation(/*#__PURE__*/ transform((s) => s === "true"), /*#__PURE__*/ String()));
const arrayFromSingleTransformation = /*#__PURE__*/ new Transformation(/*#__PURE__*/ transform((input) => typeof input === "string" ? [input] : input), /*#__PURE__*/ passthrough());
const isCodecArrayFromSingleLink = (link) => link.transformation === arrayFromSingleTransformation;
const toCodecStringTreeAST = /*#__PURE__*/ makeCodecDerivation((ast, recur) => toCodecStringTreeASTStep(ast, recur, (ast) => {
	throw new globalThis.Error("Missing structural codec for StringTree", { cause: ast });
}), { stopAt: isCodecArrayFromSingleLink });
const toArrayFromSingleInputElement = (ast) => isOptional(ast) ? optionalKey(unknown) : unknown;
const toCodecArrayFromSingleAST = /*#__PURE__*/ applyToSelfOrLastLinkEncodingIdempotent((ast) => {
	const out = toCodecArrayFromSingleASTStep(ast);
	if (isArrays(out)) {
		const ensure = decodeTo(new Union([new Arrays(out.isMutable, out.elements.map(toArrayFromSingleInputElement), out.rest.map(toArrayFromSingleInputElement)), string], { mode: "anyOf" }), out, arrayFromSingleTransformation);
		return isOptional(ast) ? optionalKey(ensure) : ensure;
	}
	return out;
}, { stopAt: isCodecArrayFromSingleLink });
/** @internal */
function toCodecGoJson(schema) {
	return make(toCodecGoJsonAST(schema.ast), { schema });
}
const toCodecGoJsonAST = /*#__PURE__*/ memoizeIdempotent((ast) => nilAsEmptyAtEncoded(goNilAST(toCodecJsonAST(ast))));
const goNilAST = /*#__PURE__*/ applyToSelfOrLastLinkEncodingIdempotent((ast) => {
	switch (ast._tag) {
		case "Objects": return ast.recur((type) => nilAsMissingOrEmptyAtEncoded(goNilAST(type)), identity);
		case "Arrays": return ast.recur((type) => nilAsEmptyAtEncoded(goNilAST(type)));
		case "Declaration":
		case "Union":
		case "Suspend": return ast.recur(goNilAST);
	}
	return ast;
});
const nilAsMissingOrEmptyAtEncoded = /*#__PURE__*/ applyToSelfOrLastLinkEncoding((ast) => isOptional(ast) ? nilAsMissingAtEncoded(ast) : nilAsEmptyAtEncoded(ast));
const nilAsMissingAtEncoded = /*#__PURE__*/ applyToSelfOrLastLinkEncoding((ast) => {
	if (isSuspend(ast)) return ast.recur(nilAsMissingAtEncoded);
	if (isGoNil(ast) || acceptsNull(ast)) return ast;
	return orNull(ast, decodeNull(never, nullAsMissing));
});
const nilAsEmptyAtEncoded = /*#__PURE__*/ applyToSelfOrLastLinkEncoding((ast) => {
	if (isSuspend(ast)) return ast.recur(nilAsEmptyAtEncoded);
	if (isArrays(ast) && ast.elements.length === 0 && ast.rest.length === 1) return orNull(ast, decodeNull(replaceChecks(emptyArray, ast.checks), nullAsEmptyArray));
	if (isObjects(ast) && ast.propertySignatures.length === 0 && ast.indexSignatures.length > 0) return orNull(ast, decodeNull(replaceChecks(emptyRecord, ast.checks), nullAsEmptyRecord));
	return ast;
});
function acceptsNull(ast) {
	const encoded = getLastEncoding(ast);
	switch (encoded._tag) {
		case "Union": return encoded.checks === void 0 && encoded.types.some(acceptsNull);
		case "Null":
		case "Unknown":
		case "Any":
		case "Declaration": return is(make(replaceContext(encoded, void 0)))(null);
	}
	return false;
}
function orNull(ast, member) {
	return replaceContext(new Union([replaceContext(ast, void 0), member]), ast.context);
}
const nullTo = (decode) => new Transformation(decode, forbidden(() => "Go nil values are never encoded"));
const nullAsMissing = /*#__PURE__*/ nullTo(/*#__PURE__*/ transformOptional(() => none()));
const nullAsEmptyArray = /*#__PURE__*/ nullTo(/*#__PURE__*/ transform(() => []));
const nullAsEmptyRecord = /*#__PURE__*/ nullTo(/*#__PURE__*/ transform(() => ({})));
const emptyArray = /*#__PURE__*/ new Arrays(false, [], []);
const emptyRecord = /*#__PURE__*/ record(string, never);
function decodeNull(to, transformation) {
	return decodeTo(null_, to, transformation);
}
function isGoNil(ast) {
	if (!isUnion(ast)) return false;
	const transformation = ast.types[ast.types.length - 1].encoding?.[0].transformation;
	return transformation === nullAsMissing || transformation === nullAsEmptyArray || transformation === nullAsEmptyRecord;
}
function toCodecArrayFromSingleASTStep(ast) {
	return ast._tag === "Declaration" || ast._tag === "Arrays" || ast._tag === "Objects" || ast._tag === "Union" || ast._tag === "Suspend" ? ast.recur(toCodecArrayFromSingleAST) : ast;
}
export { toCodecArrayFromSingle, toCodecGoJson, toCodecIso, toCodecJson, toCodecJsonAST, toCodecStringTree };
