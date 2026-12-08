import "./internal/core.js";
import { die } from "./Cause.js";
import { fail, flatMapEager, runSyncExit, succeed } from "./Effect.js";
import { isFailure, isSuccess } from "./Exit.js";
import { effectIsExit } from "./internal/effect.js";
import { getSchemaIssueOrThrow } from "./internal/schema/cause.js";
import { compilerAdaptersEnabled, invalid, resolve } from "./internal/schema/compilerRegistry.js";
import { isSameExit, missing } from "./internal/schema/parser.js";
import { none, some } from "./Option.js";
import { fail as fail$1, succeed as succeed$1 } from "./Result.js";
import { defaultParseOptions, flip, getConstructorDescriptor, toType } from "./SchemaAST.js";
import { InvalidValue } from "./SchemaIssue.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/SchemaParser.js
/**
* Runs schemas against real values.
*
* Schema parsers construct values from schema input, check whether a value
* matches a schema, decode encoded input, and encode decoded values back to
* their external form. This module exposes those operations through several
* result styles, including `Effect`, `Promise`, `Exit`, `Option`, `Result`, and
* synchronous functions that throw. It also contains the lower-level runner that
* walks a schema AST and reports schema failures as `SchemaIssue.Issue` values.
*
* @stability stable
* @since 4.0.0
*/
/**
* Creates an effectful maker for the schema's decoded type side.
*
* **When to use**
*
* Use to construct decoded schema values in `Effect` while preserving
* construction failures as `SchemaIssue.Issue` values in the error channel.
*
* **Details**
*
* The returned function accepts constructor input, applies constructor defaults,
* runs type-side validation unless checks are disabled, and fails with a
* `SchemaIssue.Issue` when construction fails.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeEffect(schema) {
	const ast = schema.ast;
	let entry;
	return (input, options) => constructEffect(entry ??= resolve(toType(ast)), input, constructorParseOptions(options));
}
/**
* Creates a synchronous maker that returns `Option.some` with the constructed
* value on success, or `Option.none` when construction fails with schema issues.
*
* **When to use**
*
* Use when you need to validate schema constructor input and only care whether
* construction succeeds, without exposing `SchemaIssue.Issue` details.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `Option.none`.
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeOption(schema) {
	const parser = makeEffect(schema);
	return (input, options) => exitToOption(runSyncExit(parser(input, options)));
}
/**
* Creates a synchronous maker for the schema's decoded type side.
*
* **When to use**
*
* Use to construct decoded schema values synchronously when invalid input
* should throw an `Error` whose cause is `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function constructs a value from constructor input and throws an
* `Error` with the `SchemaIssue.Issue` in its `cause` when construction fails.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`,
* instead of being converted to a schema validation error.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function make(schema) {
	return makeConstructorSync(toType(schema.ast));
}
/**
* Creates a type guard that checks whether an input satisfies the schema's decoded
* type side.
*
* **When to use**
*
* Use to build a type guard for checking the decoded side of a schema without
* exposing issue details.
*
* **Details**
*
* The guard returns `true` on successful validation and `false` when validation
* fails only with schema issues, without exposing issue details.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `false`. Causes
* that contain defects, interruptions, or asynchronous work at this synchronous
* boundary throw an `Error` whose cause is the underlying `Cause`.
*
* @stability stable
* @category guards
* @since 3.10.0
*/
function is(schema) {
	return _is(schema.ast);
}
function makeIs(ast) {
	if (!compilerAdaptersEnabled) {
		const parser = asExit(run(ast));
		return (input) => {
			const exit = parser(input, defaultParseOptions);
			if (isSuccess(exit)) return true;
			getSchemaIssueOrThrow(exit.cause, "Type guard adapter can only return false for schema issues");
			return false;
		};
	}
	const entry = resolve(ast);
	const guard = entry.is;
	if (guard !== void 0) return (input) => {
		try {
			return guard(input, defaultParseOptions);
		} catch (error) {
			getSchemaIssueOrThrow(die(error), "Type guard adapter can only return false for schema issues");
			return false;
		}
	};
	const parser = entry.parser;
	return (input) => {
		const exit = runSyncExit(parserResult(parser(input, defaultParseOptions), input));
		if (isSuccess(exit)) return true;
		getSchemaIssueOrThrow(exit.cause, "Type guard adapter can only return false for schema issues");
		return false;
	};
}
/** @internal */
function _is(ast) {
	const typeAST = toType(ast);
	let guard = (input) => {
		guard = makeIs(typeAST);
		return guard(input);
	};
	return (input) => {
		return guard(input);
	};
}
/** @internal */
function _issue(ast) {
	const parser = run(ast);
	return (input, options) => {
		const exit = runSyncExit(parser(input, options));
		if (isSuccess(exit)) return;
		return getSchemaIssueOrThrow(exit.cause, "Issue adapter can only return schema issues");
	};
}
/**
* Asserts that an input satisfies the schema's decoded type side.
*
* **When to use**
*
* Use to assert that an input satisfies the decoded side of a schema when schema
* validation failures should throw an `Error` whose cause is `SchemaIssue.Issue`.
*
* **Details**
*
* The assertion returns normally when validation succeeds. When the input does
* not satisfy the schema with a schema-only failure, it throws an `Error` with
* the `SchemaIssue.Issue` in its `cause`.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`,
* instead of being converted to a schema validation error.
*
* @stability stable
* @category guards
* @since 4.0.0
*/
function asserts(schema, input) {
	const ast = toType(schema.ast);
	const result = resolve(ast).parser(input, defaultParseOptions);
	const exit = runSyncExit(parserResult(result, input));
	if (isFailure(exit)) {
		const issue = getSchemaIssueOrThrow(exit.cause, "Assertion adapter can only throw schema issues");
		throw new Error("Schema validation failed", { cause: issue });
	}
}
/**
* Creates an effectful decoder for `unknown` input.
*
* **When to use**
*
* Use when you need to decode untyped boundary input in an `Effect` whose
* failure channel is `SchemaIssue.Issue`, while preserving transformations
* and service requirements.
*
* **Details**
*
* The returned function succeeds with the schema's decoded `Type` or fails with a
* `SchemaIssue.Issue`. Decoding service requirements are preserved in the returned
* `Effect`. Parse options may be provided when creating the decoder and overridden
* when applying it.
*
* @see {@link decodeEffect} for input already typed as the schema's `Encoded` type
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownEffect(schema, options) {
	return withParseOptions(run(schema.ast), options);
}
/**
* Creates an effectful decoder for input already typed as the schema's `Encoded`
* type.
*
* **When to use**
*
* Use when you already have input typed as the schema's `Encoded` type and
* need an `Effect` whose failure channel is `SchemaIssue.Issue`, while
* preserving decoding service requirements.
*
* **Details**
*
* The returned function succeeds with the decoded `Type` or fails with a
* `SchemaIssue.Issue`, preserving any decoding service requirements in the
* returned `Effect`.
*
* @see {@link decodeUnknownEffect} for untyped boundary input
* @see {@link encodeEffect} for the opposite direction
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decodeEffect = decodeUnknownEffect;
/**
* Creates a synchronous decoder for `unknown` input that reports failure safely
* as an `Exit`.
*
* **When to use**
*
* Use when you need to decode unknown input synchronously into an `Exit` whose
* failure contains `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function produces `Exit.Success` with the decoded `Type`.
* Schema issues are represented by an `Exit.Failure` cause containing a
* `SchemaIssue.Issue`.
*
* **Gotchas**
*
* Because this adapter runs synchronously, async decoding work can produce an
* `Exit.Failure` with a defect cause. When the cause contains both schema
* issues and non-schema reasons, all reasons remain in the returned `Cause`.
*
* @see {@link decodeExit} for input already typed as the schema's `Encoded` type
* @see {@link decodeUnknownEffect} for preserving decoding services and failures in `Effect`
* @see {@link decodeUnknownResult} for returning schema issues as data
* @see {@link decodeUnknownSync} for throwing on decoding failure
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownExit(schema, options) {
	return asExit(decodeUnknownEffect(schema, options));
}
/** @internal */
function decodeUnknownOption(schema, options) {
	return asOption(decodeUnknownEffect(schema, options));
}
/** @internal */
const decodeOption = decodeUnknownOption;
/**
* Creates a decoder for `unknown` input that reports failure safely as a
* `Result`.
*
* **When to use**
*
* Use when decoding untyped boundary input and you want `SchemaIssue.Issue`
* failures returned as data in a `Result`.
*
* **Details**
*
* The returned function produces `Result.succeed` with the decoded `Type` on
* success or `Result.fail` with a `SchemaIssue.Issue` on decoding failure.
*
* **Gotchas**
*
* This adapter runs synchronously. Causes made entirely of schema issues become
* `Result.fail`, but causes that contain defects, interruptions, or asynchronous
* work at this synchronous boundary throw instead.
*
* @see {@link decodeResult} for input already typed as the schema's `Encoded` type
* @see {@link decodeUnknownEffect} for effectful or service-requiring decoding
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownResult(schema, options) {
	return asResult(decodeUnknownEffect(schema, options));
}
/**
* Creates a synchronous decoder for `unknown` input.
*
* **When to use**
*
* Use to decode untrusted or dynamically typed input at a synchronous boundary
* where invalid data should throw an `Error` whose cause is `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function returns the decoded `Type` on success and throws an
* `Error` with the `SchemaIssue.Issue` in its `cause` on decoding failure.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`,
* instead of being converted to a schema validation error.
*
* @see {@link decodeSync} for input already typed as the schema's `Encoded` type
* @see {@link decodeUnknownEffect} for preserving decoding failures in `Effect`
* @see {@link decodeUnknownResult} for returning schema issues as data
*
* @stability stable
* @category decoding
* @since 3.10.0
*/
function decodeUnknownSync(schema, options) {
	return compilerAdaptersEnabled ? makeSync(schema.ast, options) : asSync(decodeUnknownEffect(schema, options));
}
/**
* Creates a synchronous decoder for input already typed as the schema's `Encoded`
* type.
*
* **When to use**
*
* Use to decode values already typed as the schema's `Encoded` input when
* decoding failure should throw an `Error` whose cause is `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function returns the decoded `Type` on success and throws an
* `Error` with the `SchemaIssue.Issue` in its `cause` on decoding failure.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`,
* instead of being converted to a schema validation error.
*
* @see {@link decodeUnknownSync} for untrusted or dynamically typed input
* @see {@link decodeResult} for returning schema issues as data
* @see {@link decodeEffect} for preserving decoding failures in `Effect`
*
* @stability stable
* @category decoding
* @since 3.10.0
*/
const decodeSync = decodeUnknownSync;
/**
* Creates an effectful encoder for `unknown` input.
*
* **When to use**
*
* Use when you need to encode untyped boundary input in an `Effect` whose
* failure channel is `SchemaIssue.Issue`, while preserving service
* requirements.
*
* **Details**
*
* The returned function succeeds with the schema's `Encoded` value or fails with a
* `SchemaIssue.Issue`. Encoding service requirements are preserved in the returned
* `Effect`. Parse options may be provided when creating the encoder and overridden
* when applying it.
*
* @see {@link encodeEffect} for the typed-input variant when the value is already typed as the schema's decoded `Type`
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownEffect(schema, options) {
	return withParseOptions(run(flip(schema.ast)), options);
}
/**
* Creates an effectful encoder for input already typed as the schema's decoded
* `Type`.
*
* **When to use**
*
* Use when you need to encode values already typed as the schema's decoded
* `Type` in an `Effect` whose failure channel is `SchemaIssue.Issue`, while
* preserving service requirements.
*
* **Details**
*
* The returned function succeeds with the schema's `Encoded` value or fails with a
* `SchemaIssue.Issue`, preserving any encoding service requirements in the
* returned `Effect`.
*
* @see {@link encodeUnknownEffect} for encoding unknown input before the value is statically typed as the schema's `Type`
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const encodeEffect = encodeUnknownEffect;
/**
* Creates a synchronous encoder for `unknown` input that reports failure safely
* as an `Exit`.
*
* **When to use**
*
* Use when you need synchronous encoding of unknown input into an `Exit` whose
* failure contains `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function produces `Exit.Success` with the schema's `Encoded` value
* or `Exit.Failure` with a `SchemaIssue.Issue`.
*
* **Gotchas**
*
* Because this adapter runs synchronously, async encoding work can produce an
* `Exit.Failure` with a defect cause. When the cause contains both schema
* issues and non-schema reasons, all reasons remain in the returned `Cause`.
*
* @see {@link encodeExit} for input already typed as the schema's decoded `Type`
* @see {@link encodeUnknownEffect} for effectful encoding that preserves service requirements
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownExit(schema, options) {
	return asExit(encodeUnknownEffect(schema, options));
}
/** @internal */
function encodeUnknownOption(schema, options) {
	return asOption(encodeUnknownEffect(schema, options));
}
/** @internal */
const encodeOption = encodeUnknownOption;
/**
* Creates an encoder for `unknown` input that reports failure safely as a
* `Result`.
*
* **When to use**
*
* Use when encoding values from an unknown or dynamically typed boundary
* synchronously, and you want `SchemaIssue.Issue` failures returned as `Result`
* data.
*
* **Details**
*
* The returned function produces `Result.succeed` with the schema's `Encoded`
* value on success or `Result.fail` with a `SchemaIssue.Issue` on encoding
* failure.
*
* **Gotchas**
*
* This adapter runs synchronously. Causes made entirely of schema issues become
* `Result.fail`, but causes that contain defects, interruptions, or asynchronous
* work at this synchronous boundary throw instead.
*
* @see {@link encodeResult} for input already typed as the schema's decoded `Type`
* @see {@link encodeUnknownEffect} for effectful encoding, including schemas with encoding service requirements
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownResult(schema, options) {
	return asResult(encodeUnknownEffect(schema, options));
}
/**
* Creates a synchronous encoder for `unknown` input.
*
* **When to use**
*
* Use when you need to encode values from untyped input in synchronous code and
* want encoding failures to throw an `Error` whose cause is `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function returns the schema's `Encoded` value on success and throws
* an `Error` with the `SchemaIssue.Issue` in its `cause` on encoding failure.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`,
* instead of being converted to a schema validation error.
*
* @see {@link encodeSync} for input already typed as the schema's decoded `Type`
* @see {@link encodeUnknownEffect} for effectful encoding that preserves service requirements
*
* @stability stable
* @category encoding
* @since 3.10.0
*/
function encodeUnknownSync(schema, options) {
	return compilerAdaptersEnabled ? makeSync(flip(schema.ast), options) : asSync(encodeUnknownEffect(schema, options));
}
/**
* Creates a synchronous encoder for input already typed as the schema's decoded
* `Type`.
*
* **When to use**
*
* Use to encode already typed schema values synchronously when encoding failure
* should throw an `Error` whose cause is `SchemaIssue.Issue`.
*
* **Details**
*
* The returned function returns the schema's `Encoded` value on success and throws
* an `Error` with the `SchemaIssue.Issue` in its `cause` on encoding failure.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or asynchronous work at this
* synchronous boundary throw an `Error` whose cause is the underlying `Cause`,
* instead of being converted to a schema validation error.
*
* @see {@link encodeUnknownSync} for unknown input with the same throwing boundary
* @see {@link encodeResult} for returning schema issues as data
* @see {@link encodeEffect} for effectful encoding that preserves service requirements
*
* @stability stable
* @category encoding
* @since 3.10.0
*/
const encodeSync = encodeUnknownSync;
function withParseOptions(parse, options) {
	return options === void 0 ? parse : (input, overrides) => parse(input, overrides ? {
		...options,
		...overrides
	} : options);
}
const getValue = (value) => {
	if (value === missing) return fail(new InvalidValue());
	return succeed(value);
};
/** @internal */
function run(ast) {
	return runWithCompiler(normalCompiler, ast);
}
function parserResult(result, input) {
	if (isSameExit(result)) return succeed(input);
	if (!effectIsExit(result)) return flatMapEager(result, getValue);
	return result["~effect/Effect/args"] === missing ? getValue(missing) : result;
}
function runWithCompiler(compiler, ast) {
	let parser;
	return (input, options) => {
		return parserResult((parser ??= compiler(ast))(input, options ?? defaultParseOptions), input);
	};
}
function asExit(parser) {
	return (input, options) => runSyncExit(parser(input, options));
}
/** @internal */
function asOption(parser) {
	const parserExit = asExit(parser);
	return (input, options) => {
		const exit = parserExit(input, options);
		if (isSuccess(exit)) return some(exit.value);
		getSchemaIssueOrThrow(exit.cause, "Option adapter can only return none for schema issues");
		return none();
	};
}
function exitToOption(exit) {
	if (isSuccess(exit)) return some(exit.value);
	getSchemaIssueOrThrow(exit.cause, "Option adapter can only return none for schema issues");
	return none();
}
function asResult(parser) {
	const parserExit = asExit(parser);
	return (input, options) => {
		const exit = parserExit(input, options);
		if (isSuccess(exit)) return succeed$1(exit.value);
		return fail$1(getSchemaIssueOrThrow(exit.cause, "Result adapter can only return schema issues"));
	};
}
function makeSync(ast, options) {
	let run;
	return (input, overrideOptions) => (run ??= makeSyncEntry(resolve(ast), options))(input, overrideOptions);
}
function makeSyncEntry(entry, options) {
	const decode = entry.decode;
	let detailed;
	return withParseOptions(decode === void 0 ? (input, parseOptions = defaultParseOptions) => (detailed ??= makeDetailedSync(entry))(input, parseOptions) : (input, parseOptions = defaultParseOptions) => {
		if (input === missing) return (detailed ??= makeDetailedSync(entry))(input, parseOptions);
		let output;
		try {
			output = decode(input, parseOptions);
		} catch (error) {
			getSchemaIssueOrThrow(die(error), "Sync adapter can only throw schema issues");
			throw error;
		}
		if (output !== invalid) return output;
		return (detailed ??= makeDetailedSync(entry))(input, parseOptions);
	}, options);
}
function makeDetailedSync(entry) {
	return asSync(runWithCompiler(() => entry.decodeEffect, entry.ast));
}
function asSync(parser) {
	return (input, options) => runSync(parser(input, options), "Sync adapter can only throw schema issues");
}
function runSync(effect, message) {
	const exit = runSyncExit(effect);
	if (isSuccess(exit)) return exit.value;
	const issue = getSchemaIssueOrThrow(exit.cause, message);
	throw new Error("Schema validation failed", { cause: issue });
}
const constructorDefectMessage = "Constructor adapter can only throw schema issues";
function throwConstructorDefect(error) {
	throw new Error(constructorDefectMessage, { cause: die(error) });
}
function makeConstructorSync(ast) {
	let entry;
	return (input, options) => constructSync(entry ??= resolve(ast), input, options);
}
function constructorParseOptions(options) {
	return options?.disableChecks ? {
		...options.parseOptions,
		disableChecks: true
	} : options?.parseOptions ?? defaultParseOptions;
}
function constructEffect(entry, input, options) {
	return parserResult(entry.makeEffect(input, options), input);
}
function constructSync(entry, input, options) {
	const parseOptions = constructorParseOptions(options);
	const make = compilerAdaptersEnabled ? entry.make : void 0;
	if (make !== void 0 && input !== missing) {
		let output;
		try {
			output = make(input, parseOptions);
		} catch (error) {
			throwConstructorDefect(error);
		}
		if (output !== invalid && output !== missing) return output;
	}
	return runSync(constructEffect(entry, input, parseOptions), constructorDefectMessage);
}
/**
* Constructs a class instance from its type-side declaration.
*
* When the declaration has no compiled constructor, the fields are validated first
* and the instance is built outside the parser, so stacks captured by the
* class constructor keep the caller's frames.
*
* @internal
*/
function makeClassSync(ast, input, options, construct) {
	const entry = resolve(ast);
	const descriptor = getConstructorDescriptor(ast);
	if (descriptor === void 0 || entry.make !== void 0 || entry.compiledMakeEffect !== void 0) return constructSync(entry, input, options);
	if (descriptor.isConstructed(input)) return input;
	const fields = constructSync((entry.resolve ?? resolve)(descriptor.link.to), input, options);
	try {
		return construct(fields);
	} catch (error) {
		throwConstructorDefect(error);
	}
}
const normalCompiler = (ast) => resolve(ast).parser;
export { _is, _issue, asOption, asserts, decodeEffect, decodeOption, decodeSync, decodeUnknownEffect, decodeUnknownExit, decodeUnknownOption, decodeUnknownResult, decodeUnknownSync, encodeEffect, encodeOption, encodeSync, encodeUnknownEffect, encodeUnknownExit, encodeUnknownOption, encodeUnknownResult, encodeUnknownSync, is, make, makeClassSync, makeEffect, makeOption, run };
