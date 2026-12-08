import { map } from "../../Array.js";
import { annotate, getContextOwner, getLastEncoding, isMutable, isOptional, toType } from "../../SchemaAST.js";
import { assignProperty } from "../record.js";
import { IDENTIFIER_FALLBACK_KEY, resolveIdentifier, resolveIdentifierFallback } from "./annotations.js";
import { getContent } from "./content.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/toRepresentation.js
const defaultReferencePolicy = ({ identifier }) => identifier;
function annotationsField(annotations) {
	return annotations === void 0 ? void 0 : { annotations };
}
/** @internal */
function toRepresentation(ast, options) {
	const { references, representations } = toRepresentations([ast], options);
	return {
		representation: representations[0],
		references
	};
}
/** @internal */
function toRepresentations(asts, options) {
	const references = {};
	const usedReferences = /* @__PURE__ */ new Set();
	const candidates = /* @__PURE__ */ new Map();
	for (const ast of asts) visit(ast);
	const referencePolicy = options?.referencePolicy ?? defaultReferencePolicy;
	for (const variants of candidates.values()) for (const candidate of variants) {
		const requestedReference = referencePolicy({
			ast: candidate.ast,
			occurrences: candidate.occurrences,
			identifier: candidate.identifier
		});
		if (requestedReference !== void 0) candidate.reference = getReference(requestedReference, requestedReference === candidate.identifier || !requestedReference.endsWith("_") ? "_" : "");
		else if (candidate.isRecursive) candidate.reference = getReference(`${candidate.ast._tag}_`, "");
	}
	return {
		representations: map(asts, recur),
		references
	};
	function getReference(prefix, separator) {
		let candidate = prefix;
		let suffix = 0;
		while (usedReferences.has(candidate)) candidate = `${prefix}${separator}${++suffix}`;
		usedReferences.add(candidate);
		return candidate;
	}
	function annotateReference(ast, candidate, reference) {
		const fallback = candidate.fallback;
		if (fallback !== void 0) return resolveIdentifierFallback(ast) === fallback ? ast : annotate(ast, { [IDENTIFIER_FALLBACK_KEY]: fallback });
		return reference === candidate.identifier ? ast : annotate(ast, { identifier: reference });
	}
	function getCandidate(input, encodingLength = input.encoding?.length ?? 0) {
		let ast = input;
		let content;
		while (ast.encoding !== void 0 && encodingLength > 0) {
			const last = ast.encoding[encodingLength - 1];
			if (last.to.encoding === void 0 && last.to._tag === "String") {
				const metadata = getContent(last.transformation.encode);
				if (metadata !== void 0) content = {
					mediaType: metadata.mediaType,
					schema: metadata.preserveSchema ? getCandidate(ast, encodingLength - 1) : void 0
				};
			}
			ast = last.to;
			encodingLength = ast.encoding?.length ?? 0;
		}
		const owner = getContextOwner(ast);
		let identifier = resolveIdentifier(ast);
		const fallback = identifier === void 0 ? (ast !== input ? resolveIdentifier(input) : void 0) ?? resolveIdentifierFallback(ast) : void 0;
		if (fallback !== void 0) identifier = `${fallback}Encoded`;
		let variants = candidates.get(owner);
		if (variants === void 0) {
			variants = [];
			candidates.set(owner, variants);
		}
		let candidate = variants.find((candidate) => candidate.identifier === identifier && candidate.content?.mediaType === content?.mediaType && candidate.content?.schema === content?.schema);
		if (candidate === void 0) {
			candidate = {
				ast: owner,
				identifier,
				fallback,
				content,
				occurrences: 0
			};
			variants.push(candidate);
		}
		return candidate;
	}
	function visit(input) {
		visitCandidate(getCandidate(input));
		return input;
	}
	function visitCandidate(candidate) {
		const ast = candidate.ast;
		candidate.occurrences++;
		if (candidate.visiting) {
			candidate.isRecursive = true;
			return;
		}
		if (candidate.occurrences > 1) return;
		candidate.visiting = true;
		if (candidate.content?.schema !== void 0) visitCandidate(candidate.content.schema);
		visitChecks(ast.checks);
		switch (ast._tag) {
			default:
				if ("recur" in ast) ast.recur(visit);
				break;
			case "TemplateLiteral":
				ast.parts.forEach(visit);
				break;
			case "Suspend": visit(ast.thunk());
		}
		candidate.visiting = false;
	}
	function visitChecks(checks) {
		checks?.forEach((check) => {
			check.annotations?.representation?.schemas?.forEach((schema) => visit(toType(schema)));
			if (check._tag === "FilterGroup") visitChecks(check.checks);
		});
	}
	function recur(input) {
		return recurCandidate(getCandidate(input));
	}
	function recurCandidate(candidate) {
		const ast = candidate.ast;
		const reference = candidate.reference;
		if (reference !== void 0) {
			if (!candidate.emitted) {
				candidate.emitted = true;
				const representation = on(candidate.identifier === void 0 ? ast : annotateReference(ast, candidate, reference), candidate.content);
				assignProperty(references, reference, representation);
			}
			return {
				_tag: "Reference",
				$ref: reference
			};
		}
		return on(ast, candidate.content);
	}
	function on(ast, content) {
		const common = {
			checks: ast.checks?.map(fromCheck) ?? [],
			...ast._tag === "Declaration" ? fromAnnotations(ast.annotations) : annotationsField(ast.annotations)
		};
		switch (ast._tag) {
			case "Declaration": return {
				_tag: ast._tag,
				typeParameters: ast.typeParameters.map(recur),
				...common
			};
			default: return {
				_tag: ast._tag,
				...content === void 0 ? void 0 : { content: {
					mediaType: content.mediaType,
					...content.schema === void 0 ? void 0 : { schema: recurCandidate(content.schema) }
				} },
				...common
			};
			case "Literal": return {
				_tag: ast._tag,
				literal: ast.literal,
				...common
			};
			case "UniqueSymbol": return {
				_tag: ast._tag,
				symbol: ast.symbol,
				...common
			};
			case "Enum": return {
				_tag: ast._tag,
				enums: ast.enums,
				...common
			};
			case "TemplateLiteral": return {
				_tag: ast._tag,
				parts: ast.parts.map(recur),
				...common
			};
			case "Arrays": return {
				_tag: ast._tag,
				elements: ast.elements.map((element) => {
					const projected = getLastEncoding(element);
					const annotations = projected.context?.annotations;
					return {
						isOptional: isOptional(projected),
						type: recur(element),
						...annotationsField(annotations)
					};
				}),
				rest: ast.rest.map(recur),
				...common
			};
			case "Objects": return {
				_tag: ast._tag,
				propertySignatures: ast.propertySignatures.map((property) => {
					const projected = getLastEncoding(property.type);
					const annotations = projected.context?.annotations;
					return {
						name: property.name,
						type: recur(property.type),
						isOptional: isOptional(projected),
						isMutable: isMutable(projected),
						...annotationsField(annotations)
					};
				}),
				indexSignatures: ast.indexSignatures.map((index) => ({
					parameter: recur(index.parameter),
					type: recur(index.type)
				})),
				...common
			};
			case "Union": return {
				_tag: ast._tag,
				types: ast.types.map(recur),
				...ast.options === void 0 ? {} : { options: ast.options },
				...common
			};
			case "Suspend": return {
				_tag: ast._tag,
				...common,
				checks: [],
				thunk: recur(ast.thunk())
			};
		}
	}
	function fromCheck(check) {
		return {
			...check._tag === "Filter" ? {
				_tag: check._tag,
				aborted: check.aborted
			} : {
				_tag: check._tag,
				checks: map(check.checks, fromCheck)
			},
			...fromAnnotations(check.annotations, true)
		};
	}
	function fromAnnotations(annotations, projectSchemas = false) {
		if (annotations === void 0) return void 0;
		const { representation, ...ordinary } = annotations;
		const projected = projectSchemas && representation?.schemas !== void 0 ? {
			...representation,
			schemas: representation.schemas.map((schema) => recur(toType(schema)))
		} : representation;
		return {
			...projected === void 0 ? void 0 : { representation: projected },
			...Object.keys(ordinary).length === 0 ? void 0 : { annotations: ordinary }
		};
	}
}
export { toRepresentation, toRepresentations };
