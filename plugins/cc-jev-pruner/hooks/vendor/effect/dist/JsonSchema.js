import { getSubschemaKind } from "./internal/jsonSchema.js";
import { assignProperty } from "./internal/record.js";
import { formatUriFragment, parseUriFragment } from "./JsonPointer.js";
import { isObject } from "./Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/JsonSchema.js
/**
* Helpers for normalizing and converting JSON Schema and OpenAPI schema
* documents. Supported inputs include JSON Schema Draft-07, Draft 2020-12,
* OpenAPI 3.0, and OpenAPI 3.1; conversions normalize through
* `Document<"draft-2020-12">` before emitting another dialect, including
* JSON Schema Draft-04. The module also defines document types, meta-schema
* constants, and OpenAPI component-key helpers.
*
* @stability stable
* @since 4.0.0
*/
/**
* Represents the `$schema` meta-schema URI for JSON Schema Draft-07.
*
* **When to use**
*
* Use when constructing a Draft-07 JSON Schema document and you need a stable
* value for the root `$schema` field.
*
* **Details**
*
* The exported value is the literal string
* `http://json-schema.org/draft-07/schema#`.
*
* @see {@link META_SCHEMA_URI_DRAFT_04} for the Draft-04 `$schema` URI
* @see {@link META_SCHEMA_URI_DRAFT_2020_12} for the Draft 2020-12 `$schema` URI
*
* @stability stable
* @category constants
* @since 4.0.0
*/
const META_SCHEMA_URI_DRAFT_07 = "http://json-schema.org/draft-07/schema#";
/**
* Represents the `$schema` meta-schema URI for JSON Schema Draft 2020-12.
*
* **When to use**
*
* Use when you need to populate the `$schema` field while emitting a JSON
* Schema document that should declare JSON Schema Draft 2020-12.
*
* **Details**
*
* The exported value is the literal string
* `https://json-schema.org/draft/2020-12/schema`.
*
* @see {@link META_SCHEMA_URI_DRAFT_07} for the Draft-07 `$schema` URI
*
* @stability stable
* @category constants
* @since 4.0.0
*/
const META_SCHEMA_URI_DRAFT_2020_12 = "https://json-schema.org/draft/2020-12/schema";
function isMetaSchemaUri(value, uri) {
	return value === uri || value === (uri.endsWith("#") ? uri.slice(0, -1) : `${uri}#`);
}
/**
* Converts a `Document<"draft-2020-12">` to a `Document<"draft-07">`.
*
* **When to use**
*
* Use when you need to output a canonical JSON Schema document in Draft-07
* format.
*
* **Details**
*
* This rewrites `#/$defs/...` refs to `#/definitions/...`, converts
* Draft-2020-12 tuple syntax (`prefixItems` plus `items`) to Draft-07 form
* (`items` as array plus `additionalItems`), merges `dependentRequired` and
* `dependentSchemas` into `dependencies`, and converts both the root schema
* and all definitions. Local JSON Pointer refs are relocated when structural
* keywords move.
*
* **Gotchas**
*
* Unknown and custom keywords are copied as opaque values. Known keywords
* that Draft-07 cannot represent cause the conversion to throw
* instead of being dropped. These include dynamic references,
* `unevaluatedProperties`, `unevaluatedItems`, and non-default `minContains`
* or `maxContains` constraints. Conversion also throws when an opaque
* Draft-2020-12 keyword would collide with an active Draft-07 keyword, or when
* `$id` and `$anchor` occur together because Draft-07 cannot preserve both identifiers.
*
* **Example** (Converting to Draft-07)
*
* ```ts import.meta.vitest
* import { JsonSchema } from "effect"
*
* const doc = JsonSchema.fromSchemaDraft2020_12({
*   type: "array",
*   prefixItems: [{ type: "string" }, { type: "number" }],
*   items: { type: "boolean" }
* })
*
* const draft07 = JsonSchema.toDocumentDraft07(doc)
* draft07.dialect // => "draft-07"
* draft07.schema.items // => [{ type: "string" }, { type: "number" }]
* draft07.schema.additionalItems // => { type: "boolean" }
* ```
*
* @see {@link fromSchemaDraft07}
* @see {@link toDocumentDraft04} for converting to Draft-04
* @see {@link toMultiDocumentOpenApi3_1}
* @stability stable
* @category encoding
* @since 4.0.0
*/
function toDocumentDraft07(document) {
	return toDocumentDraft07WithDefinitionsPath(document);
}
/**
* Converts to Draft-07 with definitions located at `definitionsPath`, such as
* `["components", "schemas"]` after {@link toMultiDocumentComponents}, so
* references into them stay in place. Defaults to `$defs` → `definitions`.
*
* @internal
*/
function toDocumentDraft07WithDefinitionsPath(document, definitionsPath) {
	return {
		dialect: "draft-07",
		...convertDocument(document, draft07Adapter, void 0, definitionsPath)
	};
}
function transformSchema(node, transform) {
	return walk(node, false, true);
	function walk(node, inheritedResource, isRoot = false) {
		if (!isObject(node)) return node;
		const inEmbeddedResource = inheritedResource || !isRoot && createsResource(node.$id);
		const out = {};
		for (const key of Object.keys(node)) {
			const value = node[key];
			let transformed = value;
			switch (getSubschemaKind(key)) {
				case "map":
					transformed = mapObject(value, (value) => walk(value, inEmbeddedResource)) ?? value;
					break;
				case "array":
					transformed = Array.isArray(value) ? value.map((value) => walk(value, inEmbeddedResource)) : value;
					break;
				case "schema": transformed = walk(value, inEmbeddedResource);
			}
			assignProperty(out, key, transformed);
		}
		transform(out, inEmbeddedResource);
		return out;
	}
}
/** @internal */
function rewriteRefs(schema, rewrite) {
	return transformSchema(schema, (schema) => {
		rewriteSchemaRef(schema, rewrite);
	});
}
function rewriteSchemaRef(schema, rewrite) {
	if (typeof schema.$ref === "string") assignProperty(schema, "$ref", rewrite(schema.$ref, "$ref"));
	if (typeof schema.$dynamicRef === "string") assignProperty(schema, "$dynamicRef", rewrite(schema.$dynamicRef, "$dynamicRef"));
}
function mapObject(value, f) {
	if (!isObject(value)) return void 0;
	const out = {};
	for (const key of Object.keys(value)) assignProperty(out, key, f(value[key], key));
	return out;
}
function runConverter(adapter, options, use) {
	const locations = /* @__PURE__ */ new Map();
	const references = [];
	let rootUri = ROOT_URI;
	function convert(root, sourcePath = [], targetPath = []) {
		if (sourcePath.length === 0 && options?.trackIds) rootUri = resolveResourceUri(isObject(root) ? getResourceId(root) : void 0, ROOT_URI) ?? ROOT_URI;
		return loop(root, sourcePath, targetPath, {
			sourceRoot: [],
			targetRoot: [],
			uri: rootUri
		});
	}
	function finish() {
		for (const [out, value, sourceResource] of references) {
			let reference = value;
			const resolved = resolveUrl(value, sourceResource);
			if (resolved !== void 0) {
				const sourcePointer = parseUriFragment(resolved.hash);
				resolved.hash = "";
				if (sourcePointer !== void 0) {
					const targetPath = locations.get(locationKey(resolved.href, sourcePointer));
					if (targetPath !== void 0) reference = relocateReference(value, targetPath);
				}
			}
			assignProperty(out, "$ref", reference);
		}
	}
	const out = use(convert);
	finish();
	return out;
	function loop(node, sourcePath, targetPath, resourceScope) {
		if (typeof node === "boolean") {
			recordLocations(sourcePath, targetPath, resourceScope);
			return options?.booleanAdapter?.(node) ?? node;
		}
		if (!isObject(node)) return node;
		let currentResourceScope = resourceScope;
		const id = getResourceId(node);
		if (sourcePath.length > 0 && options?.trackIds && createsResource(id)) {
			const uri = resolveResourceUri(id, resourceScope.uri);
			if (uri !== void 0) currentResourceScope = {
				parent: resourceScope,
				sourceRoot: sourcePath,
				targetRoot: targetPath,
				uri
			};
		}
		recordLocations(sourcePath, targetPath, currentResourceScope);
		const currentResource = currentResourceScope.uri;
		return adapter(node, {
			isDocumentRoot: sourcePath.length === 0,
			schema(value, sourceKey, targetKey = sourceKey) {
				return loop(value, [...sourcePath, sourceKey], [...targetPath, targetKey], currentResourceScope);
			},
			schemaAt(value, sourceSuffix, targetSuffix) {
				return loop(value, [...sourcePath, ...sourceSuffix], [...targetPath, ...targetSuffix], currentResourceScope);
			},
			schemaArray(value, sourceKey, targetKey = sourceKey) {
				return Array.isArray(value) ? value.map((item, index) => loop(item, [
					...sourcePath,
					sourceKey,
					String(index)
				], [
					...targetPath,
					targetKey,
					String(index)
				], currentResourceScope)) : value;
			},
			schemaMap(value, sourceKey, targetKey = sourceKey) {
				if (!isObject(value)) return value;
				return mapObject(value, (item, key) => loop(item, [
					...sourcePath,
					sourceKey,
					key
				], [
					...targetPath,
					targetKey,
					key
				], currentResourceScope));
			},
			reference(out, value) {
				if (typeof value === "string") references.push([
					out,
					value,
					currentResource
				]);
				else assignProperty(out, "$ref", value);
			}
		});
	}
	function getResourceId(schema) {
		return options?.ignoreRefSiblings === true && typeof schema.$ref === "string" ? void 0 : schema.$id;
	}
	function recordLocations(sourcePath, targetPath, scope) {
		if (scope.parent !== void 0) recordLocations(sourcePath, targetPath, scope.parent);
		locations.set(locationKey(scope.uri, sourcePath.slice(scope.sourceRoot.length)), targetPath.slice(scope.targetRoot.length));
	}
}
const ROOT_URI = "https://effect.invalid/.json-schema/";
function resolveUrl(value, base) {
	return URL.canParse(value, base) ? new URL(value, base) : void 0;
}
function resolveResourceUri(value, base) {
	if (typeof value !== "string") return void 0;
	const url = resolveUrl(value, base);
	if (url === void 0) return void 0;
	url.hash = "";
	return url.href;
}
function relocateReference(reference, targetPath) {
	const index = reference.indexOf("#");
	if (index === -1 && targetPath.length === 0) return reference;
	return `${index === -1 ? reference : reference.slice(0, index)}${formatUriFragment(targetPath)}`;
}
function locationKey(resource, pointer) {
	return `${resource}\u0000${JSON.stringify(pointer)}`;
}
function createsResource(id) {
	return typeof id === "string" && id.length > 0 && id[0] !== "#";
}
function convertDocument(document, adapter, options, definitionsPath) {
	return runConverter(adapter, {
		...options,
		trackIds: true
	}, (convert) => ({
		schema: convert(document.schema),
		definitions: mapObject(document.definitions, (definition, key) => convert(definition, [...definitionsPath ?? ["$defs"], key], [...definitionsPath ?? ["definitions"], key]))
	}));
}
const SCHEMA_MAP_KEYWORDS = /*#__PURE__*/ new Set(["properties", "patternProperties"]);
const SCHEMA_ARRAY_KEYWORDS = /*#__PURE__*/ new Set([
	"allOf",
	"anyOf",
	"oneOf"
]);
const JSON_SCHEMA_SINGLE_KEYWORDS = /*#__PURE__*/ new Set([
	"not",
	"additionalProperties",
	"propertyNames",
	"contains",
	"if",
	"then",
	"else",
	"contentSchema"
]);
function convertSubschemaKeyword(out, key, value, context, singleKeywords, mapKeywords = SCHEMA_MAP_KEYWORDS) {
	let converted;
	if (mapKeywords.has(key)) converted = context.schemaMap(value, key);
	else if (SCHEMA_ARRAY_KEYWORDS.has(key)) converted = context.schemaArray(value, key);
	else if (singleKeywords.has(key)) converted = context.schema(value, key);
	else return false;
	assignProperty(out, key, converted);
	return true;
}
const PRE_2020_TO_2020_COLLISIONS = [
	"$anchor",
	"$defs",
	"$dynamicAnchor",
	"$dynamicRef",
	"$vocabulary",
	"contentSchema",
	"dependentRequired",
	"dependentSchemas",
	"maxContains",
	"minContains",
	"prefixItems",
	"unevaluatedItems",
	"unevaluatedProperties"
];
[...PRE_2020_TO_2020_COLLISIONS];
[...PRE_2020_TO_2020_COLLISIONS];
const ANCHOR_REGEXP = /^[A-Za-z_][-A-Za-z0-9._]*$/;
const LEGACY_ID_FRAGMENT_REGEXP = /^[A-Za-z][-A-Za-z0-9._:]*$/;
function unsupported(keyword, dialect, details) {
	throw new Error(`Cannot convert JSON Schema keyword "${keyword}" to ${dialect}: ${details}`);
}
function rejectKeywordCollisions(source, keywords, targetDialect, sourceDialect) {
	for (const keyword of keywords) if (Object.hasOwn(source, keyword)) unsupported(keyword, targetDialect, `it is not active in ${sourceDialect} but would become active in the target`);
}
const DRAFT_07_TARGET_COLLISIONS = [
	"additionalItems",
	"definitions",
	"dependencies"
];
function convertMetaSchemaKeyword(out, value, context, targetUri, targetDialect) {
	if (context.isDocumentRoot) assignProperty(out, "$schema", isMetaSchemaUri(value, "https://json-schema.org/draft/2020-12/schema") ? targetUri : value);
	else if (!isMetaSchemaUri(value, "https://json-schema.org/draft/2020-12/schema")) unsupported("$schema", targetDialect, "an embedded resource cannot declare a different dialect");
}
function draft07Adapter(source, context) {
	rejectKeywordCollisions(source, DRAFT_07_TARGET_COLLISIONS, "Draft-07", "Draft 2020-12");
	const out = {};
	let reference = void 0;
	let prefixItems = void 0;
	let items = void 0;
	for (const key of Object.keys(source)) {
		const value = source[key];
		if (convertSubschemaKeyword(out, key, value, context, JSON_SCHEMA_SINGLE_KEYWORDS)) continue;
		switch (key) {
			case "$ref":
				reference = value;
				break;
			case "$schema":
				convertMetaSchemaKeyword(out, value, context, META_SCHEMA_URI_DRAFT_07, "Draft-07");
				break;
			case "$id":
			case "$anchor": break;
			case "$defs":
				assignProperty(out, "definitions", context.schemaMap(value, key, "definitions"));
				break;
			case "prefixItems":
				prefixItems = value;
				break;
			case "items":
				items = value;
				break;
			case "dependentRequired":
			case "dependentSchemas":
			case "minContains":
			case "maxContains": break;
			case "$dynamicRef":
			case "$dynamicAnchor":
			case "$vocabulary":
			case "unevaluatedProperties":
			case "unevaluatedItems": unsupported(key, "Draft-07", "the target dialect has no equivalent");
			case "required":
			case "enum":
				if (Array.isArray(value) && value.length === 0) break;
				assignProperty(out, key, value);
				break;
			default: assignProperty(out, key, value);
		}
	}
	convertTuple(out, prefixItems, items, context);
	if (Object.hasOwn(source, "contains")) {
		const minContains = source.minContains;
		const maxContains = source.maxContains;
		if (minContains !== void 0 && minContains !== 1 || maxContains !== void 0) unsupported("minContains/maxContains", "Draft-07", "contains cardinality cannot be represented");
		if (Object.hasOwn(source, "minContains")) assignProperty(out, "minContains", minContains);
	} else {
		if (Object.hasOwn(source, "minContains")) assignProperty(out, "minContains", source.minContains);
		if (Object.hasOwn(source, "maxContains")) assignProperty(out, "maxContains", source.maxContains);
	}
	convertDependencies(source, out, context, "draft-07");
	convertLegacyId(source, out, "$id", "Draft-07");
	if (Array.isArray(source.enum) && source.enum.length === 0) appendAllOf(out, { not: {} });
	convertReference(out, reference, context);
	return out;
}
function convertTuple(out, prefixItems, items, context) {
	if (prefixItems === void 0) {
		if (items !== void 0) assignProperty(out, "items", context.schema(items, "items"));
		return;
	}
	assignProperty(out, "items", context.schemaArray(prefixItems, "prefixItems", "items"));
	if (items !== void 0) assignProperty(out, "additionalItems", context.schema(items, "items", "additionalItems"));
}
function convertReference(out, reference, context) {
	if (reference === void 0) return;
	if (typeof reference === "string" && Object.keys(out).length > 0) {
		const referenceSchema = {};
		context.reference(referenceSchema, reference);
		appendAllOf(out, referenceSchema);
	} else context.reference(out, reference);
}
function convertDependencies(source, out, context, targetDialect) {
	const dependentRequired = isObject(source.dependentRequired) ? source.dependentRequired : void 0;
	const dependentSchemas = isObject(source.dependentSchemas) ? source.dependentSchemas : void 0;
	if (dependentRequired === void 0 && dependentSchemas === void 0) return;
	const dependencies = {};
	const keys = /* @__PURE__ */ new Set([...Object.keys(dependentRequired ?? {}), ...Object.keys(dependentSchemas ?? {})]);
	for (const key of keys) {
		const required = dependentRequired?.[key];
		const dependency = dependentSchemas?.[key];
		const omitRequired = targetDialect === "draft-04" && Array.isArray(required) && required.length === 0;
		if (dependency === void 0) {
			if (!omitRequired) assignProperty(dependencies, key, required);
		} else if (required === void 0 || omitRequired) assignProperty(dependencies, key, context.schemaAt(dependency, ["dependentSchemas", key], ["dependencies", key]));
		else assignProperty(dependencies, key, { allOf: [context.schemaAt(dependency, ["dependentSchemas", key], [
			"dependencies",
			key,
			"allOf",
			"0"
		]), { required }] });
	}
	if (Object.keys(dependencies).length > 0) assignProperty(out, "dependencies", dependencies);
}
function appendAllOf(out, schema) {
	if (Array.isArray(out.allOf)) out.allOf.push(schema);
	else assignProperty(out, "allOf", [schema]);
}
function convertLegacyId(source, out, targetKey, dialect) {
	const id = source.$id;
	const anchor = source.$anchor;
	if (anchor === void 0) {
		if (id !== void 0) assignProperty(out, targetKey, id);
		return;
	}
	if (typeof anchor !== "string" || !ANCHOR_REGEXP.test(anchor)) unsupported("$anchor", dialect, "the anchor is not valid");
	if (!LEGACY_ID_FRAGMENT_REGEXP.test(anchor)) unsupported("$anchor", dialect, "the anchor cannot be represented as a plain-name fragment identifier");
	if (id === void 0) assignProperty(out, targetKey, `#${anchor}`);
	else unsupported("$anchor", dialect, "it cannot be combined with the schema $id");
}
export { META_SCHEMA_URI_DRAFT_07, META_SCHEMA_URI_DRAFT_2020_12, rewriteRefs, toDocumentDraft07, toDocumentDraft07WithDefinitionsPath };
