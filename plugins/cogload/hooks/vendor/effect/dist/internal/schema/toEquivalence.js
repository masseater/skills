import { equals, makeCompareMap, makeCompareSet } from "../../Equal.js";
import { Array as Array_, make, strictEqual } from "../../Equivalence.js";
import { memoize } from "../../Function.js";
import { isObject } from "../../Predicate.js";
import { getCandidateIndex, getIndexSignatureKeys, isDeclaration, isOptional, toType } from "../../SchemaAST.js";
import { _is } from "../../SchemaParser.js";
import { resolve } from "./annotations.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/toEquivalence.js
/** @internal */
const toEquivalence = (ast) => {
	return recur(toType(ast));
};
const recur = /*#__PURE__*/ memoize((ast) => {
	const annotation = resolve(ast)?.["toEquivalence"];
	if (annotation) return annotation(isDeclaration(ast) ? ast.typeParameters.map(recur) : []);
	switch (ast._tag) {
		case "Never": return strictEqual();
		case "Declaration": return declarationEquivalence(ast);
		case "Null":
		case "Undefined":
		case "Void":
		case "Unknown":
		case "Any":
		case "String":
		case "Number":
		case "Boolean":
		case "BigInt":
		case "Symbol":
		case "Literal":
		case "UniqueSymbol":
		case "ObjectKeyword":
		case "Enum":
		case "TemplateLiteral": return equals;
		case "Arrays": {
			const elements = ast.elements.map(recur);
			const rest = ast.rest.map(recur);
			const [head, ...tail] = rest;
			const tailLength = tail.length;
			return make((a, b) => {
				if (!Array.isArray(a) || !Array.isArray(b)) return false;
				const len = a.length;
				if (len !== b.length) return false;
				let i = 0;
				for (; i < Math.min(len, ast.elements.length); i++) if (!elements[i](a[i], b[i])) return false;
				if (rest.length > 0) {
					for (; i < len - tailLength; i++) if (!head(a[i], b[i])) return false;
					for (let j = 0; j < tailLength; j++) if (!tail[j](a[i + j], b[i + j])) return false;
				}
				return true;
			});
		}
		case "Objects": {
			if (ast.propertySignatures.length === 0 && ast.indexSignatures.length === 0) return equals;
			const propertySignatures = ast.propertySignatures.map((ps) => recur(ps.type));
			const indexSignatures = ast.indexSignatures.map((is) => recur(is.type));
			return make((a, b) => {
				if (!isObject(a) || !isObject(b)) return false;
				for (let i = 0; i < propertySignatures.length; i++) {
					const ps = ast.propertySignatures[i];
					const name = ps.name;
					const aHas = Object.hasOwn(a, name);
					const bHas = Object.hasOwn(b, name);
					if (isOptional(ps.type)) {
						if (aHas !== bHas) return false;
					}
					if (aHas && bHas && !propertySignatures[i](a[name], b[name])) return false;
				}
				for (let i = 0; i < indexSignatures.length; i++) {
					const is = ast.indexSignatures[i];
					const aKeys = getIndexSignatureKeys(a, is.parameter);
					const bKeys = getIndexSignatureKeys(b, is.parameter);
					if (aKeys.length !== bKeys.length) return false;
					for (let j = 0; j < aKeys.length; j++) {
						const key = aKeys[j];
						if (!Object.hasOwn(b, key) || !indexSignatures[i](a[key], b[key])) return false;
					}
				}
				return true;
			});
		}
		case "Union": {
			const types = ast.types;
			const index = getCandidateIndex(types);
			const compiled = types.map((candidate) => [_is(candidate), recur(candidate)]);
			return make((a, b) => {
				const candidates = index(a, false);
				for (let i = 0; i < candidates.length; i++) {
					const [is, equivalence] = compiled[candidates[i]];
					if (is(a) && is(b)) return equivalence(a, b);
				}
				return false;
			});
		}
		case "Suspend": {
			let equivalence;
			return make((a, b) => (equivalence ??= toEquivalence(ast.thunk()))(a, b));
		}
	}
});
function declarationEquivalence(ast) {
	const representation = ast.annotations?.representation;
	if (representation === void 0) return equals;
	switch (representation.id) {
		case "effect/schema/Option": {
			const [value] = declarationTypeParameters(ast);
			return (a, b) => a._tag === b._tag && (a._tag === "None" || value(a.value, b.value));
		}
		case "effect/schema/Result": {
			const [success, failure] = declarationTypeParameters(ast);
			return (a, b) => a._tag === b._tag && (a._tag === "Success" ? success(a.success, b.success) : failure(a.failure, b.failure));
		}
		case "effect/schema/CauseReason": {
			const [error, defect] = declarationTypeParameters(ast);
			return causeReasonEquivalence(error, defect);
		}
		case "effect/schema/Cause": {
			const [error, defect] = declarationTypeParameters(ast);
			return causeEquivalence(error, defect);
		}
		case "effect/schema/Exit": {
			const [value, error, defect] = declarationTypeParameters(ast);
			const cause = causeEquivalence(error, defect);
			return (a, b) => a._tag === b._tag && (a._tag === "Success" ? value(a.value, b.value) : cause(a.cause, b.cause));
		}
		case "effect/schema/ReadonlyMap": {
			const [key, value] = declarationTypeParameters(ast);
			return makeCompareMap(key, value);
		}
		case "effect/schema/ReadonlySet": return makeCompareSet(declarationTypeParameters(ast)[0]);
		case "effect/schema/RegExp": return (a, b) => a.source === b.source && a.flags === b.flags;
		case "effect/schema/URL": return (a, b) => a.toString() === b.toString();
		default: return equals;
	}
}
function declarationTypeParameters(ast) {
	return ast.typeParameters.map(recur);
}
function causeReasonEquivalence(error, defect) {
	return (a, b) => {
		if (a._tag !== b._tag) return false;
		switch (a._tag) {
			case "Fail": return error(a.error, b.error);
			case "Die": return defect(a.defect, b.defect);
			case "Interrupt": return a.fiberId === b.fiberId;
		}
	};
}
function causeEquivalence(error, defect) {
	const reasons = Array_(causeReasonEquivalence(error, defect));
	return (a, b) => reasons(a.reasons, b.reasons);
}
export { toEquivalence };
