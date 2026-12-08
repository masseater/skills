import { map } from "../../Array.js";
import { equals } from "../../Equal.js";
import { decodeUriFragment, formatUriFragmentToken, unescapeToken } from "../../JsonPointer.js";
import { rewriteRefs } from "../../JsonSchema.js";
import { escape } from "../../RegExp.js";
import { FINITE_PATTERN, STRING_PATTERN, isJson } from "../../SchemaAST.js";
import { errorWithPath } from "../errors.js";
import { assignProperty } from "../record.js";
import { IDENTIFIER_FALLBACK_KEY, annotationExcludedKeys, jsonSchemaAnnotationKeys } from "./annotations.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schema/toJsonSchemaDocument.js
function formatDefinitionReference(key) {
	return `#/$defs/${formatUriFragmentToken(key)}`;
}
const jsonSchemaAnnotationExcludedKeys = /*#__PURE__*/ new Set([
	...annotationExcludedKeys,
	IDENTIFIER_FALLBACK_KEY,
	...jsonSchemaAnnotationKeys
]);
function collectJsonSchemaAnnotations(annotations, options) {
	if (annotations === void 0) return void 0;
	const out = {};
	for (const key of [
		"title",
		"description",
		"format",
		"contentEncoding",
		"contentMediaType"
	]) {
		const value = annotations[key];
		if (typeof value === "string") out[key] = value;
	}
	for (const key of ["readOnly", "writeOnly"]) {
		const value = annotations[key];
		if (typeof value === "boolean") out[key] = value;
	}
	const expected = annotations.expected;
	if (out.description === void 0 && options?.generateDescriptions === true && typeof expected === "string") out.description = expected;
	const defaultValue = annotations.default;
	if (isJson(defaultValue)) out.default = defaultValue;
	const examples = annotations.examples;
	if (Array.isArray(examples) && isJson(examples)) out.examples = examples;
	const contentSchema = annotations.contentSchema;
	if (isJson(contentSchema)) out.contentSchema = contentSchema;
	if (options?.includeAnnotationKey !== void 0) for (const [key, value] of Object.entries(annotations)) {
		if (jsonSchemaAnnotationExcludedKeys.has(key) || !options.includeAnnotationKey(key)) continue;
		if (isJson(value)) assignProperty(out, key, value);
	}
	return Object.keys(out).length === 0 ? void 0 : out;
}
function extractJsonSchemaNumberType(schema) {
	let type = schema.type === "number" || schema.type === "integer" ? schema.type : void 0;
	let out = schema;
	if (type !== void 0) {
		out = { ...schema };
		delete out.type;
	}
	if (Array.isArray(out.allOf)) {
		const members = [];
		let changed = false;
		for (const member of out.allOf) {
			const extracted = extractJsonSchemaNumberType(member);
			if (extracted.type !== void 0) {
				changed = true;
				if (type === void 0 || extracted.type === "integer") type = extracted.type;
			}
			if (Object.keys(extracted.schema).length > 0) members.push(extracted.schema);
		}
		if (changed) {
			const { allOf: _, ...rest } = out;
			out = members.length === 0 ? rest : {
				...rest,
				allOf: members
			};
		}
	}
	return {
		type,
		schema: out
	};
}
function isJsonSchemaNumberEncoding(schema) {
	if (!Array.isArray(schema.anyOf) || schema.anyOf.length !== 2 || schema.anyOf[0]?.type !== "number") return false;
	const special = schema.anyOf[1];
	return special?.type === "string" && Array.isArray(special.enum) && special.enum.length === 3 && special.enum.includes("NaN") && special.enum.includes("Infinity") && special.enum.includes("-Infinity");
}
const inlineableCheckKeywords = "|type|format|pattern|multipleOf|minimum|maximum|exclusiveMinimum|exclusiveMaximum|minLength|maxLength|minItems|maxItems|uniqueItems|minProperties|maxProperties|propertyNames|";
function hasOnlyKeywords(schema, allowed) {
	return Object.keys(schema).every((key) => allowed.includes(`|${key}|`));
}
function hasNoCollisions(left, rightKeys) {
	return typeof left.$ref !== "string" && rightKeys.every((key) => !Object.hasOwn(left, key));
}
const lowerBoundKeywords = "|minimum|exclusiveMinimum|minLength|minItems|minProperties|";
const upperBoundKeywords = "|maximum|exclusiveMaximum|maxLength|maxItems|maxProperties|";
function mergeInlineCheck(left, right, rightKeys) {
	if (typeof left.$ref === "string") return void 0;
	const out = {
		...left,
		...right
	};
	for (const key of rightKeys) {
		if (!Object.hasOwn(left, key)) continue;
		const a = left[key];
		const b = right[key];
		if (typeof a !== "number" || typeof b !== "number") return void 0;
		if (lowerBoundKeywords.includes(`|${key}|`)) out[key] = Math.max(a, b);
		else if (upperBoundKeywords.includes(`|${key}|`)) out[key] = Math.min(a, b);
		else return void 0;
	}
	if (typeof out.minimum === "number" && typeof out.exclusiveMinimum === "number") delete out[out.exclusiveMinimum >= out.minimum ? "minimum" : "exclusiveMinimum"];
	if (typeof out.maximum === "number" && typeof out.exclusiveMaximum === "number") delete out[out.exclusiveMaximum <= out.maximum ? "maximum" : "exclusiveMaximum"];
	return out;
}
const promotableAnnotationKeywords = "|title|description|default|examples|readOnly|writeOnly|";
const inlineableAnnotatedCheckKeywords = inlineableCheckKeywords + promotableAnnotationKeywords;
function appendJsonSchema(left, right, inlineCheck) {
	if (Object.keys(left).length === 0) return right;
	const rightKeys = Object.keys(right);
	if (rightKeys.length === 0) return left;
	const leftType = left.type === "number" || left.type === "integer" ? left.type : void 0;
	const isNumberEncoding = isJsonSchemaNumberEncoding(left);
	if (leftType !== void 0 || isNumberEncoding) {
		const extracted = extractJsonSchemaNumberType(right);
		if (extracted.type !== void 0) {
			const type = leftType === "integer" || extracted.type === "integer" ? "integer" : "number";
			const base = {
				...left,
				type
			};
			if (isNumberEncoding) delete base.anyOf;
			const extractedKeys = Object.keys(extracted.schema);
			if (extractedKeys.length === 0) return base;
			return hasOnlyKeywords(extracted.schema, promotableAnnotationKeywords) && hasNoCollisions(base, extractedKeys) ? {
				...base,
				...extracted.schema
			} : appendJsonSchema(base, extracted.schema, inlineCheck);
		}
	}
	if (inlineCheck) {
		const merged = mergeInlineCheck(left, right, rightKeys);
		if (merged !== void 0) return merged;
	}
	const members = Array.isArray(right.allOf) && rightKeys.length === 1 ? right.allOf : [right];
	if (Array.isArray(left.allOf)) return {
		...left,
		allOf: [...left.allOf, ...members]
	};
	if (typeof left.$ref === "string") return { allOf: [left, ...members] };
	return {
		...left,
		allOf: members
	};
}
function isExact(exactness, seen = /* @__PURE__ */ new Set()) {
	if (typeof exactness === "boolean") return exactness;
	if (seen.has(exactness)) return true;
	seen.add(exactness);
	return exactness.every((dependency) => isExact(dependency, seen));
}
function isApproximateCheckOutput(output) {
	return Array.isArray(output);
}
function compileJsonSchema(representations, rootPaths, references, options) {
	const numberKeyPattern = `^(?:${FINITE_PATTERN}|Infinity|-Infinity|NaN)$`;
	const compiledDefinitions = /* @__PURE__ */ new Map();
	const definitionAliases = /* @__PURE__ */ new Map();
	const compiledRepresentations = /* @__PURE__ */ new WeakMap();
	const pendingOneOf = /* @__PURE__ */ new Map();
	const fallbackDefinitions = /* @__PURE__ */ new Map();
	const referenceKeys = Object.keys(references);
	for (const key of referenceKeys) compileDefinition(key, ["references", key]);
	const compiledSchemas = map(representations, (representation, index) => recur(representation, rootPaths[index], []));
	for (const { branches, schemas } of pendingOneOf.values()) if (!isExact(branches)) {
		for (const schema of schemas) if (Array.isArray(schema.oneOf)) {
			schema.anyOf = schema.oneOf;
			delete schema.oneOf;
		}
	}
	for (const key of referenceKeys) {
		const fallback = getIdentifierFallback(references[key]);
		if (fallback === void 0) continue;
		const schema = compiledDefinitions.get(key).schema;
		const candidates = fallbackDefinitions.get(fallback);
		const match = candidates?.find((candidate) => equals(compiledDefinitions.get(candidate).schema, schema));
		if (match === void 0) {
			if (candidates === void 0) fallbackDefinitions.set(fallback, [key]);
			else candidates.push(key);
		} else definitionAliases.set(key, match);
	}
	const schemas = map(compiledSchemas, finalizeJsonSchema);
	const definitions = {};
	for (const key of referenceKeys) if (!definitionAliases.has(key)) assignProperty(definitions, key, finalizeJsonSchema(compiledDefinitions.get(key).schema));
	return {
		dialect: "draft-2020-12",
		schemas,
		definitions
	};
	function registerPendingOneOf(schema) {
		if (Array.isArray(schema.oneOf)) pendingOneOf.get(schema.oneOf)?.schemas.push(schema);
		return schema;
	}
	function compileAnnotatedMember(member, path, dependencies) {
		const schema = recur(member.type, [...path, "type"], dependencies);
		const annotations = collectJsonSchemaAnnotations(member.annotations, options);
		return annotations === void 0 ? schema : registerPendingOneOf(appendJsonSchema(schema, annotations));
	}
	function compileDefinition(key, path) {
		if (!Object.hasOwn(references, key)) throw errorWithPath(`Invalid reference ${key}`, [...path, "$ref"]);
		const cached = compiledDefinitions.get(key);
		if (cached !== void 0) return cached;
		const result = {
			schema: {},
			dependencies: []
		};
		compiledDefinitions.set(key, result);
		result.schema = recur(references[key], ["references", key], result.dependencies);
		return result;
	}
	function finalizeJsonSchema(schema) {
		return rewriteRefs(schema, ($ref) => {
			const pointer = decodeUriFragment($ref);
			if (pointer === void 0) {
				if (/^#(?:\/|%2f)/i.test($ref)) throw new Error(`Invalid JSON Pointer URI fragment ${JSON.stringify($ref)}`);
				return $ref;
			}
			if (!pointer.startsWith("/$defs/")) return $ref;
			const separator = pointer.indexOf("/", 7);
			const canonical = definitionAliases.get(unescapeToken(pointer.slice(7, separator < 0 ? void 0 : separator)));
			if (canonical === void 0) return $ref;
			return $ref.replace(/^#(?:\/|%2f).*?(?:\/|%2f).*?(?=\/|%2f|$)/i, formatDefinitionReference(canonical));
		});
	}
	function getIdentifierFallback(representation) {
		if (representation._tag === "Reference") return void 0;
		const annotations = representation.checks.length === 0 ? representation.annotations : representation.checks[representation.checks.length - 1].annotations;
		return typeof annotations?.identifier !== "string" && typeof annotations?.["~identifier"] === "string" ? annotations[IDENTIFIER_FALLBACK_KEY] : void 0;
	}
	function compileCheck(check, type, path, dependencies) {
		const annotations = check.annotations;
		const callback = annotations?.toJsonSchema;
		if (callback !== void 0) {
			const result = callback({
				type,
				schemas: check.representation?.schemas?.map((schema, index) => recur(schema, [
					...path,
					"representation",
					"schemas",
					index
				], dependencies)) ?? []
			});
			const approximate = isApproximateCheckOutput(result);
			if (approximate) dependencies.push(false);
			const fragment = approximate ? result[0] : result;
			const ordinary = collectJsonSchemaAnnotations(annotations, options);
			const schema = ordinary === void 0 ? fragment : {
				...fragment,
				...ordinary
			};
			const allowed = ordinary === void 0 ? inlineableCheckKeywords : inlineableAnnotatedCheckKeywords;
			return [schema, check._tag === "Filter" && hasOnlyKeywords(schema, allowed) && (ordinary === void 0 || hasOnlyKeywords(ordinary, promotableAnnotationKeywords)) ? true : void 0];
		}
		if (check._tag === "Filter") {
			dependencies.push(false);
			return;
		}
		const schemas = check.checks.flatMap((child, index) => {
			const result = compileCheck(child, type, [
				...path,
				"checks",
				index
			], dependencies);
			return result === void 0 ? [] : [result[0]];
		});
		if (schemas.length === 0) return void 0;
		const ordinary = collectJsonSchemaAnnotations(annotations, options);
		const schema = { allOf: schemas };
		return [ordinary === void 0 ? schema : {
			...schema,
			...ordinary
		}];
	}
	function recur(representation, path, dependencies) {
		if (representation._tag === "Reference") {
			dependencies.push(compileDefinition(representation.$ref, path).dependencies);
			return { $ref: formatDefinitionReference(representation.$ref) };
		}
		const cached = compiledRepresentations.get(representation);
		if (cached !== void 0) {
			dependencies.push(cached.dependencies);
			return cached.schema;
		}
		const local = [];
		dependencies.push(local);
		let output = {
			...on(representation, path, local),
			...collectJsonSchemaAnnotations(representation.annotations, options)
		};
		if (representation._tag === "String" && representation.content !== void 0) {
			const content = representation.content;
			output.contentMediaType = content.mediaType;
			delete output.contentSchema;
			if (content.schema !== void 0) output.contentSchema = recur(content.schema, [
				...path,
				"content",
				"schema"
			], []);
		}
		for (let index = 0; index < representation.checks.length; index++) {
			const type = typeof output.type === "string" && isJsonSchemaType(output.type) ? output.type : void 0;
			const check = compileCheck(representation.checks[index], type, [
				...path,
				"checks",
				index
			], local);
			if (check !== void 0) output = appendJsonSchema(output, ...check);
		}
		compiledRepresentations.set(representation, {
			schema: output,
			dependencies: local
		});
		return registerPendingOneOf(output);
	}
	function on(representation, path, dependencies) {
		switch (representation._tag) {
			case "Any":
			case "Unknown": return {};
			case "ObjectKeyword": return { anyOf: [{ type: "object" }, { type: "array" }] };
			case "Void":
			case "Undefined":
			case "Null": return { type: "null" };
			case "BigInt": return {
				type: "string",
				allOf: [{ pattern: "^-?\\d+$" }]
			};
			case "Symbol": return {
				type: "string",
				allOf: [{ pattern: "^Symbol\\(([\\s\\S]*)\\)$" }]
			};
			case "UniqueSymbol": return globalThis.Symbol.keyFor(representation.symbol) === void 0 ? { not: {} } : {
				type: "string",
				enum: [globalThis.String(representation.symbol)]
			};
			case "Declaration":
				dependencies.push(false);
				return {};
			case "Suspend": return recur(representation.thunk, [...path, "thunk"], dependencies);
			case "Never": return { not: {} };
			case "String": return { type: "string" };
			case "Number": return { anyOf: [{ type: "number" }, {
				type: "string",
				enum: [
					"NaN",
					"Infinity",
					"-Infinity"
				]
			}] };
			case "Boolean": return { type: "boolean" };
			case "Literal": {
				const literal = representation.literal;
				return typeof literal === "bigint" ? {
					type: "string",
					enum: [globalThis.String(literal)]
				} : {
					type: typeof literal,
					enum: [literal]
				};
			}
			case "Enum": {
				const types = representation.enums.map(([title, literal]) => ({
					type: typeof literal,
					enum: [literal],
					title
				}));
				return types.length === 0 ? { not: {} } : { anyOf: types };
			}
			case "TemplateLiteral": {
				const { exact, pattern } = getTemplateLiteralPattern(representation.parts);
				if (!exact) dependencies.push(false);
				return {
					type: "string",
					pattern
				};
			}
			case "Arrays": {
				const out = { type: "array" };
				let minItems = representation.elements.length;
				const prefixItems = representation.elements.map((element, index) => {
					if (element.isOptional) minItems--;
					return compileAnnotatedMember(element, [
						...path,
						"elements",
						index
					], dependencies);
				});
				if (prefixItems.length > 0) {
					out.prefixItems = prefixItems;
					out.maxItems = representation.elements.length;
					if (minItems > 0) out.minItems = minItems;
				} else out.items = false;
				if (representation.rest.length === 1) {
					delete out.maxItems;
					const rest = recur(representation.rest[0], [
						...path,
						"rest",
						0
					], dependencies);
					if (Object.keys(rest).length > 0) out.items = rest;
					else delete out.items;
				} else if (representation.rest.length > 1) {
					delete out.maxItems;
					delete out.items;
					out.minItems = minItems + representation.rest.length - 1;
					dependencies.push(false);
				}
				return out;
			}
			case "Objects": return compileObjects(representation, path, dependencies);
			case "Union": {
				const branches = [];
				const types = representation.types.map((type, index) => recur(type, [
					...path,
					"types",
					index
				], branches));
				dependencies.push(branches);
				if (types.length === 0) return { not: {} };
				if (representation.options?.mode === "oneOf") {
					pendingOneOf.set(types, {
						branches,
						schemas: []
					});
					return { oneOf: types };
				}
				if (types.length > 1) {
					const compacted = compactEnums(types);
					if (compacted !== void 0) return compacted;
				}
				return { anyOf: types.flatMap((type) => Array.isArray(type.anyOf) && Object.keys(type).length === 1 ? type.anyOf : [type]) };
			}
		}
	}
	function compileObjects(representation, path, dependencies) {
		const { indexSignatures, propertySignatures } = representation;
		if (propertySignatures.length === 0 && indexSignatures.length === 0) return { not: { type: "null" } };
		const out = { type: "object" };
		const properties = {};
		const required = [];
		for (const [index, property] of propertySignatures.entries()) {
			const propertyPath = [
				...path,
				"propertySignatures",
				index
			];
			if (typeof property.name !== "string") throw errorWithPath("Objects property names must be strings", [...propertyPath, "name"]);
			assignProperty(properties, property.name, compileAnnotatedMember(property, propertyPath, dependencies));
			if (!property.isOptional) required.push(property.name);
		}
		if (propertySignatures.length > 0) out.properties = properties;
		if (required.length > 0) out.required = required;
		const indexes = indexSignatures.map((signature, index) => {
			const indexPath = [
				...path,
				"indexSignatures",
				index
			];
			const schema = recur(signature.type, [...indexPath, "type"], dependencies);
			const type = equals(schema, { not: {} }) ? false : schema;
			const patterns = getParameterPatterns(signature.parameter, [...indexPath, "parameter"], /* @__PURE__ */ new Set());
			if (patterns === void 0) dependencies.push(false);
			return {
				type,
				patterns
			};
		});
		const patternProperties = {};
		for (const { patterns, type } of indexes) for (const pattern of patterns ?? []) {
			const previous = patternProperties[pattern];
			assignProperty(patternProperties, pattern, previous === void 0 ? type : previous === false || type === false ? false : registerPendingOneOf(appendJsonSchema(previous, type)));
		}
		const hasPatternProperties = Object.keys(patternProperties).length > 0;
		if (hasPatternProperties) out.patternProperties = patternProperties;
		const additionalPropertySchemas = indexes.filter(({ patterns }) => patterns?.length === 0).map(({ type }) => type);
		const hasUnrepresentableIndexPattern = indexes.some(({ patterns }) => patterns === void 0);
		if (hasUnrepresentableIndexPattern && options?.onExcessProperty === "error") {
			const propertyNames = [];
			if (propertySignatures.length > 0) propertyNames.push({ enum: Object.keys(properties) });
			for (const [index, signature] of indexSignatures.entries()) propertyNames.push(getPropertyNameSchema(signature.parameter, [
				...path,
				"indexSignatures",
				index,
				"parameter"
			], dependencies, /* @__PURE__ */ new Set()));
			out.propertyNames = propertyNames.length === 1 ? propertyNames[0] : { anyOf: propertyNames };
			const values = indexes.map(({ type }) => type);
			out.additionalProperties = values.length === 1 ? values[0] : { anyOf: values };
			if (additionalPropertySchemas.length > 0) out.allOf = additionalPropertySchemas.map((type) => ({
				type: "object",
				additionalProperties: type
			}));
		} else if (additionalPropertySchemas.length === 0) out.additionalProperties = hasUnrepresentableIndexPattern || options?.onExcessProperty !== "error";
		else if (additionalPropertySchemas.length === 1 && propertySignatures.length === 0 && !hasPatternProperties) out.additionalProperties = additionalPropertySchemas[0];
		else out.allOf = additionalPropertySchemas.map((type) => ({
			type: "object",
			additionalProperties: type
		}));
		if (typeof out.additionalProperties === "object" && out.additionalProperties !== null && Object.keys(out.additionalProperties).length === 0) delete out.additionalProperties;
		return out;
	}
	function getPropertyNameSchema(parameter, path, dependencies, seenReferences) {
		switch (parameter._tag) {
			case "Number": return {
				type: "string",
				pattern: numberKeyPattern
			};
			case "Reference":
				if (seenReferences.has(parameter.$ref)) return { type: "string" };
				return getPropertyNameSchema(references[parameter.$ref], ["references", parameter.$ref], dependencies, new Set(seenReferences).add(parameter.$ref));
			case "Union": return { anyOf: parameter.types.map((type) => getPropertyNameSchema(type, path, dependencies, seenReferences)) };
			default: return recur(parameter, path, dependencies);
		}
	}
	function getParameterPatterns(parameter, path, seenReferences) {
		switch (parameter._tag) {
			case "Reference": {
				compileDefinition(parameter.$ref, path);
				if (seenReferences.has(parameter.$ref)) return void 0;
				const next = new Set(seenReferences).add(parameter.$ref);
				return getParameterPatterns(references[parameter.$ref], ["references", parameter.$ref], next);
			}
			case "String": {
				if (parameter.checks.length === 0) return [];
				if (parameter.checks.length !== 1 || parameter.checks[0]._tag !== "Filter" || parameter.checks[0].annotations?.toJsonSchema === void 0) return;
				const dependencies = [];
				const schema = recur(parameter, path, dependencies);
				if (!isExact(dependencies)) return void 0;
				return schema.type === "string" && typeof schema.pattern === "string" && hasOnlyKeywords(schema, "|type|pattern|title|description|default|examples|readOnly|writeOnly|") ? [schema.pattern] : void 0;
			}
			case "TemplateLiteral": {
				if (parameter.checks.length > 0) return void 0;
				const { exact, pattern } = getTemplateLiteralPattern(parameter.parts);
				return exact ? [pattern] : void 0;
			}
			case "Union": {
				if (parameter.types.length === 0 || parameter.checks.length > 0 || parameter.options?.mode === "oneOf") return;
				const patterns = [];
				for (let index = 0; index < parameter.types.length; index++) {
					const memberPatterns = getParameterPatterns(parameter.types[index], [
						...path,
						"types",
						index
					], seenReferences);
					if (memberPatterns === void 0) return void 0;
					if (memberPatterns.length === 0) return [];
					patterns.push(...memberPatterns);
				}
				return patterns;
			}
			case "Number": return parameter.checks.length === 0 ? [numberKeyPattern] : void 0;
			default: throw errorWithPath(`Invalid index signature parameter ${parameter._tag}`, path);
		}
	}
	function getTemplateLiteralPattern(parts) {
		const activeReferences = /* @__PURE__ */ new Set();
		let exact = true;
		return {
			pattern: `^${parts.map(getPartPattern).join("")}$`,
			exact
		};
		function getPartPattern(part) {
			if (part._tag !== "Reference" && part.checks.length > 0) exact = false;
			switch (part._tag) {
				case "Reference": {
					if (!Object.hasOwn(references, part.$ref)) throw errorWithPath(`Invalid reference ${part.$ref}`, []);
					if (activeReferences.has(part.$ref)) throw errorWithPath(`Invalid recursive TemplateLiteral part ${part.$ref}`, []);
					activeReferences.add(part.$ref);
					const pattern = getPartPattern(references[part.$ref]);
					activeReferences.delete(part.$ref);
					return pattern;
				}
				case "Literal": return getLiteralPattern(part.literal);
				case "Enum": return getAlternationPattern(part.enums.map(([_, value]) => getLiteralPattern(value)));
				case "String": return STRING_PATTERN;
				case "Number": return FINITE_PATTERN;
				case "BigInt": return "-?\\d+";
				case "TemplateLiteral": return part.parts.map(getPartPattern).join("");
				case "Union":
					if (part.types.length > 0 && part.options?.mode === "oneOf") exact = false;
					return getAlternationPattern(part.types.map(getPartPattern));
				default: throw errorWithPath(`Invalid TemplateLiteral part ${part._tag}`, []);
			}
		}
	}
}
function getLiteralPattern(value) {
	return escape(globalThis.String(value));
}
function getAlternationPattern(patterns) {
	return patterns.length === 0 ? "(?!)" : `(?:${patterns.join("|")})`;
}
function isJsonSchemaType(input) {
	return input === "string" || input === "number" || input === "boolean" || input === "array" || input === "object" || input === "null" || input === "integer";
}
function compactEnums(schemas) {
	let sharedType = void 0;
	const values = [];
	for (const schema of schemas) {
		if (Object.keys(schema).length !== 2 || schema.type === void 0 || !Array.isArray(schema.enum) || schema.enum.length === 0) return;
		if (sharedType === void 0) sharedType = schema.type;
		else if (schema.type !== sharedType) return void 0;
		for (const value of schema.enum) {
			if (values.includes(value)) return void 0;
			values.push(value);
		}
	}
	return {
		type: sharedType,
		enum: values
	};
}
/** @internal */
function toJsonSchemaDocument(document, options) {
	const output = compileJsonSchema([document.representation], [["representation"]], document.references, options);
	return {
		dialect: output.dialect,
		schema: output.schemas[0],
		definitions: output.definitions
	};
}
export { toJsonSchemaDocument };
