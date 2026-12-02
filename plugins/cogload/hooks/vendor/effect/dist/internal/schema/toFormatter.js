import { size } from "../../Chunk.js";
import { format, formatPropertyKey } from "../../Formatter.js";
import { size as size$1, toEntries } from "../../HashMap.js";
import { size as size$2 } from "../../HashSet.js";
import { match } from "../../Option.js";
import { match as match$1 } from "../../Result.js";
import { getCandidateIndex, getIndexSignatureKeys, isDeclaration, isOptional, toType } from "../../SchemaAST.js";
import { _is } from "../../SchemaParser.js";
import { resolve } from "./annotations.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/schema/toFormatter.js
function causeReasonToFormatter(error, defect) {
	return (reason) => {
		switch (reason._tag) {
			case "Fail": return `Fail(${error(reason.error)})`;
			case "Die": return `Die(${defect(reason.defect)})`;
			case "Interrupt": return "Interrupt";
		}
	};
}
function causeToFormatter(error, defect) {
	const causeReason = causeReasonToFormatter(error, defect);
	return (cause) => `Cause([${cause.reasons.map(causeReason).join(", ")}])`;
}
/** @internal */
function toFormatter(ast, options) {
	const compiled = /* @__PURE__ */ new Map();
	return recur(ast);
	function recur(ast) {
		ast = toType(ast);
		let formatter = compiled.get(ast);
		if (formatter === void 0) {
			formatter = compile(ast);
			compiled.set(ast, formatter);
		}
		return formatter;
	}
	function compile(ast) {
		const annotation = resolve(ast)?.["toFormatter"];
		if (typeof annotation === "function") return annotation(isDeclaration(ast) ? ast.typeParameters.map(recur) : []);
		if (options?.onBefore) {
			const onBefore = options.onBefore(ast, recur);
			if (onBefore !== void 0) return onBefore;
		}
		return on(ast);
	}
	function on(ast) {
		switch (ast._tag) {
			default: return format;
			case "Never": return () => "never";
			case "Void": return () => "void";
			case "Declaration": {
				const representation = ast.annotations?.representation;
				if (representation === void 0) return format;
				const typeParameters = ast.typeParameters.map(recur);
				switch (representation.id) {
					case "effect/schema/Option": {
						const [value] = typeParameters;
						return match({
							onNone: () => "none()",
							onSome: (value_) => `some(${value(value_)})`
						});
					}
					case "effect/schema/Result": {
						const [success, failure] = typeParameters;
						return match$1({
							onSuccess: (value) => `success(${success(value)})`,
							onFailure: (error) => `failure(${failure(error)})`
						});
					}
					case "effect/schema/CauseReason": return causeReasonToFormatter(typeParameters[0], typeParameters[1]);
					case "effect/schema/Cause": return causeToFormatter(typeParameters[0], typeParameters[1]);
					case "effect/schema/Exit": {
						const [value, error, defect] = typeParameters;
						const cause = causeToFormatter(error, defect);
						return (exit) => {
							switch (exit._tag) {
								case "Success": return `Exit.Success(${value(exit.value)})`;
								case "Failure": return `Exit.Failure(${cause(exit.cause)})`;
							}
						};
					}
					case "effect/schema/ReadonlyMap": {
						const [key, value] = typeParameters;
						return (map) => {
							const size = map.size;
							if (size === 0) return "ReadonlyMap(0) {}";
							return `ReadonlyMap(${size}) { ${globalThis.Array.from(map.entries()).map(([key_, value_]) => `${key(key_)} => ${value(value_)}`).sort().join(", ")} }`;
						};
					}
					case "effect/schema/HashMap": {
						const [key, value] = typeParameters;
						return (map) => {
							const size = size$1(map);
							if (size === 0) return "HashMap(0) {}";
							return `HashMap(${size}) { ${toEntries(map).map(([key_, value_]) => `${key(key_)} => ${value(value_)}`).sort().join(", ")} }`;
						};
					}
					case "effect/schema/ReadonlySet": {
						const [value] = typeParameters;
						return (set) => {
							const size = set.size;
							if (size === 0) return "ReadonlySet(0) {}";
							return `ReadonlySet(${size}) { ${globalThis.Array.from(set.values()).map((item) => `${value(item)}`).sort().join(", ")} }`;
						};
					}
					case "effect/schema/HashSet": {
						const [value] = typeParameters;
						return (set) => {
							const size = size$2(set);
							if (size === 0) return "HashSet(0) {}";
							return `HashSet(${size}) { ${globalThis.Array.from(set).map((item) => `${value(item)}`).sort().join(", ")} }`;
						};
					}
					case "effect/schema/Chunk": {
						const [value] = typeParameters;
						return (chunk) => {
							const size$3 = size(chunk);
							if (size$3 === 0) return "Chunk(0) {}";
							return `Chunk(${size$3}) { ${globalThis.Array.from(chunk).map((item) => `${value(item)}`).join(", ")} }`;
						};
					}
					default: return format;
				}
			}
			case "Arrays": {
				const elements = ast.elements.map((element) => recur(element));
				const rest = ast.rest.map(recur);
				const [head, ...tail] = rest;
				const tailLength = tail.length;
				return (value) => {
					const out = [];
					let i = 0;
					for (; i < elements.length; i++) if (value.length < i + 1) {
						if (isOptional(ast.elements[i])) continue;
					} else out.push(elements[i](value[i]));
					if (rest.length > 0) {
						for (; i < value.length - tailLength; i++) out.push(head(value[i]));
						for (let j = 0; j < tailLength; j++) out.push(tail[j](value[i + j]));
					}
					return "[" + out.join(", ") + "]";
				};
			}
			case "Objects": {
				const propertySignatures = ast.propertySignatures.map((signature) => recur(signature.type));
				const indexSignatures = ast.indexSignatures.map((signature) => recur(signature.type));
				if (ast.propertySignatures.length === 0 && ast.indexSignatures.length === 0) return format;
				return (value) => {
					const out = [];
					const visited = /* @__PURE__ */ new Set();
					for (let i = 0; i < propertySignatures.length; i++) {
						const signature = ast.propertySignatures[i];
						const name = signature.name;
						visited.add(name);
						if (isOptional(signature.type) && !Object.hasOwn(value, name)) continue;
						out.push(`${formatPropertyKey(name)}: ${propertySignatures[i](value[name])}`);
					}
					for (let i = 0; i < indexSignatures.length; i++) {
						const keys = getIndexSignatureKeys(value, ast.indexSignatures[i].parameter);
						for (const key of keys) {
							if (visited.has(key)) continue;
							visited.add(key);
							out.push(`${formatPropertyKey(key)}: ${indexSignatures[i](value[key])}`);
						}
					}
					return out.length > 0 ? "{ " + out.join(", ") + " }" : "{}";
				};
			}
			case "Union": {
				const types = ast.types;
				const index = getCandidateIndex(types);
				const compiled = types.map((candidate) => [_is(candidate), recur(candidate)]);
				return (value) => {
					const candidates = index(value, false);
					for (let i = 0; i < candidates.length; i++) {
						const [is, formatter] = compiled[candidates[i]];
						if (is(value)) return formatter(value);
					}
					return format(value);
				};
			}
			case "Suspend": {
				let formatter;
				return (value) => (formatter ??= recur(ast.thunk()))(value);
			}
		}
	}
}
export { toFormatter };
