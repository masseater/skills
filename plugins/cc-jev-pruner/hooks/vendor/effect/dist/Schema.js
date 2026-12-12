import { __exportAll } from "../../_virtual/effect/_rolldown/runtime.js";
import { dedupe, fromIterable, isArrayNonEmpty } from "./Array.js";
import { Order, format, fromString, isBigDecimal } from "./BigDecimal.js";
import { bytes, isByteSize, toBigInt } from "./ByteSize.js";
import { fromReasons, isCause, isFailReason, isReason, makeDieReason, makeFailReason, makeInterruptReason, map } from "./Cause.js";
import { fromArrayUnsafe, isChunk, makeEquivalence } from "./Chunk.js";
import { isKey, key, toBytes } from "./crypto/Aead.js";
import { isKey as isKey$1, key as key$1, toBytes as toBytes$1 } from "./crypto/Cipher.js";
import { isPrivateKey, isPublicKey, privateKey, publicKey, toBytes as toBytes$2 } from "./crypto/KeyAgreement.js";
import { decodePrivate, decodePublic, decodeSecret, encode as encode$1 } from "./crypto/KeyFormat.js";
import { isKey as isKey$2, isPrivateKey as isPrivateKey$1, isPublicKey as isPublicKey$1, key as key$2, toBytes as toBytes$3 } from "./crypto/KeyWrap.js";
import { isKey as isKey$3, key as key$3, toBytes as toBytes$4 } from "./crypto/Mac.js";
import { isPrivateKey as isPrivateKey$2, isPublicKey as isPublicKey$2, privateKey as privateKey$1, publicKey as publicKey$1, toBytes as toBytes$5 } from "./crypto/Signature.js";
import { Class as Class$1, TaggedError as TaggedError$1 } from "./Data.js";
import { Equivalence, formatIso, formatIsoZoned, isDateTime, isTimeZone, isTimeZoneNamed, isTimeZoneOffset, isUtc, isZoned, make as make$1, makeUnsafe, makeZonedFromString, makeZonedUnsafe, toDateUtc, toEpochMillis, toUtc, zoneFromString, zoneMakeNamed, zoneMakeNamedUnsafe, zoneMakeOffset, zoneToString } from "./DateTime.js";
import { formatIso as formatIso$1, fromInput, fromIso, infinity, isDuration, isFinite as isFinite$1, isNegative, millis, nanos, negativeInfinity, seconds, toMillis, toNanos, toSeconds } from "./Duration.js";
import { catchCause, catchEager, fail, failCauseSync, flatMap, flatMapEager, fromResult, mapBothEager, mapEager, mapError, mapErrorEager, promise, runPromiseExit, runSyncExit, succeed, succeedNone, try as try_, tryPromise, void as void_ } from "./Effect.js";
import { decode as decode$1, encode as encode$2 } from "./encoding/Base64.js";
import { makeCompareMap, makeCompareSet } from "./Equal.js";
import { failCause, isExit, isSuccess, succeed as succeed$1 } from "./Exit.js";
import { format as format$1, formatPropertyKey } from "./Formatter.js";
import { identity } from "./Function.js";
import { fromIterable as fromIterable$1, isHashMap, toEntries } from "./HashMap.js";
import { fromIterable as fromIterable$2, isHashSet } from "./HashSet.js";
import { fromIterable as fromIterable$3, fromSetCookie, isCookie, isCookies, makeCookieUnsafe, toRecord, toSetCookieHeaders } from "./http/Cookies.js";
import { Equivalence as Equivalence$1, formatHttpDate, formatLink, formatRetryAfter, fromInput as fromInput$1, isHeaders, parseHttpDate, parseLink, parseRetryAfter } from "./http/Headers.js";
import { unwrap } from "./http/internal/urlParams.js";
import { Equivalence as Equivalence$2, fromInput as fromInput$2, getFirst, isUrlParams, make as make$2, toReadonlyRecord } from "./http/UrlParams.js";
import { NodeInspectSymbol } from "./Inspectable.js";
import { Error as Error$1 } from "./internal/core.js";
import { effectIsExit } from "./internal/effect.js";
import { hydrate, isGraph, snapshot } from "./internal/graph.js";
import { assignProperty, ownEnumerableKeys } from "./internal/record.js";
import { CONSTRUCTOR_ANNOTATION_KEY, SENTINELS_ANNOTATION_KEY, STRUCTURAL_ANNOTATION_KEY, resolve } from "./internal/schema/annotations.js";
import { TypeId as TypeId$1, make as make$3 } from "./internal/schema/make.js";
import { toStandardJSONSchemaV1 as toStandardJSONSchemaV1$1, toStandardSchemaV1 as toStandardSchemaV1$1 } from "./internal/schema/standardSchema.js";
import { toCodecArrayFromSingle as toCodecArrayFromSingle$1, toCodecGoJson as toCodecGoJson$1, toCodecIso as toCodecIso$1, toCodecJson as toCodecJson$1, toCodecJsonAST, toCodecStringTree as toCodecStringTree$1 } from "./internal/schema/toCodec.js";
import { toDifferJsonPatch as toDifferJsonPatch$1 } from "./internal/schema/toDifferJsonPatch.js";
import { toEncoderXml as toEncoderXml$1 } from "./internal/schema/toEncoderXml.js";
import { toEquivalence as toEquivalence$1 } from "./internal/schema/toEquivalence.js";
import { toFormatter as toFormatter$1 } from "./internal/schema/toFormatter.js";
import { toIso as toIso$1, toIsoFocus as toIsoFocus$1, toIsoSource as toIsoSource$1 } from "./internal/schema/toIso.js";
import { toJsonSchemaDocument as toJsonSchemaDocument$1 } from "./internal/schema/toJsonSchemaDocument.js";
import { toRepresentation as toRepresentation$1 } from "./internal/schema/toRepresentation.js";
import { SchemaErrorTypeId, isSchemaError as isSchemaError$1 } from "./internal/schemaError.js";
import { getStackTraceLimit, setStackTraceLimit } from "./internal/stackTraceLimit.js";
import { isDnsRecord, makeRecord, recordTypes } from "./net/Dns.js";
import { domainNameFromString, formatHostPort, hostPortFromString, isDomainName, isHostPort } from "./net/Host.js";
import { format as format$2, fromString as fromString$1, ipv4FromString, ipv6FromString, isIpInterface, isIpv4Interface, isIpv6Interface } from "./net/IpInterface.js";
import { format as format$3, fromString as fromString$2, ipv4FromString as ipv4FromString$1, ipv6FromString as ipv6FromString$1, isIpNetwork, isIpv4Network, isIpv6Network } from "./net/IpNetwork.js";
import { formatInet, formatIp, formatMacAddress, inetAddressFromString, ipFromString, ipv4FromString as ipv4FromString$2, ipv6FromString as ipv6FromString$2, isBroadcast, isInetAddress, isInetAddressV4, isInetAddressV6, isIpAddress, isIpv4Address, isIpv6Address, isLinkLocal, isLoopback, isMacAddress, isMacBroadcast, isMacLocallyAdministered, isMacUnicast, isMacUniversallyAdministered, isMulticast, isPrivate, isScopedIpv6Literal, isSocketAddress, isUnicast, isUniqueLocal, isUnixPathAddress, isUnspecified, macAddressFromString, scopedIpv6LiteralFromString, unixPathAddress } from "./net/NetAddress.js";
import { remainder } from "./Number.js";
import { filter, flatten, getOrElse, isNone, isOption, isSome, match, none, some } from "./Option.js";
import { BigInt as BigInt$1, Date as Date$1, Number as Number$1, isGreaterThan as isGreaterThan$1, isGreaterThanOrEqualTo as isGreaterThanOrEqualTo$1, isLessThan as isLessThan$1, isLessThanOrEqualTo as isLessThanOrEqualTo$1 } from "./Order.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty, isNotNullish, isPropertyKey } from "./Predicate.js";
import { format as format$4, fromString as fromString$3, isRational, makeUnsafe as makeUnsafe$1 } from "./Rational.js";
import { isRedacted, make as make$4, makeEquivalence as makeEquivalence$1, value } from "./Redacted.js";
import { escape } from "./RegExp.js";
import { fail as fail$1, isFailure, isResult, isSuccess as isSuccess$1, mapError as mapError$1, match as match$1, succeed as succeed$2 } from "./Result.js";
import { Arrays, Declaration, Enum as Enum$1, FilterGroup, Json as Json$1, Link, Literal as Literal$1, MutableJson as MutableJson$1, Suspend, TemplateLiteral as TemplateLiteral$1, UniqueSymbol as UniqueSymbol$1, annotate as annotate$1, annotateKey as annotateKey$1, any, appendChecks, bigInt, bigIntString, boolean, collectSentinels, decodeTo as decodeTo$1, finite, flip as flip$1, getAST, isFinite as isFinite$2, isPattern as isPattern$1, isStringBigInt as isStringBigInt$1, isStringFinite as isStringFinite$1, isStringSymbol as isStringSymbol$1, isUnion, makeFilter as makeFilter$1, makeFilterByGuard, middlewareDecoding as middlewareDecoding$1, middlewareEncoding as middlewareEncoding$1, mutable as mutable$1, mutableKey as mutableKey$1, never, null as null_, number, objectKeyword, optional as optional$1, optionalKey as optionalKey$1, record, string, struct, structWithRest, symbol, templateLiteralParser, toEncoded as toEncoded$1, toType as toType$1, tuple, tupleWithRest, undefined as undefined_, union, unknown, void as void_$1, withConstructorDefault as withConstructorDefault$1 } from "./SchemaAST.js";
import { decodeBase64Url, decodeHex, encodeBase64Url, encodeHex, forbidden, forbiddenEncoding, omit, passthrough, transform, transformEffect, transformOptionalEffect, withDefault } from "./SchemaGetter.js";
import { Composite, Forbidden, InvalidType, InvalidValue, MissingKey, Pointer, defaultFormatter, makeCompositeAtKey } from "./SchemaIssue.js";
import { _issue, asserts as asserts$1, decodeEffect as decodeEffect$1, decodeOption as decodeOption$1, decodeUnknownEffect as decodeUnknownEffect$1, decodeUnknownExit as decodeUnknownExit$1, decodeUnknownOption as decodeUnknownOption$1, decodeUnknownResult as decodeUnknownResult$1, encodeOption as encodeOption$1, encodeUnknownEffect as encodeUnknownEffect$1, encodeUnknownExit as encodeUnknownExit$1, encodeUnknownOption as encodeUnknownOption$1, encodeUnknownResult as encodeUnknownResult$1, is as is$1, makeClassSync, makeOption } from "./SchemaParser.js";
import { Middleware, Transformation, bigintFromString, byteSizeFromBigInt, byteSizeFromNumber, byteSizeFromString, dateFromMillis, dateFromString, defectFromJson, errorFromJsonError, fromFormData as fromFormData$1, fromJsonString as fromJsonString$1, fromURLSearchParams as fromURLSearchParams$1, makeTransformation, numberFromString, optionFromNullOr, optionFromNullishOr, optionFromOptional, optionFromOptionalKey, optionFromUndefinedOr, passthrough as passthrough$1, stringFromBase64String, stringFromBase64UrlString, stringFromHexString, stringFromUriComponent, transform as transform$1, transformEffect as transformEffect$1, transformOptional, trim, uint8ArrayFromBase64String, urlFromString } from "./SchemaTransformation.js";
import { format as format$5, isSemVer, make as make$5, parse } from "./SemVer.js";
import { format as format$6, isSemVerRange, parse as parse$1, parseUnsafe } from "./SemVerRange.js";
import { assign, lambda, map as map$1, renameKeys } from "./Struct.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Schema.js
/**
* Describes data shapes and how unknown input becomes trusted values.
*
* A schema can validate input, decode it into an application type, and encode
* that value back to another representation. This module contains the main
* schema, codec, decoder, and encoder APIs, together with schemas for common
* JavaScript values and Effect data types. It also supports refinements,
* transformations, defaults, classes, JSON Schema generation, test data
* generation, formatting, equivalence, optics, and differs derived from schema
* definitions.
*
* @stability stable
* @since 4.0.0
*/
var Schema_exports = /* @__PURE__ */ __exportAll({
	AeadKey: () => AeadKey,
	AeadKeyFromBytes: () => AeadKeyFromBytes,
	AeadKeyFromFormat: () => AeadKeyFromFormat,
	Any: () => Any,
	Array: () => ArraySchema,
	ArrayEnsure: () => ArrayEnsure,
	BigDecimal: () => BigDecimal,
	BigDecimalFromString: () => BigDecimalFromString,
	BigInt: () => BigInt,
	BigIntFromString: () => BigIntFromString,
	Boolean: () => Boolean,
	BooleanFromBit: () => BooleanFromBit,
	BooleanLiterals: () => BooleanLiterals,
	ByteSize: () => ByteSize,
	ByteSizeFromBigInt: () => ByteSizeFromBigInt,
	ByteSizeFromNumber: () => ByteSizeFromNumber,
	ByteSizeFromString: () => ByteSizeFromString,
	Cause: () => Cause,
	CauseReason: () => CauseReason,
	Char: () => Char,
	Chunk: () => Chunk,
	CipherKey: () => CipherKey,
	CipherKeyFromBytes: () => CipherKeyFromBytes,
	CipherKeyFromFormat: () => CipherKeyFromFormat,
	Class: () => Class,
	Cookie: () => Cookie,
	Cookies: () => Cookies,
	Date: () => Date,
	DateFromMillis: () => DateFromMillis,
	DateFromString: () => DateFromString,
	DateTimeUtc: () => DateTimeUtc,
	DateTimeUtcFromDate: () => DateTimeUtcFromDate,
	DateTimeUtcFromHttpDate: () => DateTimeUtcFromHttpDate,
	DateTimeUtcFromMillis: () => DateTimeUtcFromMillis,
	DateTimeUtcFromString: () => DateTimeUtcFromString,
	DateTimeZoned: () => DateTimeZoned,
	DateTimeZonedFromString: () => DateTimeZonedFromString,
	Defect: () => Defect,
	DnsARecord: () => DnsARecord,
	DnsAaaaRecord: () => DnsAaaaRecord,
	DnsCaaRecord: () => DnsCaaRecord,
	DnsCnameRecord: () => DnsCnameRecord,
	DnsMxRecord: () => DnsMxRecord,
	DnsNaptrRecord: () => DnsNaptrRecord,
	DnsNsRecord: () => DnsNsRecord,
	DnsPtrRecord: () => DnsPtrRecord,
	DnsRecord: () => DnsRecord,
	DnsRecordType: () => DnsRecordType,
	DnsSoaRecord: () => DnsSoaRecord,
	DnsSrvRecord: () => DnsSrvRecord,
	DnsTlsaRecord: () => DnsTlsaRecord,
	DnsTxtRecord: () => DnsTxtRecord,
	DomainName: () => DomainName,
	DomainNameFromString: () => DomainNameFromString,
	Duration: () => Duration,
	DurationFromIsoString: () => DurationFromIsoString,
	DurationFromMillis: () => DurationFromMillis,
	DurationFromNanos: () => DurationFromNanos,
	DurationFromString: () => DurationFromString,
	Enum: () => Enum,
	Error: () => Error,
	ErrorInstance: () => ErrorInstance,
	Exit: () => Exit,
	FalseLiterals: () => FalseLiterals,
	File: () => File,
	Finite: () => Finite,
	FiniteFromString: () => FiniteFromString,
	FormData: () => FormData,
	Graph: () => Graph,
	HashMap: () => HashMap,
	HashSet: () => HashSet,
	Headers: () => Headers,
	Host: () => Host,
	HostFromString: () => HostFromString,
	HostPort: () => HostPort,
	HostPortFromString: () => HostPortFromString,
	InetAddress: () => InetAddress,
	InetAddressFromString: () => InetAddressFromString,
	InetAddressV4: () => InetAddressV4,
	InetAddressV6: () => InetAddressV6,
	Int: () => Int,
	IpAddress: () => IpAddress,
	IpAddressFromString: () => IpAddressFromString,
	IpInterface: () => IpInterface,
	IpInterfaceFromString: () => IpInterfaceFromString,
	IpLinkLocalAddress: () => IpLinkLocalAddress,
	IpLinkLocalAddressFromString: () => IpLinkLocalAddressFromString,
	IpLoopbackAddress: () => IpLoopbackAddress,
	IpLoopbackAddressFromString: () => IpLoopbackAddressFromString,
	IpMulticastAddress: () => IpMulticastAddress,
	IpMulticastAddressFromString: () => IpMulticastAddressFromString,
	IpNetwork: () => IpNetwork,
	IpNetworkFromString: () => IpNetworkFromString,
	IpUnicastAddress: () => IpUnicastAddress,
	IpUnicastAddressFromString: () => IpUnicastAddressFromString,
	IpUnspecifiedAddress: () => IpUnspecifiedAddress,
	IpUnspecifiedAddressFromString: () => IpUnspecifiedAddressFromString,
	Ipv4Address: () => Ipv4Address,
	Ipv4AddressFromString: () => Ipv4AddressFromString,
	Ipv4BroadcastAddress: () => Ipv4BroadcastAddress,
	Ipv4BroadcastAddressFromString: () => Ipv4BroadcastAddressFromString,
	Ipv4Interface: () => Ipv4Interface,
	Ipv4InterfaceFromString: () => Ipv4InterfaceFromString,
	Ipv4Network: () => Ipv4Network,
	Ipv4NetworkFromString: () => Ipv4NetworkFromString,
	Ipv4PrivateAddress: () => Ipv4PrivateAddress,
	Ipv4PrivateAddressFromString: () => Ipv4PrivateAddressFromString,
	Ipv6Address: () => Ipv6Address,
	Ipv6AddressFromString: () => Ipv6AddressFromString,
	Ipv6Interface: () => Ipv6Interface,
	Ipv6InterfaceFromString: () => Ipv6InterfaceFromString,
	Ipv6Network: () => Ipv6Network,
	Ipv6NetworkFromString: () => Ipv6NetworkFromString,
	Ipv6UniqueLocalAddress: () => Ipv6UniqueLocalAddress,
	Ipv6UniqueLocalAddressFromString: () => Ipv6UniqueLocalAddressFromString,
	Json: () => Json,
	JsonFromUrlParamsField: () => JsonFromUrlParamsField,
	JsonObject: () => JsonObject,
	KeyAgreementPrivateKey: () => KeyAgreementPrivateKey,
	KeyAgreementPrivateKeyFromBytes: () => KeyAgreementPrivateKeyFromBytes,
	KeyAgreementPrivateKeyFromFormat: () => KeyAgreementPrivateKeyFromFormat,
	KeyAgreementPublicKey: () => KeyAgreementPublicKey,
	KeyAgreementPublicKeyFromBytes: () => KeyAgreementPublicKeyFromBytes,
	KeyAgreementPublicKeyFromFormat: () => KeyAgreementPublicKeyFromFormat,
	KeyWrapKey: () => KeyWrapKey,
	KeyWrapKeyFromBytes: () => KeyWrapKeyFromBytes,
	KeyWrapKeyFromFormat: () => KeyWrapKeyFromFormat,
	KeyWrapPrivateKey: () => KeyWrapPrivateKey,
	KeyWrapPrivateKeyFromFormat: () => KeyWrapPrivateKeyFromFormat,
	KeyWrapPublicKey: () => KeyWrapPublicKey,
	KeyWrapPublicKeyFromFormat: () => KeyWrapPublicKeyFromFormat,
	LinkHeaderFromString: () => LinkHeaderFromString,
	Literal: () => Literal,
	Literals: () => Literals,
	MacAddress: () => MacAddress,
	MacAddressFromString: () => MacAddressFromString,
	MacBroadcastAddress: () => MacBroadcastAddress,
	MacBroadcastAddressFromString: () => MacBroadcastAddressFromString,
	MacKey: () => MacKey,
	MacKeyFromBytes: () => MacKeyFromBytes,
	MacKeyFromFormat: () => MacKeyFromFormat,
	MacLocallyAdministeredAddress: () => MacLocallyAdministeredAddress,
	MacLocallyAdministeredAddressFromString: () => MacLocallyAdministeredAddressFromString,
	MacMulticastAddress: () => MacMulticastAddress,
	MacMulticastAddressFromString: () => MacMulticastAddressFromString,
	MacUnicastAddress: () => MacUnicastAddress,
	MacUnicastAddressFromString: () => MacUnicastAddressFromString,
	MacUniversallyAdministeredAddress: () => MacUniversallyAdministeredAddress,
	MacUniversallyAdministeredAddressFromString: () => MacUniversallyAdministeredAddressFromString,
	MutableJson: () => MutableJson,
	Natural: () => Natural,
	Never: () => Never,
	NonEmptyArray: () => NonEmptyArray,
	NonEmptyString: () => NonEmptyString,
	Null: () => Null,
	NullOr: () => NullOr,
	NullishOr: () => NullishOr,
	Number: () => Number,
	NumberFromString: () => NumberFromString,
	ObjectKeyword: () => ObjectKeyword,
	Opaque: () => Opaque,
	Option: () => Option,
	OptionFromNullOr: () => OptionFromNullOr,
	OptionFromNullishOr: () => OptionFromNullishOr,
	OptionFromOptional: () => OptionFromOptional,
	OptionFromOptionalKey: () => OptionFromOptionalKey,
	OptionFromOptionalNullOr: () => OptionFromOptionalNullOr,
	OptionFromUndefinedOr: () => OptionFromUndefinedOr,
	Port: () => Port,
	PropertyKey: () => PropertyKey,
	Rational: () => Rational,
	RationalFromString: () => RationalFromString,
	ReadonlyMap: () => ReadonlyMap,
	ReadonlySet: () => ReadonlySet,
	Record: () => Record,
	RecordFromCookies: () => RecordFromCookies,
	RecordFromUrlParams: () => RecordFromUrlParams,
	Redacted: () => Redacted,
	RedactedFromValue: () => RedactedFromValue,
	RegExp: () => RegExp,
	Result: () => Result,
	RetryAfter: () => RetryAfter,
	RetryAfterFromString: () => RetryAfterFromString,
	SchemaError: () => SchemaError,
	ScopedIpv6Literal: () => ScopedIpv6Literal,
	ScopedIpv6LiteralFromString: () => ScopedIpv6LiteralFromString,
	SemVer: () => SemVer,
	SemVerFromString: () => SemVerFromString,
	SemVerRange: () => SemVerRange,
	SemVerRangeFromString: () => SemVerRangeFromString,
	SignaturePrivateKey: () => SignaturePrivateKey,
	SignaturePrivateKeyFromBytes: () => SignaturePrivateKeyFromBytes,
	SignaturePrivateKeyFromFormat: () => SignaturePrivateKeyFromFormat,
	SignaturePublicKey: () => SignaturePublicKey,
	SignaturePublicKeyFromBytes: () => SignaturePublicKeyFromBytes,
	SignaturePublicKeyFromFormat: () => SignaturePublicKeyFromFormat,
	SocketAddress: () => SocketAddress,
	StandardSchemaV1FailureResult: () => StandardSchemaV1FailureResult,
	String: () => String,
	StringForLiteralAutocomplete: () => StringForLiteralAutocomplete,
	StringFromBase64: () => StringFromBase64,
	StringFromBase64Url: () => StringFromBase64Url,
	StringFromHex: () => StringFromHex,
	StringFromUriComponent: () => StringFromUriComponent,
	Struct: () => Struct,
	StructWithRest: () => StructWithRest,
	Symbol: () => Symbol,
	TaggedClass: () => TaggedClass,
	TaggedError: () => TaggedError,
	TaggedStruct: () => TaggedStruct,
	TaggedUnion: () => TaggedUnion,
	TemplateLiteral: () => TemplateLiteral,
	TemplateLiteralParser: () => TemplateLiteralParser,
	TimeZone: () => TimeZone,
	TimeZoneFromString: () => TimeZoneFromString,
	TimeZoneNamed: () => TimeZoneNamed,
	TimeZoneNamedFromString: () => TimeZoneNamedFromString,
	TimeZoneOffset: () => TimeZoneOffset,
	Tree: () => Tree,
	Trim: () => Trim,
	Trimmed: () => Trimmed,
	TrueLiterals: () => TrueLiterals,
	Tuple: () => Tuple,
	TupleWithRest: () => TupleWithRest,
	URL: () => URL,
	URLFromString: () => URLFromString,
	URLSearchParams: () => URLSearchParams,
	Uint8Array: () => Uint8Array,
	Uint8ArrayFromBase64: () => Uint8ArrayFromBase64,
	Uint8ArrayFromBase64Url: () => Uint8ArrayFromBase64Url,
	Uint8ArrayFromHex: () => Uint8ArrayFromHex,
	Undefined: () => Undefined,
	UndefinedOr: () => UndefinedOr,
	Union: () => Union,
	UniqueArray: () => UniqueArray,
	UniqueSymbol: () => UniqueSymbol,
	UnixPathAddress: () => UnixPathAddress,
	UnixPathAddressFromString: () => UnixPathAddressFromString,
	Unknown: () => Unknown,
	UnknownFromJsonString: () => UnknownFromJsonString,
	UrlParams: () => UrlParams,
	Void: () => Void,
	annotate: () => annotate,
	annotateEncoded: () => annotateEncoded,
	annotateKey: () => annotateKey,
	asserts: () => asserts,
	brand: () => brand,
	catchDecoding: () => catchDecoding,
	catchDecodingWithContext: () => catchDecodingWithContext,
	catchEncoding: () => catchEncoding,
	catchEncodingWithContext: () => catchEncodingWithContext,
	check: () => check,
	declare: () => declare,
	declareConstructor: () => declareConstructor,
	decode: () => decode,
	decodeEffect: () => decodeEffect,
	decodeExit: () => decodeExit,
	decodeOption: () => decodeOption,
	decodePromise: () => decodePromise,
	decodeResult: () => decodeResult,
	decodeSync: () => decodeSync,
	decodeTo: () => decodeTo,
	decodeUnknownEffect: () => decodeUnknownEffect,
	decodeUnknownExit: () => decodeUnknownExit,
	decodeUnknownOption: () => decodeUnknownOption,
	decodeUnknownPromise: () => decodeUnknownPromise,
	decodeUnknownResult: () => decodeUnknownResult,
	decodeUnknownSync: () => decodeUnknownSync,
	encode: () => encode,
	encodeEffect: () => encodeEffect,
	encodeExit: () => encodeExit,
	encodeKeys: () => encodeKeys,
	encodeOption: () => encodeOption,
	encodePromise: () => encodePromise,
	encodeResult: () => encodeResult,
	encodeSync: () => encodeSync,
	encodeTo: () => encodeTo,
	encodeUnknownEffect: () => encodeUnknownEffect,
	encodeUnknownExit: () => encodeUnknownExit,
	encodeUnknownOption: () => encodeUnknownOption,
	encodeUnknownPromise: () => encodeUnknownPromise,
	encodeUnknownResult: () => encodeUnknownResult,
	encodeUnknownSync: () => encodeUnknownSync,
	extendTo: () => extendTo,
	fieldsAssign: () => fieldsAssign,
	flip: () => flip,
	fromBrand: () => fromBrand,
	fromFormData: () => fromFormData,
	fromJsonString: () => fromJsonString,
	fromURLSearchParams: () => fromURLSearchParams,
	instanceOf: () => instanceOf,
	is: () => is,
	isAscii: () => isAscii,
	isBase64: () => isBase64,
	isBase64Url: () => isBase64Url,
	isBetween: () => isBetween,
	isBetweenBigDecimal: () => isBetweenBigDecimal,
	isBetweenBigInt: () => isBetweenBigInt,
	isBetweenCodePoints: () => isBetweenCodePoints,
	isBetweenDate: () => isBetweenDate,
	isBetweenLength: () => isBetweenLength,
	isBetweenProperties: () => isBetweenProperties,
	isBetweenSize: () => isBetweenSize,
	isCapitalized: () => isCapitalized,
	isEndingWith: () => isEndingWith,
	isFinite: () => isFinite,
	isGUID: () => isGUID,
	isGreaterThan: () => isGreaterThan,
	isGreaterThanBigDecimal: () => isGreaterThanBigDecimal,
	isGreaterThanBigInt: () => isGreaterThanBigInt,
	isGreaterThanDate: () => isGreaterThanDate,
	isGreaterThanOrEqualTo: () => isGreaterThanOrEqualTo,
	isGreaterThanOrEqualToBigDecimal: () => isGreaterThanOrEqualToBigDecimal,
	isGreaterThanOrEqualToBigInt: () => isGreaterThanOrEqualToBigInt,
	isGreaterThanOrEqualToDate: () => isGreaterThanOrEqualToDate,
	isIncluding: () => isIncluding,
	isInt: () => isInt,
	isInt32: () => isInt32,
	isLessThan: () => isLessThan,
	isLessThanBigDecimal: () => isLessThanBigDecimal,
	isLessThanBigInt: () => isLessThanBigInt,
	isLessThanDate: () => isLessThanDate,
	isLessThanOrEqualTo: () => isLessThanOrEqualTo,
	isLessThanOrEqualToBigDecimal: () => isLessThanOrEqualToBigDecimal,
	isLessThanOrEqualToBigInt: () => isLessThanOrEqualToBigInt,
	isLessThanOrEqualToDate: () => isLessThanOrEqualToDate,
	isLowercased: () => isLowercased,
	isMaxCodePoints: () => isMaxCodePoints,
	isMaxLength: () => isMaxLength,
	isMaxProperties: () => isMaxProperties,
	isMaxSize: () => isMaxSize,
	isMinCodePoints: () => isMinCodePoints,
	isMinLength: () => isMinLength,
	isMinProperties: () => isMinProperties,
	isMinSize: () => isMinSize,
	isMultipleOf: () => isMultipleOf,
	isNonEmpty: () => isNonEmpty,
	isPattern: () => isPattern,
	isPropertyNames: () => isPropertyNames,
	isSchema: () => isSchema,
	isSchemaError: () => isSchemaError,
	isStartingWith: () => isStartingWith,
	isStringBigInt: () => isStringBigInt,
	isStringFinite: () => isStringFinite,
	isStringSymbol: () => isStringSymbol,
	isTrimmed: () => isTrimmed,
	isULID: () => isULID,
	isUUID: () => isUUID,
	isUint32: () => isUint32,
	isUncapitalized: () => isUncapitalized,
	isUnique: () => isUnique,
	isUniqueKey: () => isUniqueKey,
	isUppercased: () => isUppercased,
	link: () => link,
	linkDecoding: () => linkDecoding,
	make: () => make,
	makeClassTrusted: () => makeClassTrusted,
	makeFilter: () => makeFilter,
	makeFilterGroup: () => makeFilterGroup,
	makeIsBetween: () => makeIsBetween,
	makeIsGreaterThan: () => makeIsGreaterThan,
	makeIsGreaterThanOrEqualTo: () => makeIsGreaterThanOrEqualTo,
	makeIsLessThan: () => makeIsLessThan,
	makeIsLessThanOrEqualTo: () => makeIsLessThanOrEqualTo,
	makeIsMultipleOf: () => makeIsMultipleOf,
	middlewareDecoding: () => middlewareDecoding,
	middlewareEncoding: () => middlewareEncoding,
	mutable: () => mutable,
	mutableKey: () => mutableKey,
	optional: () => optional,
	optionalKey: () => optionalKey,
	overrideToCodecIso: () => overrideToCodecIso,
	overrideToEquivalence: () => overrideToEquivalence,
	overrideToFormatter: () => overrideToFormatter,
	readonlyKey: () => readonlyKey,
	refine: () => refine,
	required: () => required,
	requiredKey: () => requiredKey,
	resolveAnnotations: () => resolveAnnotations,
	resolveAnnotationsKey: () => resolveAnnotationsKey,
	revealBottom: () => revealBottom,
	revealCodec: () => revealCodec,
	suspend: () => suspend,
	tag: () => tag,
	tagDefaultOmit: () => tagDefaultOmit,
	toCodecArrayFromSingle: () => toCodecArrayFromSingle,
	toCodecGoJson: () => toCodecGoJson,
	toCodecIso: () => toCodecIso,
	toCodecJson: () => toCodecJson,
	toCodecStringTree: () => toCodecStringTree,
	toDifferJsonPatch: () => toDifferJsonPatch,
	toEncoded: () => toEncoded,
	toEncoderXml: () => toEncoderXml,
	toEquivalence: () => toEquivalence,
	toFormatter: () => toFormatter,
	toIso: () => toIso,
	toIsoFocus: () => toIsoFocus,
	toIsoSource: () => toIsoSource,
	toJsonSchemaDocument: () => toJsonSchemaDocument,
	toRepresentation: () => toRepresentation,
	toStandardJSONSchemaV1: () => toStandardJSONSchemaV1,
	toStandardSchemaV1: () => toStandardSchemaV1,
	toTaggedUnion: () => toTaggedUnion,
	toType: () => toType,
	withArrayLengthConstraints: () => withArrayLengthConstraints,
	withConstructorDefault: () => withConstructorDefault,
	withDecodingDefault: () => withDecodingDefault,
	withDecodingDefaultKey: () => withDecodingDefaultKey,
	withDecodingDefaultType: () => withDecodingDefaultType,
	withDecodingDefaultTypeKey: () => withDecodingDefaultTypeKey
});
const TypeId = TypeId$1;
/**
* Creates a schema for a **parametric** type (a generic container such as
* `Array<A>`, `Option<A>`, etc.) by accepting a list of type-parameter schemas
* and a decoder factory.
*
* **When to use**
*
* Use when you are defining a schema for a generic container whose validation
* depends on one or more type-parameter schemas.
*
* **Details**
*
* The outer call `declareConstructor<T, E, Iso>()` fixes the decoded type `T`,
* the encoded type `E`, and the optional iso type. The inner call receives:
* - `typeParameters` — the concrete schemas for each type variable
* - `run` — a factory that, given resolved codecs for each type parameter,
*   returns a parsing function `(u, ast, options) => Effect<T, Issue>`
* - `annotations` — optional metadata
*
* @see {@link declare} for creating schemas for non-parametric types.
*
* **Example** (Schema for a parametric `Box<A>` type)
*
* ```ts import.meta.vitest
* import { Effect, Schema, SchemaIssue, SchemaParser } from "effect"
*
* interface Box<A> {
*   readonly value: A
* }
*
* const isBox = (u: unknown): u is Box<unknown> =>
*   typeof u === "object" && u !== null && "value" in u
*
* const Box = <A extends Schema.Constraint>(item: A) =>
*   Schema.declareConstructor<Box<A["Type"]>, Box<A["Encoded"]>>()(
*     [item],
*     ([itemCodec]) =>
*       (u, ast, options) => {
*         if (!isBox(u)) {
*           return Effect.fail(new SchemaIssue.InvalidType(ast, u, options))
*         }
*         return Effect.map(
*           SchemaParser.decodeUnknownEffect(itemCodec)(u.value, options),
*           (value) => ({ value })
*         )
*       }
*   )
*
* const schema = Box(Schema.Number)
* Effect.runSync(Schema.decodeUnknownEffect(schema)({ value: 1 })) // => { value: 1 }
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function declareConstructor() {
	return (typeParameters, run, annotations) => {
		return make(new Declaration(typeParameters.map(getAST), (typeParameters) => run(typeParameters.map((ast) => make(ast))), annotations));
	};
}
/**
* Creates a schema for a **non-parametric** opaque type using a type-guard
* function. The schema accepts any unknown value and succeeds when `is` returns
* `true`, failing with an `InvalidType` issue otherwise.
*
* **When to use**
*
* Use when you are defining a schema for an opaque type with no type parameters
* and validation can be expressed as a type guard.
*
* **Example** (Defining a schema for a custom `UserId` branded type)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* type UserId = string & { readonly _tag: "UserId" }
*
* const isUserId = (u: unknown): u is UserId =>
*   typeof u === "string" && u.startsWith("user_")
*
* const UserId = Schema.declare<UserId>(isUserId, {
*   title: "UserId",
*   description: "A user identifier starting with 'user_'"
* })
* Schema.decodeUnknownSync(UserId)("user_123") // => "user_123"
* ```
*
* @see {@link declareConstructor} for creating schemas for parametric types.
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function declare(is, annotations) {
	return declareConstructor()([], () => (input, ast, options) => is(input) ? succeed(input) : fail(new InvalidType(ast, input, options)), annotations);
}
/**
* Returns a schema widened to the fully-parameterized {@link Bottom} interface,
* making all 14 type parameters visible to TypeScript.
*
* **Details**
*
* Normally, concrete schema interfaces (e.g. `Schema<string>`) hide most type
* parameters. `revealBottom` is useful when writing generic utilities that need
* to inspect or propagate the complete set of type parameters.
*
* **Example** (Inspecting all type parameters of a schema)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.String
*
* // Widen to Bottom to access all 14 type parameters
* const bottom = Schema.revealBottom(schema)
*
* // `bottom` now exposes Type, Encoded, DecodingServices, EncodingServices,
* // ast, Rebuild, ~type.make.in, Iso, ~type.parameters, etc.
* type T = typeof bottom["Type"]     // string
* type E = typeof bottom["Encoded"]  // string
* ```
*
* @stability stable
* @category utility types
* @since 4.0.0
*/
function revealBottom(bottom) {
	return bottom;
}
/**
* Adds metadata annotations to a schema without changing its runtime behavior.
* This is the pipeable (curried) counterpart of the `.annotate` method.
*
* **Details**
*
* Annotations provide extra context used by documentation generators, JSON
* Schema converters, error formatters, and other tooling. Common keys include
* `title`, `description`, `examples`, `message`, and `identifier`.
*
* **Example** (Adding a title and description)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const Age = Schema.Natural.pipe(
*   Schema.annotate({
*     title: "Age",
*     description: "A non-negative integer representing age in years"
*   })
* )
* Schema.resolveAnnotations(Age)?.title // => "Age"
* ```
*
* @see {@link annotateEncoded} to annotate the encoded side instead.
*
* @stability stable
* @category annotations
* @since 4.0.0
*/
function annotate(annotations) {
	return (self) => self.annotate(annotations);
}
/**
* Adds metadata annotations to the **encoded** side of a schema without
* changing its runtime behavior. This is the encoded-side counterpart of
* `annotate`, which targets the decoded (Type) side.
*
* **Details**
*
* Internally the schema is flipped so that `Encoded` becomes `Type`,
* annotated, and then flipped back.
*
* **Example** (Adding a title to the encoded representation)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.NumberFromString.pipe(
*   Schema.annotateEncoded({
*     title: "my title"
*   })
* )
*
* Schema.toEncoded(schema).ast.annotations?.title // => "my title"
* ```
*
* @see {@link annotate} to annotate the type side instead.
*
* @stability stable
* @category annotations
* @since 4.0.0
*/
function annotateEncoded(annotations) {
	return (self) => flip(flip(self).annotate(annotations));
}
/**
* Adds key-level annotations to a schema field. This is the pipeable
* (curried) counterpart of the `.annotateKey` method.
*
* **Details**
*
* Key annotations apply to a field's position inside a `Struct` or `Tuple`
* rather than to the field's value type. They can carry a
* `messageMissingKey` to customise the error shown when the field is absent,
* as well as standard documentation fields such as `title`, `description`,
* and `examples`.
*
* **Example** (Customizing the missing-key message for a required field)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Struct({
*   username: Schema.String.pipe(
*     Schema.annotateKey({
*       description: "The username used to log in",
*       messageMissingKey: "Username is required"
*     })
*   )
* })
* schema.fields.username.ast.context?.annotations?.messageMissingKey // => "Username is required"
* ```
*
* @stability stable
* @category annotations
* @since 4.0.0
*/
function annotateKey(annotations) {
	return (self) => {
		return self.rebuild(annotateKey$1(self.ast, annotations));
	};
}
/**
* Returns a codec widened to the full {@link Codec} interface, prompting
* TypeScript to infer all four type parameters (`T`, `E`, `RD`, `RE`).
*
* **Details**
*
* When a schema is stored in a variable typed as `Schema<T>` or `Top`, the
* encoded type and service requirements are erased. Passing the value through
* `revealCodec` recovers those parameters without any runtime cost.
*
* **Example** (Recovering encoded type from a schema variable)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema: Schema.Schema<number> = Schema.NumberFromString
*
* // Without revealCodec, Encoded is unknown
* const codec = Schema.revealCodec(schema)
* type Enc = typeof codec["Encoded"] // string
* ```
*
* @stability stable
* @category utility types
* @since 4.0.0
*/
function revealCodec(codec) {
	return codec;
}
/**
* Error thrown or returned when schema decoding or encoding fails.
*
* **Details**
*
* The `issue` field contains a structured {@link SchemaIssue.Issue} tree describing
* every validation failure, including the path to the problematic value and
* the expected type or constraint. The `message` field renders the issue tree
* with the default formatter.
*
* **Gotchas**
*
* Parsing with `reportInput: true` adds an enumerable `input` field to
* value-bearing issues. Built-in messages may include reported input, and
* custom annotations or messages are not sanitized.
*
* **Example** (Inspecting a SchemaError)
*
* ```ts import.meta.vitest
* import { Result, Schema } from "effect"
*
* const result = Schema.decodeUnknownResult(Schema.Number)("not a number")
* const message = Result.isFailure(result) ? result.failure.message : ""
* message // => "Expected number"
* ```
*
* @see {@link isSchemaError} for narrowing unknown values
* @stability stable
* @category errors
* @since 4.0.0
*/
var SchemaError = class extends (/*#__PURE__*/ TaggedError$1("SchemaError")) {
	[SchemaErrorTypeId] = SchemaErrorTypeId;
	constructor(issue) {
		const stackTraceLimit = getStackTraceLimit();
		setStackTraceLimit(0);
		try {
			super({ issue });
		} finally {
			setStackTraceLimit(stackTraceLimit);
		}
	}
	get message() {
		return defaultFormatter(this.issue);
	}
	toJSON() {
		return {
			_tag: this._tag,
			message: this.message
		};
	}
	[NodeInspectSymbol]() {
		return this.toJSON();
	}
	toString() {
		return `SchemaError(${this.message})`;
	}
};
/**
* Returns `true` if `u` is a {@link SchemaError}.
*
* **When to use**
*
* Use when you need to narrow an unknown value to `SchemaError`.
*
* **Example** (Narrowing Schema errors)
*
* ```ts import.meta.vitest
* import { Result, Schema } from "effect"
*
* const result = Result.try(() => Schema.decodeUnknownSync(Schema.Number)("oops"))
* const error: unknown = Result.isFailure(result) ? result.failure : undefined
* Schema.isSchemaError(error) // => true
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
function isSchemaError(u) {
	return isSchemaError$1(u);
}
function fromIssueEffect(self) {
	if (effectIsExit(self)) return fromIssueExit(self);
	return catchCause(self, (cause) => failCauseSync(() => map(cause, (issue) => new SchemaError(issue))));
}
function fromIssueExit(exit) {
	return isSuccess(exit) ? exit : failCause(map(exit.cause, (issue) => new SchemaError(issue)));
}
function getSchemaErrorOrThrow(cause, message) {
	let schemaError;
	for (const reason of cause.reasons) {
		if (!isFailReason(reason) || !isSchemaError(reason.error)) throw new globalThis.Error(message, { cause });
		schemaError ??= reason.error;
	}
	if (schemaError === void 0) throw new globalThis.Error(message, { cause });
	return schemaError;
}
function runSchemaErrorPromise(self) {
	return runPromiseExit(self).then((exit) => {
		if (isSuccess(exit)) return exit.value;
		throw getSchemaErrorOrThrow(exit.cause, "Promise adapter can only reject schema errors");
	});
}
function runSchemaErrorSync(self) {
	const exit = runSyncExit(self);
	if (isSuccess(exit)) return exit.value;
	throw getSchemaErrorOrThrow(exit.cause, "Sync adapter can only throw schema errors");
}
/**
* Returns a "Standard Schema" object conforming to the [Standard Schema
* v1](https://standardschema.dev/) specification.
*
* **Details**
*
* This function creates a schema whose `validate` method attempts to decode and
* validate the provided input synchronously. If the underlying `Schema`
* includes any asynchronous components (e.g., asynchronous message resolutions
* or checks), then validation will necessarily return a `Promise` instead.
*
* **Example** (Creating a standard schema from a regular schema)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* // Define custom hook functions for error formatting
* const leafHook = (issue: any) => {
*   switch (issue._tag) {
*     case "InvalidType":
*       return "Expected different type"
*     case "InvalidValue":
*       return "Invalid value provided"
*     case "MissingKey":
*       return "Required property missing"
*     case "UnexpectedKey":
*       return "Unexpected property found"
*     case "Forbidden":
*       return "Operation not allowed"
*     case "OneOf":
*       return "Multiple valid options available"
*     default:
*       return "Validation error"
*   }
* }
*
* // Create a standard schema from a regular schema
* const PersonSchema = Schema.Struct({
*   name: Schema.NonEmptyString,
*   age: Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 150 }))
* })
*
* const standardSchema = Schema.toStandardSchemaV1(PersonSchema, {
*   leafHook
* })
*
* // The standard schema can be used with any Standard Schema v1 compatible library
* const validResult = standardSchema["~standard"].validate({
*   name: "Alice",
*   age: 30
* })
* const invalidResult = standardSchema["~standard"].validate({
*   name: "",
*   age: 200
* })
*
* if (validResult instanceof Promise || invalidResult instanceof Promise) {
*   throw new Error("Expected synchronous validation")
* }
* if ("value" in validResult) {
*   validResult.value // => { name: "Alice", age: 30 }
* }
* invalidResult.issues?.map((issue) => issue.path) // => [["name"], ["age"]]
* ```
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function toStandardSchemaV1(self, options) {
	return toStandardSchemaV1$1(self, options);
}
/**
* Converts a schema to an experimental Standard JSON Schema V1 representation.
*
* **Details**
*
* https://github.com/standard-schema/standard-schema/pull/134
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function toStandardJSONSchemaV1(self) {
	return toStandardJSONSchemaV1$1(self);
}
/**
* Creates a type guard function that checks if a value conforms to a given
* schema.
*
* **Details**
*
* This function returns a predicate that performs a type-safe check, narrowing
* the type of the input value if the check passes. The predicate returns `false`
* for schema mismatches.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `false`. Causes
* that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* **Example** (Defining a basic type guard)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const isString = Schema.is(Schema.String)
*
* isString("hello") // => true
* isString(42) // => false
*
* // Type narrowing in action
* const value: unknown = "hello"
* if (isString(value)) {
*   // value is now typed as string
*   value.toUpperCase() // => "HELLO"
* }
* ```
*
* @stability stable
* @category guards
* @since 3.10.0
*/
const is = is$1;
/**
* Creates an assertion function that throws an error if the input does not match
* the schema.
*
* **When to use**
*
* Use to validate unknown input at runtime while narrowing the value with a
* TypeScript assertion signature.
*
* **Details**
*
* The input is narrowed if the assertion succeeds. If schema validation fails,
* the assertion throws an `Error` whose cause is `SchemaIssue.Issue`.
* Schema validation failures use the generic message `"Schema validation failed"`.
* Format the `cause` explicitly with `SchemaIssue.makeFormatterDefault()` when
* human-readable details are needed.
*
* **Gotchas**
*
* Causes that contain defects, interruptions, or other non-schema reasons throw
* with the underlying `Cause` attached instead of being converted to schema
* validation errors.
*
* **Example** (Asserting and narrowing an input)
*
* ```ts import.meta.vitest
* import { Schema, SchemaIssue } from "effect"
*
* const input: unknown = "hello"
*
* // This will pass silently (no return value) and narrow input to string
* Schema.asserts(Schema.String, input)
* input.toUpperCase() // => "HELLO"
*
* // This will throw an error
* try {
*   const invalid: unknown = 123
*   Schema.asserts(Schema.String, invalid)
* } catch (error) {
*   if (error instanceof Error) {
*     SchemaIssue.isIssue(error.cause) // => true
*   }
* }
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const asserts = asserts$1;
/**
* Decodes an `unknown` input against a schema, returning an `Effect` that
* succeeds with the decoded value or fails with a {@link SchemaError}.
*
* **When to use**
*
* Use when you need to decode unknown input in an `Effect` whose failure
* channel is `SchemaError`.
*
* **Details**
*
* Prefer {@link decodeEffect} when the input is already typed as the schema's
* `Encoded` type.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
*
* @see {@link SchemaParser.decodeUnknownEffect} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownEffect(schema, options) {
	const parser = decodeUnknownEffect$1(schema, options);
	return (input, options) => {
		return fromIssueEffect(parser(input, options));
	};
}
/**
* Decodes a typed input (the schema's `Encoded` type) against a schema,
* returning an `Effect` that succeeds with the decoded value or fails with a
* {@link SchemaError}.
*
* **When to use**
*
* Use when you need to decode input already typed as the schema's `Encoded`
* type in an `Effect` whose failure channel is `SchemaError`.
*
* **Details**
*
* For `unknown` input use {@link decodeUnknownEffect}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
*
* @see {@link SchemaParser.decodeEffect} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decodeEffect = decodeUnknownEffect;
/**
* Decodes an `unknown` input against a schema synchronously, returning an
* `Exit` that is either a `Success` with the decoded value or a `Failure`.
*
* **When to use**
*
* Use when you need to decode unknown input into an `Exit` and capture schema
* mismatches as `SchemaError`.
*
* **Details**
*
* Only usable with schemas that have no `DecodingServices` requirement. Prefer
* {@link decodeExit} when the input is already typed as the schema's `Encoded`
* type.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
* Schema mismatches are represented by a `Failure` cause containing
* `SchemaError`.
*
* **Gotchas**
*
* Schema issue fail reasons are wrapped as `SchemaError`. Defects,
* interruptions, and other non-schema reasons remain in the returned `Cause`,
* including when they are mixed with schema issues.
*
* @see {@link SchemaParser.decodeUnknownExit} for the adapter whose failure contains `SchemaIssue.Issue` directly
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownExit(schema, options) {
	const parser = decodeUnknownExit$1(schema, options);
	return (input, options) => {
		return fromIssueExit(parser(input, options));
	};
}
/**
* Decodes a typed input (the schema's `Encoded` type) against a schema
* synchronously, returning an `Exit` that is either a `Success` with the decoded
* value or a `Failure`.
*
* **When to use**
*
* Use when you need to decode already typed `Encoded` input into an `Exit` and
* capture schema mismatches as `SchemaError`.
*
* **Details**
*
* Only usable with schemas that have no `DecodingServices` requirement. For
* `unknown` input use {@link decodeUnknownExit}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
* Schema mismatches are represented by a `Failure` cause containing
* `SchemaError`.
*
* **Gotchas**
*
* Schema issue fail reasons are wrapped as `SchemaError`. Defects,
* interruptions, and other non-schema reasons remain in the returned `Cause`,
* including when they are mixed with schema issues.
*
* @see {@link SchemaParser.decodeExit} for the adapter whose failure contains `SchemaIssue.Issue` directly
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decodeExit = decodeUnknownExit;
/**
* Decodes an `unknown` input against a schema, returning an `Option` that is
* `Some` with the decoded value on success or `None` for schema mismatches.
*
* **When to use**
*
* Use when you do not know the input type statically and only need to know
* whether decoding succeeded.
*
* **Details**
*
* Prefer this over {@link decodeUnknownExit} or {@link decodeUnknownEffect}
* when you don't need error details. For input already typed as the schema's
* `Encoded` type use {@link decodeOption}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `None`. Causes
* that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @stability stable
* @category decoding
* @since 3.10.0
*/
const decodeUnknownOption = decodeUnknownOption$1;
/**
* Decodes a typed input (the schema's `Encoded` type) against a schema,
* returning an `Option` that is `Some` with the decoded value on success or
* `None` for schema mismatches.
*
* **When to use**
*
* Use when you already have input typed as the schema's `Encoded` type and
* only need to know whether decoding succeeded.
*
* **Details**
*
* For `unknown` input use {@link decodeUnknownOption}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `None`. Causes
* that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @stability stable
* @category decoding
* @since 3.10.0
*/
const decodeOption = decodeOption$1;
/**
* Decodes an `unknown` input against a schema, returning a `Result` that
* succeeds with the decoded value or fails with a {@link SchemaError} for schema
* mismatches.
*
* **When to use**
*
* Use when you do not know the input type statically and want schema mismatches
* returned as `Result.fail` with `SchemaError`.
*
* **Details**
*
* For input already typed as the schema's `Encoded` type use
* {@link decodeResult}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
* Schema mismatches are returned as `Result.fail` with `SchemaError`.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are returned as `Result.fail`.
* Causes that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @see {@link SchemaParser.decodeUnknownResult} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownResult(schema, options) {
	const parser = decodeUnknownResult$1(schema, options);
	return (input, options) => {
		return mapError$1(parser(input, options), (issue) => new SchemaError(issue));
	};
}
/**
* Decodes a typed input (the schema's `Encoded` type) against a schema,
* returning a `Result` that succeeds with the decoded value or fails with a
* {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you already have input typed as the schema's `Encoded` type and want
* schema mismatches returned as `Result.fail` with `SchemaError`.
*
* **Details**
*
* For `unknown` input use {@link decodeUnknownResult}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
* Schema mismatches are returned as `Result.fail` with `SchemaError`.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are returned as `Result.fail`.
* Causes that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @see {@link SchemaParser.decodeResult} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decodeResult = decodeUnknownResult;
/**
* Decodes an `unknown` input against a schema, returning a `Promise` that
* resolves with the decoded value or rejects with a {@link SchemaError} for
* schema mismatches.
*
* **When to use**
*
* Use when you need decoding of unknown input to return a JavaScript `Promise`
* that rejects with `SchemaError` for schema mismatches.
*
* **Details**
*
* For input already typed as the schema's `Encoded` type use
* {@link decodePromise}.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Non-schema failures may reject with a runtime failure instead of
* `SchemaError`.
*
* @see {@link SchemaParser.decodeUnknownPromise} for the adapter that rejects with an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category decoding
* @since 3.10.0
*/
function decodeUnknownPromise(schema, options) {
	const parser = decodeUnknownEffect(schema, options);
	return (input, options) => {
		return runSchemaErrorPromise(parser(input, options));
	};
}
/**
* Decodes a typed input (the schema's `Encoded` type) against a schema,
* returning a `Promise` that resolves with the decoded value or rejects with a
* {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you already have input typed as the schema's `Encoded` type and
* need decoding to return a JavaScript `Promise` that rejects with
* `SchemaError` for schema mismatches.
*
* **Details**
*
* For `unknown` input use `decodeUnknownPromise`.
* Options may be provided either when creating the decoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Non-schema failures may reject with a runtime failure instead of
* `SchemaError`.
*
* @see {@link SchemaParser.decodePromise} for the adapter that rejects with an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category decoding
* @since 3.10.0
*/
const decodePromise = decodeUnknownPromise;
/**
* Decodes an `unknown` input against a schema synchronously, returning the
* decoded value or throwing a {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you need to validate unknown data at a synchronous boundary and want
* schema mismatches to throw `SchemaError`.
*
* **Details**
*
* For input already typed as the schema's `Encoded` type use `decodeSync`.
* Only service-free schemas can be decoded synchronously. For alternatives that
* do not throw on schema mismatches, see `decodeUnknownOption`,
* `decodeUnknownExit`, or `decodeUnknownEffect`. Options may be provided either
* when creating the decoder or when applying it; application options override
* creation options.
*
* **Gotchas**
*
* Non-schema failures may throw a runtime failure instead of `SchemaError`.
*
* **Example** (Decoding with a transformation schema)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const NumberFromString = Schema.NumberFromString
*
* Schema.decodeUnknownSync(NumberFromString)("42") // => 42
* ```
*
* @see {@link SchemaParser.decodeUnknownSync} for the adapter that throws an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function decodeUnknownSync(schema, options) {
	const parser = decodeUnknownEffect(schema, options);
	return (input, options) => {
		return runSchemaErrorSync(parser(input, options));
	};
}
/**
* Decodes a typed input (the schema's `Encoded` type) against a schema
* synchronously, returning the decoded value or throwing a {@link SchemaError}
* for schema mismatches.
*
* **When to use**
*
* Use when you already have input typed as the schema's `Encoded` type and
* want schema mismatches to throw `SchemaError` synchronously.
*
* **Details**
*
* For `unknown` input use `decodeUnknownSync`.
* Only service-free schemas can be decoded synchronously. Options may be
* provided either when creating the decoder or when applying it; application
* options override creation options.
*
* **Gotchas**
*
* Non-schema failures may throw a runtime failure instead of `SchemaError`.
*
* @see {@link SchemaParser.decodeSync} for the adapter that throws an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
const decodeSync = decodeUnknownSync;
/**
* Encodes an `unknown` input against a schema, returning an `Effect` that
* succeeds with the encoded value or fails with a {@link SchemaError}.
*
* **When to use**
*
* Use when you need to encode unknown input in an `Effect` whose failure
* channel is `SchemaError`.
*
* **Details**
*
* Prefer {@link encodeEffect} when the value is already typed as the schema's
* `Type`.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* **Example** (Encoding a value to a string)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* const NumberFromString = Schema.NumberFromString
*
* await Effect.runPromise(Schema.encodeUnknownEffect(NumberFromString)(42)) // => "42"
* ```
*
* @see {@link SchemaParser.encodeUnknownEffect} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownEffect(schema, options) {
	const parser = encodeUnknownEffect$1(schema, options);
	return (input, options) => {
		return fromIssueEffect(parser(input, options));
	};
}
/**
* Encodes a typed input (the schema's `Type`) against a schema, returning an
* `Effect` that succeeds with the encoded value or fails with a
* {@link SchemaError}.
*
* **When to use**
*
* Use when you need to encode input already typed as the schema's `Type` in
* an `Effect` whose failure channel is `SchemaError`.
*
* **Details**
*
* For `unknown` input use {@link encodeUnknownEffect}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* @see {@link SchemaParser.encodeEffect} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const encodeEffect = encodeUnknownEffect;
/**
* Encodes an `unknown` input against a schema synchronously, returning an
* `Exit` that is either a `Success` with the encoded value or a `Failure`.
*
* **When to use**
*
* Use when you need to encode unknown input into an `Exit` and capture schema
* mismatches as `SchemaError`.
*
* **Details**
*
* Only usable with schemas that have no `EncodingServices` requirement. Prefer
* {@link encodeExit} when the value is already typed as the schema's `Type`.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
* Schema mismatches are represented by a `Failure` cause containing
* `SchemaError`.
*
* **Gotchas**
*
* Schema issue fail reasons are wrapped as `SchemaError`. Defects,
* interruptions, and other non-schema reasons remain in the returned `Cause`,
* including when they are mixed with schema issues.
*
* @see {@link SchemaParser.encodeUnknownExit} for the adapter whose failure contains `SchemaIssue.Issue` directly
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownExit(schema, options) {
	const parser = encodeUnknownExit$1(schema, options);
	return (input, options) => {
		return fromIssueExit(parser(input, options));
	};
}
/**
* Encodes a typed input (the schema's `Type`) against a schema synchronously,
* returning an `Exit` that is either a `Success` with the encoded value or a
* `Failure`.
*
* **When to use**
*
* Use when you need to encode already typed schema values into an `Exit` and
* capture schema mismatches as `SchemaError`.
*
* **Details**
*
* Only usable with schemas that have no `EncodingServices` requirement. For
* `unknown` input use {@link encodeUnknownExit}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
* Schema mismatches are represented by a `Failure` cause containing
* `SchemaError`.
*
* **Gotchas**
*
* Schema issue fail reasons are wrapped as `SchemaError`. Defects,
* interruptions, and other non-schema reasons remain in the returned `Cause`,
* including when they are mixed with schema issues.
*
* @see {@link SchemaParser.encodeExit} for the adapter whose failure contains `SchemaIssue.Issue` directly
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const encodeExit = encodeUnknownExit;
/**
* Encodes an `unknown` input against a schema, returning an `Option` that is
* `Some` with the encoded value on success or `None` for schema mismatches.
*
* **When to use**
*
* Use when you do not know the input type statically and only need to know
* whether encoding succeeded.
*
* **Details**
*
* Prefer this over {@link encodeUnknownExit} or {@link encodeUnknownEffect}
* when you don't need error details. For values already typed as the schema's
* `Type` use {@link encodeOption}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `None`. Causes
* that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @stability stable
* @category encoding
* @since 3.10.0
*/
const encodeUnknownOption = encodeUnknownOption$1;
/**
* Encodes a typed input (the schema's `Type`) against a schema, returning an
* `Option` that is `Some` with the encoded value on success or `None` for schema
* mismatches.
*
* **When to use**
*
* Use when you already have a value typed as the schema's `Type` and only need
* to know whether encoding succeeded.
*
* **Details**
*
* For `unknown` input use {@link encodeUnknownOption}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are converted to `None`. Causes
* that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @stability stable
* @category encoding
* @since 3.10.0
*/
const encodeOption = encodeOption$1;
/**
* Encodes an `unknown` input against a schema, returning a `Result` that
* succeeds with the encoded value or fails with a {@link SchemaError} for schema
* mismatches.
*
* **When to use**
*
* Use when you do not know the input type statically and want schema mismatches
* returned as `Result.fail` with `SchemaError`.
*
* **Details**
*
* For values already typed as the schema's `Type` use {@link encodeResult}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
* Schema mismatches are returned as `Result.fail` with `SchemaError`.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are returned as `Result.fail`.
* Causes that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @see {@link SchemaParser.encodeUnknownResult} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownResult(schema, options) {
	const parser = encodeUnknownResult$1(schema, options);
	return (input, options) => {
		return mapError$1(parser(input, options), (issue) => new SchemaError(issue));
	};
}
/**
* Encodes a typed input (the schema's `Type`) against a schema, returning a
* `Result` that succeeds with the encoded value or fails with a
* {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you already have a value typed as the schema's `Type` and want schema
* mismatches returned as `Result.fail` with `SchemaError`.
*
* **Details**
*
* For `unknown` input use {@link encodeUnknownResult}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
* Schema mismatches are returned as `Result.fail` with `SchemaError`.
*
* **Gotchas**
*
* Only causes made entirely of schema issues are returned as `Result.fail`.
* Causes that contain defects, interruptions, or other non-schema reasons throw
* instead.
*
* @see {@link SchemaParser.encodeResult} for the adapter that fails with `SchemaIssue.Issue` directly
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const encodeResult = encodeUnknownResult;
/**
* Encodes an `unknown` input against a schema, returning a `Promise` that
* resolves with the encoded value or rejects with a {@link SchemaError} for
* schema mismatches.
*
* **When to use**
*
* Use when you need encoding of unknown input to return a JavaScript `Promise`
* that rejects with `SchemaError` for schema mismatches.
*
* **Details**
*
* For values already typed as the schema's `Type` use {@link encodePromise}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Non-schema failures may reject with a runtime failure instead of
* `SchemaError`.
*
* @see {@link SchemaParser.encodeUnknownPromise} for the adapter that rejects with an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category encoding
* @since 3.10.0
*/
function encodeUnknownPromise(schema, options) {
	const parser = encodeUnknownEffect(schema, options);
	return (input, options) => {
		return runSchemaErrorPromise(parser(input, options));
	};
}
/**
* Encodes a typed input (the schema's `Type`) against a schema, returning a
* `Promise` that resolves with the encoded value or rejects with a
* {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you already have a value typed as the schema's `Type` and need
* encoding to return a JavaScript `Promise` that rejects with `SchemaError` for
* schema mismatches.
*
* **Details**
*
* For `unknown` input use {@link encodeUnknownPromise}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Non-schema failures may reject with a runtime failure instead of
* `SchemaError`.
*
* @see {@link SchemaParser.encodePromise} for the adapter that rejects with an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category encoding
* @since 3.10.0
*/
const encodePromise = encodeUnknownPromise;
/**
* Encodes an `unknown` input against a schema synchronously, throwing a
* {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you need to serialize unknown data at a synchronous boundary and
* want schema mismatches to throw `SchemaError`.
*
* **Details**
*
* For alternatives that do not throw on schema mismatches, see
* {@link encodeUnknownOption}, {@link encodeUnknownExit}, or
* {@link encodeUnknownEffect}. For values already typed as the schema's `Type`
* use {@link encodeSync}. Options may be provided either when creating the
* encoder or when applying it; application options override creation options.
*
* **Gotchas**
*
* Non-schema failures may throw a runtime failure instead of `SchemaError`.
*
* @see {@link SchemaParser.encodeUnknownSync} for the adapter that throws an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function encodeUnknownSync(schema, options) {
	const parser = encodeUnknownEffect(schema, options);
	return (input, options) => {
		return runSchemaErrorSync(parser(input, options));
	};
}
/**
* Encodes a typed input (the schema's `Type`) against a schema synchronously,
* throwing a {@link SchemaError} for schema mismatches.
*
* **When to use**
*
* Use when you already have a value typed as the schema's `Type` and want
* schema mismatches to throw `SchemaError` synchronously.
*
* **Details**
*
* For `unknown` input use {@link encodeUnknownSync}.
* Options may be provided either when creating the encoder or when applying it;
* application options override creation options.
*
* **Gotchas**
*
* Non-schema failures may throw a runtime failure instead of `SchemaError`.
*
* @see {@link SchemaParser.encodeSync} for the adapter that throws an `Error` whose cause is `SchemaIssue.Issue`
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
const encodeSync = encodeUnknownSync;
/**
* Creates a schema from an AST (Abstract Syntax Tree) node.
*
* **Details**
*
* This is the fundamental constructor for all schemas in the Effect Schema
* library. It takes an AST node and wraps it in a fully-typed schema that
* preserves all type information and provides the complete schema API.
*
* The `make` function is used internally to create all primitive schemas like
* `String`, `Number`, `Boolean`, etc., as well as more complex schemas. It's
* the bridge between the untyped AST representation and the strongly-typed
* schema.
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const make = make$3;
/**
* Checks whether a value is a `Schema`.
*
* @stability stable
* @category guards
* @since 3.10.0
*/
function isSchema(u) {
	return hasProperty(u, TypeId) && u[TypeId] === TypeId;
}
/**
* Creates an exact optional key schema for struct fields. Unlike `optional`,
* this creates exact optional properties (not `| undefined`) that can be
* completely omitted from the object.
*
* **Example** (Creating a struct with optional key)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Struct({
*   name: Schema.String,
*   age: Schema.optionalKey(Schema.Number)
* })
*
* // Type: { readonly name: string; readonly age?: number }
* type Person = typeof schema["Type"]
* ```
*
* @stability stable
* @category combinators
* @since 4.0.0
*/
const optionalKey = /*#__PURE__*/ lambda((schema) => make(optionalKey$1(schema.ast), { schema }));
/**
* Reverses `optionalKey` and returns the inner required schema.
*
* **When to use**
*
* Use to remove optional-key wrapping from a schema field that was previously
* wrapped with {@link optionalKey}.
*
* @stability stable
* @category combinators
* @since 4.0.0
*/
const requiredKey = /*#__PURE__*/ lambda((self) => self.schema);
/**
* Marks a struct field as optional, allowing the key to be absent or
* `undefined`.
*
* **Details**
*
* The resulting property may be absent or explicitly set to `undefined`.
* Equivalent to `optionalKey(UndefinedOr(S))`.
*
* Use {@link optionalKey} instead if you want exact optional semantics (absent
* only, not `undefined`).
*
* **Example** (Defining an optional field accepting undefined)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Struct({
*   name: Schema.String,
*   age: Schema.optional(Schema.Number)
* })
*
* // { readonly name: string; readonly age?: number | undefined }
* type Person = typeof schema.Type
* ```
*
* @stability stable
* @category combinators
* @since 3.10.0
*/
const optional = /*#__PURE__*/ lambda((self) => {
	const schema = UndefinedOr(self);
	return make(optional$1(self.ast), { schema });
});
/**
* Reverses `optional` and returns the inner schema.
*
* **When to use**
*
* Use to remove optional wrapping from a schema field that was previously
* wrapped with {@link optional}.
*
* **Details**
*
* This also unwraps the `UndefinedOr` member added by `optional`.
*
* @stability stable
* @category combinators
* @since 3.10.0
*/
const required = /*#__PURE__*/ lambda((self) => self.schema.members[0]);
/**
* Makes a struct field mutable (removes the `readonly` modifier on the property).
* Use {@link readonlyKey} to reverse.
*
* @stability stable
* @category combinators
* @since 4.0.0
*/
const mutableKey = /*#__PURE__*/ lambda((schema) => make(mutableKey$1(schema.ast), { schema }));
/**
* Reverses `mutableKey` and returns the inner readonly schema.
*
* **When to use**
*
* Use to remove mutable-key wrapping from a schema field that was previously
* wrapped with {@link mutableKey}.
*
* @stability stable
* @category combinators
* @since 4.0.0
*/
const readonlyKey = /*#__PURE__*/ lambda((self) => self.schema);
/**
* Extracts the type-side schema: sets `Encoded` to equal the decoded `Type`,
* discarding the encoding transformation path.
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
const toType = /*#__PURE__*/ lambda((schema) => make(toType$1(schema.ast), { schema }));
/**
* Extracts the encoded-side schema: sets `Type` to equal the `Encoded`,
* discarding the decoding transformation path.
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
const toEncoded = /*#__PURE__*/ lambda((schema) => make(toEncoded$1(schema.ast), { schema }));
const FlipTypeId = "~effect/Schema/flip";
function isFlip$(schema) {
	return hasProperty(schema, FlipTypeId) && schema[FlipTypeId] === FlipTypeId;
}
function flip(schema) {
	if (isFlip$(schema)) return schema.schema.rebuild(flip$1(schema.ast));
	return make(flip$1(schema.ast), {
		[FlipTypeId]: FlipTypeId,
		schema
	});
}
/**
* Creates a schema for a single literal value (string, number, bigint, boolean, or null).
*
* **Example** (Defining a string literal)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Literal("hello")
* // Type: Schema.Literal<"hello">
* Schema.decodeSync(schema)("hello") // => "hello"
* ```
*
* @see {@link Literals} for a schema that represents a union of literals.
* @see {@link tag} for a schema that represents a literal value that can be
* used as a discriminator field in tagged unions and has a constructor default.
* @stability stable
* @category constructors
* @since 3.10.0
*/
function Literal(literal) {
	const out = make(new Literal$1(literal), {
		literal,
		transform(to) {
			return out.pipe(decodeTo(Literal(to), {
				decode: transform(() => to),
				encode: transform(() => literal)
			}));
		}
	});
	return out;
}
function templateLiteralParts(parts) {
	return parts.map((part) => isSchema(part) ? part.ast : new Literal$1(part));
}
/**
* Creates a schema that validates strings against a fixed-length tuple of
* template literal parts.
*
* **When to use**
*
* Use when the decoded value should remain the matched string and you do not
* need the individual template parts parsed into a tuple.
*
* **Details**
*
* Each part can be a literal `string`, `number`, or `bigint`, or a schema whose
* encoded type is `string`, `number`, or `bigint`. Checks on string, number,
* and bigint schema parts are applied while matching each segment.
*
* **Gotchas**
*
* Use an inline tuple or `as const` for `parts`. Widened arrays and open-ended
* tuples are unsupported despite being accepted by the signature.
*
* Parts must not contain encodings, including inside unions or nested templates.
* Construction throws for transformed parts even when their decoded and encoded
* types are the same. Use {@link TemplateLiteralParser} to decode transformed parts.
* Brands and supported checks without encodings remain valid.
*
* **Example** (Defining a URL path pattern)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.TemplateLiteral(["/user/", Schema.Number])
* Schema.is(schema)("/user/123") // => true
* ```
*
* @see {@link TemplateLiteralParser} for a schema that also parses matched parts into a tuple.
* @stability stable
* @category constructors
* @since 3.10.0
*/
function TemplateLiteral(parts) {
	return make(new TemplateLiteral$1(templateLiteralParts(parts)), { parts });
}
/**
* Parses strings into typed tuples using a fixed-length tuple of template
* literal parts.
*
* **When to use**
*
* Use to validate a template literal string and decode the matched parts into
* typed values.
*
* **Details**
*
* Unlike {@link TemplateLiteral}, this schema decodes the matched string into a
* readonly tuple with one element per schema part. Checks on string, number,
* and bigint schema parts are applied while matching each segment.
* The source template uses the encoded sides of the parts; the tuple retains
* their transformations, checks, and decoding and encoding service requirements.
*
* **Gotchas**
*
* Use an inline tuple or `as const` for `parts`. Widened arrays and open-ended
* tuples are unsupported despite being accepted by the signature.
*
* Ambiguous templates use greedy segmentation with backtracking. Encoding a
* tuple and decoding the resulting string can therefore produce a different
* tuple when a segment contains a separator used by the template.
*
* **Example** (Parsing path parameters)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.TemplateLiteralParser(["/user/", Schema.NumberFromString])
* Schema.decodeSync(schema)("/user/42") // => ["/user/", 42]
* ```
*
* @see {@link TemplateLiteral} for a validation-only version that keeps the string encoded.
* @stability stable
* @category constructors
* @since 3.10.0
*/
function TemplateLiteralParser(parts) {
	return make(templateLiteralParser(templateLiteralParts(parts)), { parts });
}
/**
* Creates a schema from a TypeScript enum or an object mapping names to string or number values.
* Validates that the input is one of those values. Numeric values must be finite.
*
* **Gotchas**
*
* Throws when a numeric member is `NaN`, `Infinity`, or `-Infinity`.
*
* **Example** (Defining a direction enum)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* enum Direction {
*   Up = "Up",
*   Down = "Down"
* }
*
* const schema = Schema.Enum(Direction)
* Schema.decodeSync(schema)(Direction.Up) // => "Up"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function Enum(enums) {
	return make(new Enum$1(Object.keys(enums).filter((key) => typeof enums[enums[key]] !== "number").map((key) => [key, enums[key]])), { enums });
}
/**
* Schema for the `never` type. Always fails validation — no value satisfies it.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Never = /*#__PURE__*/ make(never);
/**
* Schema for the `any` type. Accepts any value without validation.
*
* @see {@link Unknown} for a safer alternative that uses `unknown`.
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Any = /*#__PURE__*/ make(any);
/**
* Schema for the `unknown` type. Accepts any value without validation.
*
* **When to use**
*
* Use as a top schema when you need to accept any input while preserving
* TypeScript's `unknown` safety at use sites.
*
* @see {@link Any} for the `any` variant.
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Unknown = /*#__PURE__*/ make(unknown);
/**
* Schema for the `null` literal. Validates that the input is strictly `null`.
*
* @see {@link NullOr} for a union with another schema.
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Null = /*#__PURE__*/ make(null_);
/**
* Schema for the `undefined` literal. Validates that the input is strictly `undefined`.
*
* @see {@link UndefinedOr} for a union with another schema.
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Undefined = /*#__PURE__*/ make(undefined_);
/**
* Schema for `string` values. Validates that the input is `typeof` `"string"`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const String = /*#__PURE__*/ make(string);
/**
* Schema for `string & {}`. Validates that the input is `typeof` `"string"`.
*
* **When to use**
*
* Use with {@link Union} and {@link Literals} when a value may be any string
* and known literals should stay available for editor autocomplete.
*
* **Details**
*
* `string & {}` stays alongside string literals in a union, so editors keep
* suggesting those literals. Any string still passes validation. Read the
* literals from the {@link Literals} member.
*
* **Example** (Suggesting known HTTP methods)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const Method = Schema.Union([
*   Schema.StringForLiteralAutocomplete,
*   Schema.Literals(["GET", "POST"])
* ])
*
* // Type: "GET" | "POST" | (string & {})
* Method.make("PATCH") // => "PATCH"
* Method.members[1].literals // => ["GET", "POST"]
* ```
*
* @see {@link String} for a schema whose type is plain `string`.
* @see {@link Literals} for the known literals to include in the union.
* @stability stable
* @category schemas
* @since 4.0.0
*/
const StringForLiteralAutocomplete = String;
/**
* Schema for `number` values, including `NaN`, `Infinity`, and `-Infinity`.
*
* **Details**
*
* Default JSON serializer:
*
* - Finite numbers are serialized as numbers.
* - Non-finite values are serialized as strings (`"NaN"`, `"Infinity"`, `"-Infinity"`).
*
* @see {@link Finite} for a schema that excludes non-finite values.
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Number = /*#__PURE__*/ make(number);
/**
* Schema for `boolean` values. Validates that the input is `typeof` `"boolean"`.
*
* **When to use**
*
* Use to validate values that are already JavaScript booleans.
*
* @see {@link BooleanFromBit} for a schema that decodes bit literals `0` or `1` into a boolean
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Boolean = /*#__PURE__*/ make(boolean);
/**
* Schema for `symbol` values. Validates that the input is `typeof` `"symbol"`.
*
* @see {@link UniqueSymbol} for a schema that matches a specific symbol.
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Symbol = /*#__PURE__*/ make(symbol);
/**
* Schema for `bigint` values. Validates that the input is `typeof` `"bigint"`.
*
* **When to use**
*
* Use when the input is already a bigint and the schema should validate and
* preserve bigint values without parsing from another representation.
*
* @see {@link BigIntFromString} for parsing string input into a bigint
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const BigInt = /*#__PURE__*/ make(bigInt);
/**
* Schema for a TypeScript `void` return value.
*
* **When to use**
*
* Use when you need to model the return value of a function, RPC, or endpoint
* whose result is intentionally ignored.
*
* **Details**
*
* Runtime parsing accepts any present value and discards it, producing
* `undefined`. The public decoded and encoded TypeScript representation remains
* `void`, so typed construction, decoding, and encoding APIs are still modeled
* as `void`.
*
* @see {@link Undefined} for a schema that matches only the exact `undefined` value.
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Void = /*#__PURE__*/ make(void_$1);
/**
* Schema for the `object` type. Validates that the input is a non-null object or function
* (i.e. `typeof value === "object" && value !== null || typeof value === "function"`).
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const ObjectKeyword = /*#__PURE__*/ make(objectKeyword);
/**
* Creates a schema for a specific symbol. Only that exact symbol satisfies the schema.
*
* **Gotchas**
*
* Only globally registered symbols have a JSON encoding. Their canonical JSON
* form is the exact string returned by `String(symbol)`. A local symbol cannot
* be encoded as JSON.
*
* **Example** (Defining a specific symbol)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const mySymbol = Symbol.for("mySymbol")
* const schema = Schema.UniqueSymbol(mySymbol)
* Schema.decodeSync(schema)(mySymbol) === mySymbol // => true
* ```
*
* @see {@link Symbol} for a schema that accepts any symbol.
* @stability stable
* @category constructors
* @since 4.0.0
*/
function UniqueSymbol(symbol) {
	return make(new UniqueSymbol$1(symbol));
}
function makeStruct(ast, fields) {
	return make(ast, {
		fields,
		mapFields(f, options) {
			const fields = f(this.fields);
			return makeStruct(struct(fields, options?.unsafePreserveChecks ? this.ast.checks : void 0), fields);
		}
	});
}
/**
* Defines a struct schema from a map of field schemas.
*
* **Details**
*
* Each field value is a schema. Use {@link optionalKey} or {@link optional} to
* mark fields as optional, and {@link mutableKey} to mark them as mutable.
* Field definitions are discovered from own enumerable string and symbol
* properties of `fields`. Non-enumerable and inherited definitions are ignored.
*
* The resulting schema's `Type` is a readonly object type with the fields'
* decoded types. The `Encoded` form mirrors the field schemas' encoded types.
* Declared fields on the input may be non-enumerable or inherited and are copied
* to own properties in the output. The `__proto__` field is accepted only when
* it is an own property.
* Parsing does not guarantee that output keys retain their input order.
*
* **Example** (Defining a basic struct)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const Person = Schema.Struct({
*   name: Schema.String,
*   age: Schema.Number,
*   email: Schema.optionalKey(Schema.String)
* })
*
* // { readonly name: string; readonly age: number; readonly email?: string }
* type Person = typeof Person.Type
*
* Schema.decodeUnknownSync(Person)({ name: "Alice", age: 30 }) // => { name: "Alice", age: 30 }
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function Struct(fields) {
	return makeStruct(struct(fields, void 0), fields);
}
/**
* Adds fields to a struct schema through a struct-mapping lambda.
*
* **When to use**
*
* Use to add the same fields to an existing struct or every struct member of a
* union.
*
* **Details**
*
* This is a shortcut for `MyStruct.mapFields(Struct.assign(fields))`.
*
* **Example** (Adding fields to a union of structs)
*
* ```ts import.meta.vitest
* import { Schema, Tuple } from "effect"
*
* // Add a new field to all members of a union of structs
* const schema = Schema.Union([
*   Schema.Struct({ a: Schema.String }),
*   Schema.Struct({ b: Schema.Number })
* ]).mapMembers(Tuple.map(Schema.fieldsAssign({ c: Schema.Number })))
* Schema.decodeSync(schema)({ a: "a", c: 1 }) // => { a: "a", c: 1 }
* ```
*
* @stability stable
* @category combinators
* @since 4.0.0
*/
function fieldsAssign(fields) {
	return lambda((struct) => struct.mapFields(assign(fields)));
}
const canonicalPropertyKey = (key) => typeof key === "symbol" ? key : globalThis.String(key);
/**
* Renames struct keys in the encoded form without changing the decoded type.
*
* **Details**
*
* Takes a partial mapping `{ decodedKey: encodedKey }` and produces a
* transformation schema that decodes from the renamed keys and encodes back to
* the renamed keys. Keys not present in the mapping are left unchanged.
* If two existing fields would produce the same encoded key, construction
* fails.
* Only own enumerable string and symbol properties of the schema's `fields`
* define fields to rename. Non-enumerable and inherited field definitions are
* ignored. For each selected field, an own entry in `mapping` is used even if
* that entry is non-enumerable; inherited mapping entries are ignored.
*
* **Example** (Renaming `name` to `full_name` in the encoded form)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const Person = Schema.Struct({ name: Schema.String, age: Schema.Number })
* const Encoded = Person.pipe(Schema.encodeKeys({ name: "full_name" }))
*
* // Decodes { full_name: "Alice", age: 30 } → { name: "Alice", age: 30 }
* Schema.decodeUnknownSync(Encoded)({ full_name: "Alice", age: 30 }) // => { name: "Alice", age: 30 }
* ```
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function encodeKeys(mapping) {
	return function(self) {
		const fields = {};
		const appliedMapping = Object.create(null);
		const reverseMapping = Object.create(null);
		const seenEncodedKeys = /* @__PURE__ */ new Set();
		for (const k of ownEnumerableKeys(self.fields)) {
			const encoded = toEncoded(self.fields[k]);
			const hasMapping = Object.hasOwn(mapping, k);
			const encodedKey = hasMapping ? mapping[k] : k;
			const canonical = canonicalPropertyKey(encodedKey);
			if (seenEncodedKeys.has(canonical)) throw new globalThis.Error(`Duplicate encoded keys: ${formatPropertyKey(encodedKey)}`);
			seenEncodedKeys.add(canonical);
			assignProperty(fields, encodedKey, encoded);
			if (hasMapping) {
				appliedMapping[k] = encodedKey;
				reverseMapping[encodedKey] = k;
			}
		}
		return Struct(fields).pipe(decodeTo(self, transform$1({
			decode: renameKeys(reverseMapping),
			encode: renameKeys(appliedMapping)
		})));
	};
}
/**
* Adds derived fields to a struct schema during decoding.
*
* **Details**
*
* Each new field is derived from the decoded struct value via a function that
* returns `Option`. On encoding the derived fields are stripped. This allows
* computed or enriched fields to live in the decoded type without appearing in
* the encoded form.
* Existing and added field definitions use own enumerable string and symbol
* properties; non-enumerable and inherited definitions are ignored. Derivation
* functions are looked up by the selected field names and may be non-enumerable
* or inherited.
*
* **Example** (Adding a computed `fullName` field)
*
* ```ts import.meta.vitest
* import { Option, Schema } from "effect"
*
* const Person = Schema.Struct({ first: Schema.String, last: Schema.String })
* const Extended = Person.pipe(
*   Schema.extendTo(
*     { fullName: Schema.String },
*     { fullName: (p) => Option.some(`${p.first} ${p.last}`) }
*   )
* )
*
* const alice = Schema.decodeUnknownSync(Extended)({ first: "Alice", last: "Smith" })
* alice.fullName // => "Alice Smith"
* ```
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function extendTo(fields, derive) {
	return (self) => {
		const to = Struct({
			...map$1(self.fields, toType),
			...fields
		});
		const keys = ownEnumerableKeys(fields);
		return self.pipe(decodeTo(to, transform$1({
			decode: (input) => {
				const out = { ...input };
				for (const k of keys) {
					const o = (0, derive[k])(input);
					if (isSome(o)) assignProperty(out, k, o.value);
				}
				return out;
			},
			encode: (input) => {
				const out = { ...input };
				for (const k of keys) delete out[k];
				return out;
			}
		})));
	};
}
/**
* Defines a record schema whose dynamic properties are selected by a key schema
* and decoded with a value schema.
*
* **Details**
*
* For dynamic keys, the key schema selects matching own properties and the
* value schema decodes or encodes only those selected properties. Checks on
* string, number, symbol, and template literal key schemas narrow which
* properties are selected.
*
* For transformed key schemas, property selection is based on encoded property
* names before the selected key is decoded.
*
* **Gotchas**
*
* Dynamic records reject value schemas wrapped with {@link optionalKey} or
* {@link optional}. Index signatures already allow keys to be absent; use
* {@link UndefinedOr} when existing entries may contain `undefined`. Optional
* value schemas remain valid for finite literal keys, which become declared
* properties.
*
* When decoded or encoded key transformations produce the same property key,
* sequential parsing applies selected own properties in selection order, so
* the later selected property overwrites the earlier value. Dynamic key
* selection always examines own properties. Finite literal and enum keys are
* declared fields and may therefore be inherited. Output key order is not
* guaranteed.
*
* **Example** (Defining a string-keyed record of numbers)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Record(Schema.String, Schema.Number)
*
* // { readonly [x: string]: number }
* type R = typeof schema.Type
*
* Schema.decodeUnknownSync(schema)({ a: 1, b: 2 }) // => { a: 1, b: 2 }
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function Record(key, value) {
	return make(record(key.ast, value.ast), {
		key,
		value
	});
}
/**
* Extends a struct schema with a fixed-length tuple of record schemas, producing
* a schema whose decoded type intersects the struct and all records.
*
* **Gotchas**
*
* Keep `records` as a tuple using an inline literal or `as const`. Widened arrays
* and open-ended tuples are unsupported and can lose inferred index signatures.
*
* The base schema must have an object-shaped encoded type. Whole-object
* transformations are not supported, even with an empty rest array. Apply
* transformations such as `Schema.fromJsonString` to the completed
* `StructWithRest` schema instead. Object-shaped encoded types alone do not
* guarantee compatibility: unsupported encodings are still rejected at runtime.
* Transformations on individual fields remain supported.
*
* TypeScript index signatures also apply to fixed keys. `StructWithRest` does
* not reject incompatible fixed fields at the call site; use
* `StructWithRest.ValidateRecords` when you want an explicit type-level
* compatibility check.
*
* **Example** (Defining structs with string-indexed extra keys)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.StructWithRest(
*   Schema.Struct({ id: Schema.Number }),
*   [Schema.Record(Schema.String, Schema.Number)]
* )
*
* // { readonly id: number, readonly [x: string]: number }
* type T = typeof schema.Type
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function StructWithRest(schema, records) {
	return make(structWithRest(schema.ast, records.map(getAST)), {
		schema,
		records
	});
}
function makeTuple(ast, elements) {
	return make(ast, {
		elements,
		mapElements(f, options) {
			const elements = f(this.elements);
			return makeTuple(tuple(elements, options?.unsafePreserveChecks ? this.ast.checks : void 0), elements);
		}
	});
}
/**
* Defines a tuple schema from a fixed-length tuple of element schemas.
*
* **Gotchas**
*
* Use an inline tuple or `as const`. Widened arrays and open-ended tuples are
* unsupported despite being accepted by the signature.
*
* **Example** (Defining a pair of string and number)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Tuple([Schema.String, Schema.Number])
*
* Schema.decodeUnknownSync(schema)(["hello", 42]) // => ["hello", 42]
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function Tuple(elements) {
	return makeTuple(tuple(elements), elements);
}
/**
* Extends a fixed-length tuple schema with a variadic rest segment.
*
* **Details**
*
* The `rest` argument must be a non-empty fixed-length tuple of schemas.
*
* The resulting tuple starts with the fixed elements from `schema`. The first
* schema in `rest` is the repeatable element schema, and any additional schemas
* in `rest` are required trailing tuple elements after the variadic segment. For
* example, `[Schema.Boolean, Schema.String]` represents zero or more booleans
* followed by a final string.
*
* **Example** (Defining tuples with rest elements)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* // [string, number, ...boolean[]]
* const schema = Schema.TupleWithRest(
*   Schema.Tuple([Schema.String, Schema.Number]),
*   [Schema.Boolean]
* )
*
* Schema.decodeUnknownSync(schema)(["hello", 1, true, false]) // => ["hello", 1, true, false]
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function TupleWithRest(schema, rest) {
	return make(tupleWithRest(schema.ast, rest.map(getAST)), {
		schema,
		rest
	});
}
/**
* @category constructors
* @since 4.0.0
*/
const ArraySchema = /*#__PURE__*/ lambda((schema) => make(new Arrays(false, [], [schema.ast]), { value: schema }));
/** @internal */
function withArrayLengthConstraints(self, minimum, maximum) {
	if (minimum !== void 0 && maximum !== void 0) return self.check(isBetweenLength(minimum, maximum));
	if (minimum !== void 0) return self.check(isMinLength(minimum));
	if (maximum !== void 0) return self.check(isMaxLength(maximum));
	return self;
}
/**
* Defines a non-empty `ReadonlyArray` schema — at least one element required.
* Type is `readonly [T, ...T[]]`.
*
* **Example** (Defining a non-empty array of numbers)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.NonEmptyArray(Schema.Number)
*
* Schema.decodeUnknownSync(schema)([1, 2, 3]) // => [1, 2, 3]
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const NonEmptyArray = /*#__PURE__*/ lambda((schema) => make(new Arrays(false, [schema.ast], [schema.ast]), { value: schema }));
/**
* Creates a schema that accepts either a value decoded by `schema` or an array
* decoded by `Schema.Array(schema)`, then returns an array.
*
* **When to use**
*
* Use to accept input that may be provided either as one item or as an array,
* while normalizing decoded values to a readonly array.
*
* **Details**
*
* During encoding, one-element arrays are encoded as the single element. Empty
* arrays and arrays with two or more elements are encoded as arrays.
*
* **Gotchas**
*
* The single-value branch is tried before the array branch. If `schema` itself
* accepts arrays, an array input can be treated as one value and wrapped in a
* one-element array.
*
* @see {@link Array} for accepting only array input
* @see {@link NonEmptyArray} for requiring at least one decoded element
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function ArrayEnsure(schema) {
	const many = ArraySchema(schema);
	const to = ArraySchema(toType(schema));
	const one = decodeTo(Tuple([Unknown]), transform$1({
		decode: (value) => [value],
		encode: ([value]) => value
	}))(schema);
	return make(Union([one, many]).pipe(decodeTo(to)).ast, {
		from: Union([schema, many]),
		to
	});
}
/**
* Returns a new array schema that ensures all elements are unique.
*
* **Details**
*
* The equivalence used to determine uniqueness is the one provided by
* `Schema.toEquivalence(item)`.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function UniqueArray(item) {
	return ArraySchema(item).check(isUnique());
}
/**
* Makes an array or tuple schema mutable, removing the `readonly` modifier.
*
* **Gotchas**
*
* This combinator does not support an encoding attached to the array or tuple
* node and throws if one is present. Encodings on element schemas are
* supported.
*
* **Example** (Defining mutable arrays)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.mutable(Schema.Array(Schema.Number))
*
* // number[]   (mutable)
* type T = typeof schema.Type
* const value: T = [1, 2]
* value.push(3)
* value // => [1, 2, 3]
* ```
*
* @stability stable
* @category transforming
* @since 3.10.0
*/
const mutable = /*#__PURE__*/ lambda((schema) => make(mutable$1(schema.ast), { schema }));
function makeUnion(ast, members) {
	return make(ast, {
		members,
		mapMembers(f, options) {
			const members = f(this.members);
			return makeUnion(union(members, this.ast.options, options?.unsafePreserveChecks ? this.ast.checks : void 0), members);
		}
	});
}
/**
* Creates a union schema from a fixed-length tuple of member schemas. Members
* are tested in order; the first match is returned.
*
* **Details**
*
* Optionally, specify `mode`:
* - `"anyOf"` (default) — matches if any member matches.
* - `"oneOf"` — matches if exactly one member matches.
*
* **Gotchas**
*
* Use an inline tuple or `as const`. Widened arrays, such as `Object.values(...)`
* or `.map(...)` results, and open-ended tuples are unsupported despite being
* accepted by the signature.
*
* **Example** (Defining a string or number union)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Union([Schema.String, Schema.Number])
*
* Schema.decodeUnknownSync(schema)("hello") // => "hello"
* Schema.decodeUnknownSync(schema)(42) // => 42
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function Union(members, options) {
	return makeUnion(union(members, options, void 0), members);
}
/**
* Creates a union schema from a fixed-length tuple of literal values.
*
* **Gotchas**
*
* Use an inline tuple or `as const` to preserve positions for `mapMembers` and
* `transform`. Widened arrays and open-ended tuples are unsupported.
*
* **Example** (Defining status codes)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Literals(["active", "inactive", "pending"])
* Schema.decodeSync(schema)("active") // => "active"
* ```
*
* @see {@link Literal} for a schema that represents a single literal.
* @stability stable
* @category constructors
* @since 4.0.0
*/
function Literals(literals) {
	const members = literals.map(Literal);
	return make(union(members, void 0, void 0), {
		literals,
		members,
		mapMembers(f) {
			return Union(f(this.members));
		},
		pick(literals) {
			return Literals(literals);
		},
		transform(to) {
			return Union(members.map((member, index) => member.transform(to[index])));
		}
	});
}
/**
* Creates a union schema of `S | null`.
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const NullOr = /*#__PURE__*/ lambda((self) => Union([self, Null]));
/**
* Creates a union schema of `S | undefined`.
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const UndefinedOr = /*#__PURE__*/ lambda((self) => Union([self, Undefined]));
/**
* Creates a union schema of `S | null | undefined`.
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const NullishOr = /*#__PURE__*/ lambda((self) => Union([
	self,
	Null,
	Undefined
]));
/**
* Creates a suspended schema that defers evaluation until needed. This is
* essential for creating recursive schemas where a schema references itself,
* preventing infinite recursion during schema definition.
*
* **Example** (Defining recursive tree schemas)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* interface Tree {
*   readonly value: number
*   readonly children: ReadonlyArray<Tree>
* }
*
* const Tree = Schema.Struct({
*   value: Schema.Number,
*   children: Schema.Array(Schema.suspend((): Schema.Codec<Tree> => Tree))
* })
* Schema.decodeSync(Tree)({ value: 1, children: [] }) // => { value: 1, children: [] }
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function suspend(f) {
	return make(new Suspend(() => f().ast));
}
/**
* Attaches one or more filter checks to a schema without changing the
* TypeScript type.
*
* **Example** (Adding checks to a schema)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const AgeSchema = Schema.Finite.pipe(
*   Schema.check(Schema.isGreaterThanOrEqualTo(0), Schema.isLessThanOrEqualTo(120))
* )
* Schema.is(AgeSchema)(42) // => true
* Schema.is(AgeSchema)(121) // => false
* ```
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
function check(...checks) {
	return (self) => self.check(...checks);
}
/**
* Narrows the TypeScript type of a schema's output via a type guard predicate,
* attaching the guard as a runtime filter check.
*
* **Details**
*
* The `annotations` parameter annotates the filter created by the refinement.
* With the default formatter, failed refinements use `message` first,
* `expected` second, and `<filter>` when neither is provided. `identifier`
* names type-level failures before the refinement runs; it does not name the
* failed refinement itself.
*
* @stability stable
* @category filtering
* @since 3.10.0
*/
function refine(refinement, annotations) {
	return (schema) => make(appendChecks(schema.ast, [makeFilterByGuard(refinement, annotations)]), { schema });
}
/**
* Intersects a schema's output type with `Brand.Brand<B>` to prevent accidental
* mixing of structurally identical types.
*
* **When to use**
*
* Use to make values decoded by an existing schema nominally distinct when the
* schema already carries the runtime validation you need.
*
* **Gotchas**
*
* - `identifier` must be a single concrete string literal. Widened strings,
*   unions, and open template literal types are rejected.
* - `brand` only narrows the TypeScript output type. It does not change the
*   schema's runtime AST or add runtime checks.
* - Schema representations and generated schema code omit the brand. Reapply
*   `brand` after rebuilding or generating a schema when the nominal type is
*   still required.
*
* @see {@link fromBrand} for applying a Brand constructor's checks along with its branded type
*
* @stability stable
* @category branding
* @since 3.10.0
*/
function brand(identifier) {
	return (schema) => make(schema.ast, {
		schema,
		identifier
	});
}
/**
* Creates a branded schema from a {@link Brand.Constructor}, applying the
* constructor's checks and branded type to the underlying schema.
*
* **When to use**
*
* Use to reuse the checks from a constructor with one concrete brand key.
*
* **Gotchas**
*
* `identifier` must match the constructor's only brand key. Apply `fromBrand`
* repeatedly to compose distinct brands, and use {@link Union} to represent
* alternatives.
*
* @see {@link brand} for adding a brand without constructor checks
*
* @stability stable
* @category branding
* @since 3.10.0
*/
function fromBrand(identifier, ctor) {
	return (self) => (ctor.checks ? self.check(...ctor.checks) : self).pipe(brand(identifier));
}
/**
* Intercepts the decoding pipeline of a schema.
*
* **Details**
*
* The provided function receives the current decoding `Effect` and `ParseOptions`,
* and returns a new `Effect` — potentially adding service requirements (`RD`),
* recovering from errors, or augmenting the result.
*
* **Example** (Logging decode failures)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* const events: Array<string> = []
* const Logged = Schema.String.pipe(
*   Schema.middlewareDecoding((effect) =>
*     Effect.tapError(effect, () => Effect.sync(() => events.push("decode failed")))
*   )
* )
* Effect.runSync(Effect.result(Schema.decodeUnknownEffect(Logged)(42)))
* events // => ["decode failed"]
* ```
*
* @see {@link catchDecoding} for a simpler error-recovery variant
* @stability stable
* @category decoding
* @since 4.0.0
*/
function middlewareDecoding(decode) {
	return (schema) => make(middlewareDecoding$1(schema.ast, new Middleware(decode, identity)), { schema });
}
/**
* Intercepts the encoding pipeline of a schema.
*
* **Details**
*
* The provided function receives the current encoding `Effect` and `ParseOptions`,
* and returns a new `Effect` — potentially adding service requirements (`RE`),
* recovering from errors, or augmenting the result.
*
* **Example** (Logging encode failures)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* const events: Array<string> = []
* const Logged = Schema.String.pipe(
*   Schema.middlewareEncoding((effect) =>
*     Effect.tapError(effect, () => Effect.sync(() => events.push("encode failed")))
*   )
* )
* Effect.runSync(Effect.result(Schema.encodeUnknownEffect(Logged)(42)))
* events // => ["encode failed"]
* ```
*
* @see {@link catchEncoding} for a simpler error-recovery variant
* @stability stable
* @category encoding
* @since 4.0.0
*/
function middlewareEncoding(encode) {
	return (schema) => make(middlewareEncoding$1(schema.ast, new Middleware(identity, encode)), { schema });
}
/**
* Recovers from a decoding error by providing a fallback value.
*
* **Details**
*
* The handler receives the `Issue` and returns an `Effect` that either
* succeeds with a fallback value or re-fails with a (possibly different) issue.
*
* **Example** (Returning a default on decode failure)
*
* ```ts import.meta.vitest
* import { Effect, Option, Schema } from "effect"
*
* const schema = Schema.Number.pipe(
*   Schema.catchDecoding((_issue) => Effect.succeed(Option.some(0)))
* )
* Effect.runSync(Schema.decodeUnknownEffect(schema)("invalid")) // => 0
* ```
*
* @see {@link catchDecodingWithContext} to add service requirements to the handler
* @stability stable
* @category error handling
* @since 4.0.0
*/
function catchDecoding(f) {
	return catchDecodingWithContext(f);
}
/**
* Recovers from a decoding error with a handler that may require Effect services.
*
* **When to use**
*
* Use when you need decoding fallback logic to require services from the Effect
* context.
*
* **Details**
*
* The handler receives the `Issue` and returns an `Effect` that either succeeds
* with a fallback value or re-fails with a (possibly different) issue. The
* handler's services are added to the schema's decoding services.
*
* @see {@link catchDecoding} for recovery handlers that do not require services
* @see {@link middlewareDecoding} for intercepting or replacing the full decoding pipeline
*
* @stability stable
* @category error handling
* @since 4.0.0
*/
function catchDecodingWithContext(f) {
	return (self) => middlewareDecoding(catchEager(f))(self);
}
/**
* Recovers from an encoding error by providing a fallback value.
*
* **Details**
*
* The handler receives the `Issue` and returns an `Effect` that either
* succeeds with a fallback value or re-fails with a (possibly different) issue.
*
* @see {@link catchEncodingWithContext} to add service requirements to the handler
* @stability stable
* @category error handling
* @since 4.0.0
*/
function catchEncoding(f) {
	return catchEncodingWithContext(f);
}
/**
* Recovers from an encoding error with a handler that may require Effect services.
*
* **When to use**
*
* Use when you need encoding fallback logic to require services from the Effect
* context.
*
* **Details**
*
* The handler receives the `Issue` and returns an `Effect` that either succeeds
* with a fallback encoded value or re-fails with a (possibly different) issue.
* The handler's services are added to the schema's encoding services.
*
* @see {@link catchEncoding} for recovery handlers that do not require services
* @see {@link middlewareEncoding} for intercepting or replacing the full encoding pipeline
*
* @stability stable
* @category error handling
* @since 4.0.0
*/
function catchEncodingWithContext(f) {
	return (self) => middlewareEncoding(catchEager(f))(self);
}
function decodeTo(to, transformation) {
	return (from) => {
		return make(decodeTo$1(from.ast, to.ast, transformation ? makeTransformation(transformation) : passthrough$1()), {
			from,
			to
		});
	};
}
/**
* Constructs a decode-only `SchemaAST.Link`.
*
* @internal
*/
function linkDecoding() {
	return (to, decode) => link()(to, {
		decode,
		encode: forbiddenEncoding
	});
}
/** @internal */
const TrueLiterals = /*#__PURE__*/ Literals([
	"true",
	"yes",
	"on",
	"1",
	"y"
]);
/** @internal */
const FalseLiterals = /*#__PURE__*/ Literals([
	"false",
	"no",
	"off",
	"0",
	"n"
]);
/** @internal */
const BooleanLiterals = /*#__PURE__*/ Literals([...TrueLiterals.literals, ...FalseLiterals.literals]).pipe(/*#__PURE__*/ decodeTo(Boolean, /*#__PURE__*/ transform$1({
	decode: (value) => value === "true" || value === "yes" || value === "on" || value === "1" || value === "y",
	encode: (value) => value ? "true" : "false"
})));
/**
* Applies a transformation to a schema, creating a new schema with the same type but transformed encoding/decoding.
*
* **When to use**
*
* Use when the decoded type stays the same and the transformation only
* normalizes values during encoding and decoding.
*
* **Details**
*
* Call it with a transformation object and then pipe a schema into the returned
* function. The resulting schema keeps the same `Type` and `Encoded` types as
* the source schema, while applying the transformation during both decoding and
* encoding.
*
* Internally this uses `toType(self)` as the target schema and combines service
* requirements from the source schema and the transformation.
*
* **Gotchas**
*
* Use {@link decodeTo} instead when the transformation should change the
* decoded type. For this helper, both transformation getters operate on
* `S["Type"]` values.
*
* **Example** (Trimming string values during encoding/decoding)
*
* ```ts import.meta.vitest
* import { Schema, SchemaGetter } from "effect"
*
* const Trimmed = Schema.String.pipe(
*   Schema.decode({
*     decode: SchemaGetter.transform((s) => s.trim()),
*     encode: SchemaGetter.transform((s) => s.trim())
*   })
* )
*
* Schema.decodeUnknownSync(Trimmed)("  hello  ") // => "hello"
* ```
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function decode(transformation) {
	return (self) => {
		return decodeTo(toType(self), transformation)(self);
	};
}
function encodeTo(to, transformation) {
	return (from) => {
		return transformation ? decodeTo(from, transformation)(to) : decodeTo(from)(to);
	};
}
/**
* Applies a transformation to a schema's encoded type, creating a new schema where encoding/decoding
* operate on `S["Encoded"]` rather than `S["Type"]`.
*
* **Details**
*
* The `decode` getter maps `S["Encoded"]` → `S["Encoded"]` (applied during decoding),
* and the `encode` getter maps `S["Encoded"]` → `S["Encoded"]` (applied during encoding).
*
* **Example** (Upper-casing encoded strings)
*
* ```ts import.meta.vitest
* import { Schema, SchemaGetter } from "effect"
*
* const UpperFromLower = Schema.String.pipe(
*   Schema.encode({
*     decode: SchemaGetter.transform((s: string) => s.toLowerCase()),
*     encode: SchemaGetter.transform((s: string) => s.toUpperCase())
*   })
* )
* Schema.encodeSync(UpperFromLower)("hello") // => "HELLO"
* ```
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function encode(transformation) {
	return (self) => {
		return decodeTo(self, transformation)(toEncoded(self));
	};
}
/**
* Attaches a constructor default value to a schema field.
*
* **Details**
*
* Constructor defaults are applied only during `make*`, not during decoding or
* encoding. Failures are represented directly as `SchemaIssue.Issue` values.
*
* **Example** (Defining an optional field with a static default)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* const MySchema = Schema.Struct({
*   name: Schema.String.pipe(
*     Schema.optionalKey,
*     Schema.withConstructorDefault(Effect.succeed("anonymous"))
*   )
* })
*
* MySchema.make({}).name // => "anonymous"
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function withConstructorDefault(defaultValue) {
	return (schema) => make(withConstructorDefault$1(schema.ast, defaultValue), { schema });
}
function toIssueEffect(self) {
	if (effectIsExit(self) && self._tag === "Success") return self;
	return catchCause(self, (cause) => failCauseSync(() => map(cause, (error) => error.issue)));
}
/**
* Makes a struct key optional on the `Encoded` side and provides a default
* `Encoded` value when the key is missing during decoding.
*
* **Details**
*
* The key uses `optionalKey` on the encoded side. A present value, including
* `undefined` when the field's encoded schema accepts it, follows the field's
* usual decoding. The default is specified as an `Encoded` value and is
* applied before the field's decoding transformations.
*
* Options:
*
* - `encodingStrategy`:
*   - `"passthrough"` (default): include the value in the encoded output.
*   - `"omit"`: omit the key from the encoded output.
*
* **Example** (Providing a default for a missing struct key)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* const MySchema = Schema.Struct({
*   name: Schema.String.pipe(Schema.withDecodingDefaultKey(Effect.succeed("anonymous")))
* })
*
* Schema.decodeUnknownSync(MySchema)({}).name // => "anonymous"
* ```
*
* @see {@link withDecodingDefault} for the value-level variant (key absent **or** `undefined`)
* @see {@link withDecodingDefaultTypeKey} for the variant where the default is a `Type` value
* @stability stable
* @category decoding
* @since 4.0.0
*/
function withDecodingDefaultKey(defaultValue, options) {
	const fallback = mapEager(toIssueEffect(defaultValue), some);
	const decode = transformOptionalEffect((input) => isSome(input) ? succeed(input) : fallback);
	const encode = options?.encodingStrategy === "omit" ? omit() : passthrough();
	return (self) => optionalKey(toEncoded(self)).pipe(decodeTo(self, {
		decode,
		encode
	}));
}
/**
* Makes a struct key optional on the `Encoded` side and provides a default
* `Type` value when the key is still missing after the field's decoding
* transformations.
*
* **Details**
*
* Unlike {@link withDecodingDefaultKey}, the default value is specified in
* terms of the `Type` (decoded) representation, so it does not need to go
* through the decoding transformation.
*
* A present decoded value, including `undefined`, is preserved. If the field's
* decoding transformations turn a missing input key into a present value, the
* default is not applied.
*
* Options:
*
* - `encodingStrategy`:
*   - `"passthrough"` (default): include the value in the encoded output.
*   - `"omit"`: omit the key from the encoded output.
*
* @see {@link withDecodingDefaultKey} for the variant where the default is an `Encoded` value
* @see {@link withDecodingDefaultType} for the value-level variant
* @stability stable
* @category decoding
* @since 4.0.0
*/
function withDecodingDefaultTypeKey(defaultValue, options) {
	return (self) => {
		return toType(self).pipe(withDecodingDefaultKey(defaultValue, options), encodeTo(optionalKey(self)));
	};
}
/**
* Wraps the `Encoded` side with `optional` (key absent **or** `undefined`)
* and provides a default `Encoded` value when the field is missing or
* `undefined` during decoding.
*
* **When to use**
*
* Use when the default is expressed in the encoded representation, before the
* field's decoding transformation runs.
*
* **Details**
*
* The default value is specified in terms of the `Encoded` type (before any
* decoding transformations).
*
* Options:
*
* - `encodingStrategy`:
*   - `"passthrough"` (default): include the value in the encoded output.
*   - `"omit"`: omit the key from the encoded output.
*
* **Example** (Providing a default for an optional field value)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* const MySchema = Schema.Struct({
*   name: Schema.String.pipe(Schema.optional, Schema.withDecodingDefault(Effect.succeed("anonymous")))
* })
*
* Schema.decodeUnknownSync(MySchema)({ name: undefined }).name // => "anonymous"
* ```
*
* @see {@link withDecodingDefaultKey} for the key-level variant (key absent only, not `undefined`)
* @see {@link withDecodingDefaultType} for the variant where the default is a `Type` value
* @stability stable
* @category decoding
* @since 3.10.0
*/
function withDecodingDefault(defaultValue, options) {
	const encode = options?.encodingStrategy === "omit" ? omit() : passthrough();
	return (self) => {
		return optional(toEncoded(self)).pipe(decodeTo(self, {
			decode: withDefault(toIssueEffect(defaultValue)),
			encode
		}));
	};
}
/**
* Wraps the `Encoded` side with `optional` (key absent **or** `undefined`)
* and provides a default `Type` value when the field is missing or
* `undefined` during decoding.
*
* **When to use**
*
* Use when the default is already in the decoded representation and should not
* pass through the field's decoding transformation.
*
* **Details**
*
* Unlike {@link withDecodingDefault}, the default value is specified in terms
* of the `Type` (decoded) representation, so it does not need to go through
* the decoding transformation.
*
* Options:
*
* - `encodingStrategy`:
*   - `"passthrough"` (default): include the value in the encoded output.
*   - `"omit"`: omit the key from the encoded output.
*
* @see {@link withDecodingDefault} for the variant where the default is an `Encoded` value
* @see {@link withDecodingDefaultTypeKey} for the key-level variant
* @stability stable
* @category decoding
* @since 4.0.0
*/
function withDecodingDefaultType(defaultValue, options) {
	return (self) => {
		return toType(self).pipe(withDecodingDefault(defaultValue, options), encodeTo(optional(self)));
	};
}
/**
* Combines a {@link Literal} schema with {@link withConstructorDefault}, making it ideal
* for discriminator fields in tagged unions. When constructing via `make`, the
* `_tag` field can be omitted and will be filled automatically.
*
* **Example** (Defining a discriminated union tag)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const A = Schema.Struct({ _tag: Schema.tag("A"), value: Schema.Number })
*
* // _tag is optional in make, auto-filled to "A"
* const a = A.make({ value: 42 })
* a // => { _tag: "A", value: 42 }
* ```
*
* @see {@link tagDefaultOmit} to also omit the tag during encoding
* @see {@link TaggedStruct} for a shorthand that adds `_tag` automatically
* @stability stable
* @category constructors
* @since 3.10.0
*/
function tag(literal) {
	return Literal(literal).pipe(withConstructorDefault(succeed(literal)));
}
/**
* Creates a literal `_tag` schema that is omitted from encoded output.
*
* **When to use**
*
* Use to decode data that omits the discriminator field while still constructing
* values with a `_tag` for tagged union matching.
*
* **Details**
*
* The tag is filled during decoding and construction, like {@link tag}, but is
* omitted when encoding.
*
* **Example** (Omitting tags during encoding)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const A = Schema.Struct({
*   _tag: Schema.tagDefaultOmit("A"),
*   value: Schema.Number
* })
*
* // Encode strips the _tag field
* Schema.encodeUnknownSync(A)({ _tag: "A", value: 1 }) // => { value: 1 }
* ```
*
* @see {@link tag} for the variant that keeps the tag during encoding
* @stability stable
* @category constructors
* @since 4.0.0
*/
function tagDefaultOmit(literal) {
	return tag(literal).pipe(withDecodingDefaultKey(succeed(literal), { encodingStrategy: "omit" }));
}
/**
* Creates a struct schema with an automatically populated `_tag` field.
*
* **When to use**
*
* Use to define a tagged union case from a literal tag and a set of fields.
*
* **Details**
*
* When using the `make` method, the `_tag` field is optional and will be
* added automatically. However, when decoding or encoding, the `_tag` field
* must be present in the input.
*
* **Example** (Defining a tagged struct shorthand)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* // Defines a struct with a fixed `_tag` field
* const tagged = Schema.TaggedStruct("A", {
*   a: Schema.String
* })
*
* // This is the same as writing:
* const equivalent = Schema.Struct({
*   _tag: Schema.tag("A"),
*   a: Schema.String
* })
* void tagged
* void equivalent
* ```
*
* **Example** (Accessing the literal value of the tag)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const tagged = Schema.TaggedStruct("A", {
*   a: Schema.String
* })
*
* tagged.fields._tag.schema.literal // => "A"
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function TaggedStruct(value, fields) {
	return Struct({
		_tag: tag(value),
		...fields
	});
}
/**
* Augments a {@link Union} of tagged structs or nested unions with utility methods
* and an ordered tuple of discriminant values.
*
* **Gotchas**
*
* - Requires fixed-length member tuples, including in nested unions. Widened arrays
*   and open-ended tuples compile but are unsupported and can lose members from
*   `discriminants`, `cases`, `guards` and match handler types.
* - Throws when multiple members use the same discriminant property key,
*   including members of nested unions. Numeric and string values such as `1`
*   and `"1"` count as duplicates.
*
* **Example** (Adding tagged-union utilities to an existing union)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const A = Schema.TaggedStruct("A", { value: Schema.Number })
* const B = Schema.TaggedStruct("B", { name: Schema.String })
*
* const MyUnion = Schema.Union([A, B]).pipe(Schema.toTaggedUnion("_tag"))
*
* // Pattern-match on the union
* const result = MyUnion.match({ _tag: "A", value: 1 }, {
*   A: (a) => `number: ${a.value}`,
*   B: (b) => `name: ${b.name}`
* })
* result // => "number: 1"
* ```
*
* @see {@link TaggedUnion} for a shorthand that builds the union from scratch
* @stability stable
* @category combinators
* @since 4.0.0
*/
function toTaggedUnion(tag) {
	return (self) => {
		const cases = {};
		const discriminants = [];
		const discriminantKeys = /* @__PURE__ */ new Set();
		const guards = {};
		const isAnyOf = (keys) => (value) => keys.includes(value[tag]);
		walk(self);
		return Object.assign(self, {
			tag,
			cases,
			discriminants,
			isAnyOf,
			guards,
			match,
			matchOrElse
		});
		function walk(schema) {
			const ast = schema.ast;
			if (isUnion(ast) && "members" in schema && globalThis.Array.isArray(schema.members) && schema.members.every(isSchema)) return schema.members.forEach(walk);
			const sentinels = collectSentinels(ast);
			if (sentinels.length > 0) {
				const literal = sentinels.find((s) => s.key === tag)?.literal;
				if (isPropertyKey(literal)) {
					const key = typeof literal === "number" ? globalThis.String(literal) : literal;
					if (discriminantKeys.has(key)) throw new globalThis.Error(`Duplicate discriminant: ${globalThis.String(literal)}`);
					discriminantKeys.add(key);
					discriminants.push(literal);
					assignProperty(cases, literal, schema);
					assignProperty(guards, literal, is$1(toType(schema)));
					return;
				}
			}
			throw new globalThis.Error("No literal or unique symbol found");
		}
		function match() {
			if (arguments.length === 1) {
				const cases = arguments[0];
				return function(value) {
					const key = value[tag];
					return (Object.hasOwn(cases, key) ? cases[key] : void 0)(value);
				};
			}
			const value = arguments[0];
			const cases = arguments[1];
			const key = value[tag];
			return (Object.hasOwn(cases, key) ? cases[key] : void 0)(value);
		}
		function matchOrElse() {
			if (arguments.length === 2) {
				const cases = arguments[0];
				const orElse = arguments[1];
				return function(value) {
					const key = value[tag];
					return (Object.hasOwn(cases, key) ? cases[key] ?? orElse : orElse)(value);
				};
			}
			const value = arguments[0];
			const cases = arguments[1];
			const orElse = arguments[2];
			const key = value[tag];
			return (Object.hasOwn(cases, key) ? cases[key] ?? orElse : orElse)(value);
		}
	};
}
/**
* Builds a discriminated union from a record of field sets, one per variant.
* Each key becomes the `_tag` literal and the value is passed to {@link TaggedStruct}.
* The result includes `tag`, `cases`, `guards`, `isAnyOf`, `match`, and `matchOrElse` utilities.
*
* **Example** (Pattern matching a discriminated union)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const Shape = Schema.TaggedUnion({
*   Circle: { radius: Schema.Number },
*   Rectangle: { width: Schema.Number, height: Schema.Number }
* })
*
* // Pattern-match on a decoded value
* const area = Shape.match({ _tag: "Circle", radius: 5 }, {
*   Circle: (c) => Math.PI * c.radius ** 2,
*   Rectangle: (r) => r.width * r.height
* })
* Math.round(area * 100) / 100 // => 78.54
* ```
*
* @see {@link toTaggedUnion} to augment an existing union instead
* @stability stable
* @category constructors
* @since 4.0.0
*/
function TaggedUnion(casesByTag) {
	const cases = {};
	const members = [];
	for (const key of Object.keys(casesByTag)) {
		const member = TaggedStruct(key, casesByTag[key]);
		assignProperty(cases, key, member);
		members.push(member);
	}
	const union = Union(members);
	const { tag, guards, isAnyOf, match, matchOrElse } = toTaggedUnion("_tag")(union);
	return make(union.ast, {
		tag,
		cases,
		isAnyOf,
		guards,
		match,
		matchOrElse
	});
}
/**
* Wraps a struct schema so that its decoded `Type` becomes a nominally distinct type `Self`.
* Useful for creating opaque types that are structurally identical to a base struct
* but type-incompatible with it.
*
* **Example** (Defining opaque structs)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* class Person extends Schema.Opaque<Person>()(
*   Schema.Struct({
*     name: Schema.String
*   })
* ) {}
*
* // Decoded value is Person, not { name: string }
* const person = Schema.decodeUnknownSync(Person)({ name: "Alice" })
* person.name // => "Alice"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function Opaque() {
	return (schema) => schema;
}
/**
* Creates a schema that validates values using `instanceof`.
* Decoding and encoding pass the value through unchanged.
*
* **Example** (Defining a schema for a built-in class)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const DateSchema = Schema.instanceOf(Date)
*
* const decoded = Schema.decodeUnknownSync(DateSchema)(new Date("2024-01-01"))
* decoded.toISOString() // => "2024-01-01T00:00:00.000Z"
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
function instanceOf(constructor, annotations) {
	return declare((u) => u instanceof constructor, annotations);
}
/**
* Constructs an `SchemaAST.Link` that describes how a value of type `T` encodes to and decodes from a `To` schema.
* Used when building low-level AST transformations that bridge two schema types.
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function link() {
	return (encodeTo, transformation) => {
		return new Link(encodeTo.ast, makeTransformation(transformation));
	};
}
/**
* Creates a custom validation filter from a predicate function.
*
* **Details**
*
* The predicate receives the decoded input value, the schema AST, and parse
* options, and returns a `FilterOutput`. Non-success outputs are normalized into
* schema issues. The `annotations` parameter annotates the filter itself; with
* the default formatter, failures use `message` first, `expected` second, and
* `<filter>` when neither is provided.
*
* When `abort` is `true`, parsing stops after this filter fails instead of
* collecting later check failures.
*
* **Example** (Reporting failure at a nested path)
*
* ```ts import.meta.vitest
* import { Result, Schema } from "effect"
*
* const schema = Schema.Struct({ password: Schema.String, confirmPassword: Schema.String }).check(
*   Schema.makeFilter((o) =>
*     o.password === o.confirmPassword
*       ? undefined
*       : { path: ["password"], issue: "password and confirmPassword must match" }
*   )
* )
*
* const result = Schema.decodeUnknownResult(schema)({ password: "123456", confirmPassword: "1234567" })
* const message = Result.isFailure(result) ? result.failure.message : ""
* message // => "password and confirmPassword must match\n  at [\"password\"]"
* ```
*
* **Example** (Reporting multiple failures at once)
*
* ```ts import.meta.vitest
* import { Result, Schema } from "effect"
*
* const schema = Schema.Struct({ a: Schema.Finite, b: Schema.Finite, c: Schema.Finite }).check(
*   Schema.makeFilter((o) => {
*     const issues: Array<Schema.FilterIssue> = []
*     if (o.a > 0) {
*       if (o.b <= 0) issues.push({ path: ["b"], issue: "b must be greater than 0" })
*       if (o.c <= 0) issues.push({ path: ["c"], issue: "c must be greater than 0" })
*     }
*     return issues
*   })
* )
*
* const result = Schema.decodeUnknownResult(schema)({ a: 1, b: 0, c: 0 })
* const message = Result.isFailure(result) ? result.failure.message : ""
* message // => "b must be greater than 0\n  at [\"b\"]\nc must be greater than 0\n  at [\"c\"]"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeFilter = makeFilter$1;
/**
* Groups multiple checks into a single {@link SchemaAST.FilterGroup}, applying
* optional shared annotations to the group as a whole.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function makeFilterGroup(checks, annotations = void 0) {
	return new FilterGroup(checks, annotations);
}
const TRIMMED_PATTERN = "^\\S[\\s\\S]*\\S$|^\\S$|^$";
/**
* Validates that a string has no leading or trailing whitespace.
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that
* matches strings without leading or trailing whitespace.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the trimmed pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isTrimmed(annotations) {
	const regExp = new globalThis.RegExp(TRIMMED_PATTERN);
	return makeFilter((s) => s.trim() === s, {
		expected: "a string with no leading or trailing whitespace",
		representation: {
			id: "effect/schema/isTrimmed",
			payload: null
		},
		toJsonSchema: () => ({ pattern: regExp.source }),
		arbitraryConstraint: { patterns: [{
			source: TRIMMED_PATTERN,
			flags: ""
		}] },
		...annotations
	});
}
/**
* Validates that a string matches the specified regular expression pattern.
*
* **Details**
*
* JSON Schema:
*
* Unless annotations override `toJsonSchema`, JSON Schema receives a `pattern`
* only when the JavaScript RegExp uses the Unicode flag and its other flags are
* `d`, `g`, or `y`. Sticky patterns are anchored at the start of the string.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the specified RegExp pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isPattern(regExp, annotations) {
	const source = regExp.source;
	const flags = regExp.flags;
	const canExport = /^[dg]*uy?$/.test(flags);
	return isPattern$1(regExp, {
		toJsonSchema: () => canExport ? { pattern: flags.endsWith("y") ? `^(?:${source})` : source } : [{}, true],
		...annotations
	});
}
/**
* Validates that a string represents a finite number.
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that matches
* strings representing finite numbers.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the number string pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isStringFinite(annotations) {
	return isStringFinite$1(annotations);
}
/**
* Validates that a string is a signed base-10 integer literal for Effect's
* BigInt string encoding.
*
* **Details**
*
* The check uses the pattern `^-?\d+$`. It does not accept leading `+`, decimal
* points, exponent notation, separators, or non-decimal inputs such as
* hexadecimal strings.
*
* JSON Schema:
* This check corresponds to a `pattern` constraint with the same signed
* base-10 integer pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isStringBigInt(annotations) {
	return isStringBigInt$1(annotations);
}
/**
* Validates that a string has the `Symbol(description)` format used by Effect's
* symbol string encoding.
*
* **Details**
*
* The check uses the pattern `^Symbol\((.*)\)$`. It is not a general test for
* whether a string can be passed to JavaScript's `Symbol()` function.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isStringSymbol(annotations) {
	return isStringSymbol$1(annotations);
}
const getUUIDRegExp = (version) => {
	if (version) return new globalThis.RegExp(`^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-${version}[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$`);
	return /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}|00000000-0000-0000-0000-000000000000|[fF]{8}-[fF]{4}-[fF]{4}-[fF]{4}-[fF]{12})$/;
};
/**
* Validates that a string is a strict Universally Unique Identifier (UUID).
*
* **When to use**
*
* Use when you need UUID semantics, including version and RFC variant bits,
* rather than only the dashed hexadecimal shape.
*
* **Details**
*
* Without a version argument, this accepts UUID versions 1 through 8, the nil
* UUID (`00000000-0000-0000-0000-000000000000`), and the max UUID
* (`ffffffff-ffff-ffff-ffff-ffffffffffff`). With a version argument, this
* accepts only UUIDs with that version and RFC variant bits; nil and max UUIDs
* are not versioned UUIDs and do not match version-specific checks.
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that matches
* UUID format, and includes a `format: "uuid"` annotation.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the UUID pattern.
*
* @see {@link isGUID} for shape-only GUID validation.
* @stability stable
* @category validation
* @since 4.0.0
*/
function isUUID(version, annotations) {
	const regExp = getUUIDRegExp(version);
	return isPattern(regExp, {
		expected: version ? `a UUID v${version}` : "a UUID",
		representation: {
			id: "effect/schema/isUUID",
			payload: { version: version ?? null }
		},
		toJsonSchema: () => ({
			pattern: regExp.source,
			format: "uuid"
		}),
		...annotations
	});
}
const GUID_REGEXP = /^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/u;
/**
* Validates that a string has the GUID / UUID textual shape.
*
* **When to use**
*
* Use when you need to accept dashed hexadecimal identifiers without enforcing
* UUID version or variant bits.
*
* **Details**
*
* This check accepts strings in the `8-4-4-4-12` hexadecimal form. JSON Schema
* output includes the corresponding `pattern` constraint and intentionally does
* not include `format: "uuid"` because GUID validation is looser than UUID
* validation.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the GUID pattern.
*
* @see {@link isUUID} for strict UUID validation.
* @stability stable
* @category validation
* @since 4.0.0
*/
function isGUID(annotations) {
	return isPattern(GUID_REGEXP, {
		expected: "a GUID",
		representation: {
			id: "effect/schema/isGUID",
			payload: null
		},
		...annotations
	});
}
const ULID_REGEXP = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/u;
/**
* Validates that a string is a valid ULID (Universally Unique Lexicographically
* Sortable Identifier).
*
* **Details**
*
* Accepts uppercase and lowercase characters. The first character must be
* between `0` and `7` so the value fits in 128 bits.
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that matches
* the ULID format.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the ULID pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isULID(annotations) {
	return isPattern(ULID_REGEXP, {
		representation: {
			id: "effect/schema/isULID",
			payload: null
		},
		...annotations
	});
}
const ASCII_REGEXP = /^[\x00-\x7F]*$/u;
/**
* Validates that a string contains only ASCII characters.
*
* **When to use**
*
* Use when a value must stay within the 7-bit ASCII range, for example
* identifiers, protocol tokens, or data sent to systems that reject
* non-ASCII input.
*
* **Details**
*
* This check accepts strings whose characters are all in the range `U+0000`
* to `U+007F`, including control characters and the empty string.
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that matches
* ASCII-only strings.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the ASCII pattern.
*
* @stability unstable
* @category validation
* @since 4.0.6
*/
function isAscii(annotations) {
	return isPattern(ASCII_REGEXP, {
		expected: "an ASCII string",
		representation: {
			id: "effect/schema/isAscii",
			payload: null
		},
		...annotations
	});
}
/**
* Validates that a string is valid Base64 encoded data.
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that matches
* Base64 format.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the Base64 pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isBase64(annotations) {
	const pattern = "^([0-9a-zA-Z+/]{4})*(([0-9a-zA-Z+/]{2}==)|([0-9a-zA-Z+/]{3}=))?$";
	const regExp = /^[0-9a-zA-Z+/]*={0,2}$/;
	return makeFilter((s) => s.length % 4 === 0 && regExp.test(s), {
		expected: "a base64 encoded string",
		representation: {
			id: "effect/schema/isBase64",
			payload: null
		},
		toJsonSchema: () => ({ pattern }),
		arbitraryConstraint: { patterns: [{
			source: pattern,
			flags: ""
		}] },
		...annotations
	});
}
/**
* Validates that a string is valid Base64URL encoded data (Base64 with URL-safe
* characters).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to a `pattern` constraint in JSON Schema that matches
* Base64URL format.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `patterns`
* constraint to ensure generated strings match the Base64URL pattern.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isBase64Url(annotations) {
	const pattern = "^([0-9a-zA-Z-_]{4})*(([0-9a-zA-Z-_]{2}(==)?)|([0-9a-zA-Z-_]{3}(=)?))?$";
	const regExp = /^[0-9a-zA-Z-_]*={0,2}$/;
	return makeFilter((s) => regExp.test(s) && (s.endsWith("=") ? s.length % 4 === 0 : s.length % 4 !== 1), {
		expected: "a base64url encoded string",
		representation: {
			id: "effect/schema/isBase64Url",
			payload: null
		},
		toJsonSchema: () => ({ pattern }),
		arbitraryConstraint: { patterns: [{
			source: pattern,
			flags: ""
		}] },
		...annotations
	});
}
function literalToJsonSchema(literal, original, pattern) {
	if (literal.length === 0) return original.length === 0 ? {} : [{}, true];
	const constraint = { pattern: new globalThis.RegExp(pattern).source };
	return literal === original ? constraint : [constraint, true];
}
/**
* Validates at runtime that a string starts with the specified literal prefix.
*
* **Details**
*
* RegExp metacharacters in the prefix are escaped in JSON Schema and arbitrary
* metadata. If the prefix ends with a high surrogate, the JSON Schema pattern
* omits that code unit so Unicode matching cannot reject a valid string.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isStartingWith(startsWith, annotations) {
	const formatted = JSON.stringify(startsWith);
	const regExp = new globalThis.RegExp(`^${escape(startsWith)}`);
	const jsonSchemaLiteral = startsWith.replace(/[\uD800-\uDBFF]$/, "");
	return makeFilter((s) => s.startsWith(startsWith), {
		expected: `a string starting with ${formatted}`,
		representation: {
			id: "effect/schema/isStartingWith",
			payload: { startsWith }
		},
		toJsonSchema: () => literalToJsonSchema(jsonSchemaLiteral, startsWith, `^${escape(jsonSchemaLiteral)}`),
		arbitraryConstraint: { patterns: [{
			source: regExp.source,
			flags: regExp.flags
		}] },
		...annotations
	});
}
/**
* Validates at runtime that a string ends with the specified literal suffix.
*
* **Details**
*
* RegExp metacharacters in the suffix are escaped in JSON Schema and arbitrary
* metadata. If the suffix begins with a low surrogate, the JSON Schema pattern
* omits that code unit so Unicode matching cannot reject a valid string.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isEndingWith(endsWith, annotations) {
	const formatted = JSON.stringify(endsWith);
	const regExp = new globalThis.RegExp(`${escape(endsWith)}$`);
	const jsonSchemaLiteral = endsWith.replace(/^[\uDC00-\uDFFF]/, "");
	return makeFilter((s) => s.endsWith(endsWith), {
		expected: `a string ending with ${formatted}`,
		representation: {
			id: "effect/schema/isEndingWith",
			payload: { endsWith }
		},
		toJsonSchema: () => literalToJsonSchema(jsonSchemaLiteral, endsWith, `${escape(jsonSchemaLiteral)}$`),
		arbitraryConstraint: { patterns: [{
			source: regExp.source,
			flags: regExp.flags
		}] },
		...annotations
	});
}
/**
* Validates at runtime that a string contains the specified literal substring.
*
* **Details**
*
* RegExp metacharacters in the substring are escaped in JSON Schema and
* arbitrary metadata. A leading low surrogate or trailing high surrogate is
* omitted from the JSON Schema pattern so Unicode matching cannot reject a
* valid string.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isIncluding(includes, annotations) {
	const formatted = JSON.stringify(includes);
	const regExp = new globalThis.RegExp(escape(includes));
	const jsonSchemaLiteral = includes.replace(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/g, "");
	return makeFilter((s) => s.includes(includes), {
		expected: `a string including ${formatted}`,
		representation: {
			id: "effect/schema/isIncluding",
			payload: { includes }
		},
		toJsonSchema: () => literalToJsonSchema(jsonSchemaLiteral, includes, escape(jsonSchemaLiteral)),
		arbitraryConstraint: { patterns: [{
			source: regExp.source,
			flags: regExp.flags
		}] },
		...annotations
	});
}
const UPPERCASED_PATTERN = "^[^a-z]*$";
/**
* Validates that a string is unchanged by JavaScript's `toUpperCase()`.
*
* **Details**
*
* This accepts empty strings and characters that do not have lowercase forms,
* such as digits, punctuation, and whitespace. It rejects strings that would
* change when uppercased.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isUppercased(annotations) {
	const regExp = new globalThis.RegExp(UPPERCASED_PATTERN);
	return makeFilter((s) => s.toUpperCase() === s, {
		expected: "a string with all characters in uppercase",
		representation: {
			id: "effect/schema/isUppercased",
			payload: null
		},
		toJsonSchema: () => [{ pattern: regExp.source }, true],
		arbitraryConstraint: { patterns: [{
			source: UPPERCASED_PATTERN,
			flags: ""
		}] },
		...annotations
	});
}
const LOWERCASED_PATTERN = "^[^A-Z]*$";
/**
* Validates that a string is unchanged by JavaScript's `toLowerCase()`.
*
* **Details**
*
* This accepts empty strings and characters that do not have uppercase forms,
* such as digits, punctuation, and whitespace. It rejects strings that would
* change when lowercased.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isLowercased(annotations) {
	const regExp = new globalThis.RegExp(LOWERCASED_PATTERN);
	return makeFilter((s) => s.toLowerCase() === s, {
		expected: "a string with all characters in lowercase",
		representation: {
			id: "effect/schema/isLowercased",
			payload: null
		},
		toJsonSchema: () => [{ pattern: regExp.source }, true],
		arbitraryConstraint: { patterns: [{
			source: LOWERCASED_PATTERN,
			flags: ""
		}] },
		...annotations
	});
}
const CAPITALIZED_PATTERN = "^(?:[^a-z][\\s\\S]*)?$";
/**
* Validates that the first character of a string is unchanged by
* `toUpperCase()`.
*
* **Details**
*
* Empty strings pass. Strings whose first character has no lowercase form, such
* as a digit, punctuation mark, or whitespace, also pass.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isCapitalized(annotations) {
	return makeFilter((s) => {
		const [first = ""] = s;
		return first.toUpperCase() === first;
	}, {
		expected: "a string with the first character in uppercase",
		representation: {
			id: "effect/schema/isCapitalized",
			payload: null
		},
		toJsonSchema: () => [{ pattern: CAPITALIZED_PATTERN }, true],
		arbitraryConstraint: { patterns: [{
			source: CAPITALIZED_PATTERN,
			flags: ""
		}] },
		...annotations
	});
}
const UNCAPITALIZED_PATTERN = "^(?:[^A-Z][\\s\\S]*)?$";
/**
* Validates that the first character of a string is unchanged by
* `toLowerCase()`.
*
* **Details**
*
* Empty strings pass. Strings whose first character has no uppercase form, such
* as a digit, punctuation mark, or whitespace, also pass.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isUncapitalized(annotations) {
	return makeFilter((s) => {
		const [first = ""] = s;
		return first.toLowerCase() === first;
	}, {
		expected: "a string with the first character in lowercase",
		representation: {
			id: "effect/schema/isUncapitalized",
			payload: null
		},
		toJsonSchema: () => [{ pattern: UNCAPITALIZED_PATTERN }, true],
		arbitraryConstraint: { patterns: [{
			source: UNCAPITALIZED_PATTERN,
			flags: ""
		}] },
		...annotations
	});
}
/**
* Schema for finite numbers, rejecting `NaN`, `Infinity`, and `-Infinity`.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Finite = /*#__PURE__*/ make(finite);
/**
* Validates that a number is finite (not `Infinity`, `-Infinity`, or `NaN`).
*
* **Details**
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, but ensures the
* number is valid and finite.
*
* Arbitrary:
*
* During arbitrary generation, this applies a finite-number constraint.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isFinite = isFinite$2;
/**
* Creates a greater-than (`>`) check for any ordered type from an
* `Order.Order` instance.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function makeIsGreaterThan(options) {
	const gt = isGreaterThan$1(options.order);
	const formatter = options.formatter ?? format$1;
	return (exclusiveMinimum, annotations) => {
		return makeFilter((input) => gt(input, exclusiveMinimum), {
			expected: `a value greater than ${formatter(exclusiveMinimum)}`,
			arbitraryConstraint: {
				order: options.order,
				minimum: exclusiveMinimum,
				exclusiveMinimum: true
			},
			...options.annotate?.(exclusiveMinimum),
			...annotations
		});
	};
}
/**
* Creates a greater-than-or-equal-to (`>=`) check for any ordered type from an
* `Order.Order` instance.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function makeIsGreaterThanOrEqualTo(options) {
	const gte = isGreaterThanOrEqualTo$1(options.order);
	const formatter = options.formatter ?? format$1;
	return (minimum, annotations) => {
		return makeFilter((input) => gte(input, minimum), {
			expected: `a value greater than or equal to ${formatter(minimum)}`,
			arbitraryConstraint: {
				order: options.order,
				minimum
			},
			...options.annotate?.(minimum),
			...annotations
		});
	};
}
/**
* Creates a less-than (`<`) check for any ordered type from an `Order.Order`
* instance.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function makeIsLessThan(options) {
	const lt = isLessThan$1(options.order);
	const formatter = options.formatter ?? format$1;
	return (exclusiveMaximum, annotations) => {
		return makeFilter((input) => lt(input, exclusiveMaximum), {
			expected: `a value less than ${formatter(exclusiveMaximum)}`,
			arbitraryConstraint: {
				order: options.order,
				maximum: exclusiveMaximum,
				exclusiveMaximum: true
			},
			...options.annotate?.(exclusiveMaximum),
			...annotations
		});
	};
}
/**
* Creates a less-than-or-equal-to (`<=`) check for any ordered type from an
* `Order.Order` instance.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function makeIsLessThanOrEqualTo(options) {
	const lte = isLessThanOrEqualTo$1(options.order);
	const formatter = options.formatter ?? format$1;
	return (maximum, annotations) => {
		return makeFilter((input) => lte(input, maximum), {
			expected: `a value less than or equal to ${formatter(maximum)}`,
			arbitraryConstraint: {
				order: options.order,
				maximum
			},
			...options.annotate?.(maximum),
			...annotations
		});
	};
}
/**
* Creates an inclusive or exclusive range check for any ordered type from an
* `Order.Order` instance.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function makeIsBetween(deriveOptions) {
	const greaterThanOrEqualTo = isGreaterThanOrEqualTo$1(deriveOptions.order);
	const greaterThan = isGreaterThan$1(deriveOptions.order);
	const lessThanOrEqualTo = isLessThanOrEqualTo$1(deriveOptions.order);
	const lessThan = isLessThan$1(deriveOptions.order);
	const formatter = deriveOptions.formatter ?? format$1;
	return (options, annotations) => {
		const gte = options.exclusiveMinimum ? greaterThan : greaterThanOrEqualTo;
		const lte = options.exclusiveMaximum ? lessThan : lessThanOrEqualTo;
		return makeFilter((input) => gte(input, options.minimum) && lte(input, options.maximum), {
			expected: `a value between ${formatter(options.minimum)}${options.exclusiveMinimum ? " (excluded)" : ""} and ${formatter(options.maximum)}${options.exclusiveMaximum ? " (excluded)" : ""}`,
			arbitraryConstraint: {
				order: deriveOptions.order,
				minimum: options.minimum,
				maximum: options.maximum,
				...options.exclusiveMinimum && { exclusiveMinimum: true },
				...options.exclusiveMaximum && { exclusiveMaximum: true }
			},
			...deriveOptions.annotate?.(options),
			...annotations
		});
	};
}
/**
* Creates a divisibility check for any numeric type from a remainder function
* and a zero value.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function makeIsMultipleOf(options) {
	return (divisor, annotations) => {
		const formatter = options.formatter ?? format$1;
		return makeFilter((input) => options.remainder(input, divisor) === options.zero, {
			expected: `a value that is a multiple of ${formatter(divisor)}`,
			...options.annotate?.(divisor),
			...annotations
		});
	};
}
function encodeNumberPayload(number) {
	if (!globalThis.Number.isFinite(number)) throw new globalThis.RangeError(`Expected a finite number, got ${format$1(number)}`);
	return number;
}
/**
* Validates that a number is greater than the specified value (exclusive).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `exclusiveMinimum` constraint in JSON Schema.
*
* Arbitrary:
*
* During arbitrary generation, this applies an
* `exclusiveMinimum` constraint to ensure generated numbers are greater than
* the specified value.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThan = /*#__PURE__*/ makeIsGreaterThan({
	order: Number$1,
	annotate: (exclusiveMinimum) => ({
		representation: {
			id: "effect/schema/isGreaterThan",
			payload: { exclusiveMinimum: encodeNumberPayload(exclusiveMinimum) }
		},
		toJsonSchema: () => ({ exclusiveMinimum })
	})
});
/**
* Validates that a number is greater than or equal to the specified value
* (inclusive).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `minimum` constraint in JSON Schema.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `minimum` constraint
* to ensure generated numbers are greater than or equal to the specified value.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanOrEqualTo = /*#__PURE__*/ makeIsGreaterThanOrEqualTo({
	order: Number$1,
	annotate: (minimum) => ({
		representation: {
			id: "effect/schema/isGreaterThanOrEqualTo",
			payload: { minimum: encodeNumberPayload(minimum) }
		},
		toJsonSchema: () => ({ minimum })
	})
});
/**
* Validates that a number is less than the specified value (exclusive).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `exclusiveMaximum` constraint in JSON Schema.
*
* Arbitrary:
*
* During arbitrary generation, this applies an
* `exclusiveMaximum` constraint to ensure generated numbers are less than the
* specified value.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThan = /*#__PURE__*/ makeIsLessThan({
	order: Number$1,
	annotate: (exclusiveMaximum) => ({
		representation: {
			id: "effect/schema/isLessThan",
			payload: { exclusiveMaximum: encodeNumberPayload(exclusiveMaximum) }
		},
		toJsonSchema: () => ({ exclusiveMaximum })
	})
});
/**
* Validates that a number is less than or equal to the specified value
* (inclusive).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `maximum` constraint in JSON Schema.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `maximum` constraint
* to ensure generated numbers are less than or equal to the specified value.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanOrEqualTo = /*#__PURE__*/ makeIsLessThanOrEqualTo({
	order: Number$1,
	annotate: (maximum) => ({
		representation: {
			id: "effect/schema/isLessThanOrEqualTo",
			payload: { maximum: encodeNumberPayload(maximum) }
		},
		toJsonSchema: () => ({ maximum })
	})
});
/**
* Validates that a number is within a specified range. The range boundaries can
* be inclusive or exclusive based on the provided options.
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to `minimum`/`maximum` or `exclusiveMinimum`/`exclusiveMaximum`
* constraints in JSON Schema, depending on the options provided.
*
* Arbitrary:
*
* During arbitrary generation, this applies `minimum` and
* `maximum` constraints with optional `exclusiveMinimum` and
* `exclusiveMaximum` flags to ensure generated numbers fall within the
* specified range.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isBetween = /*#__PURE__*/ makeIsBetween({
	order: Number$1,
	annotate: (options) => {
		const exclusiveMinimum = options.exclusiveMinimum ? true : void 0;
		const exclusiveMaximum = options.exclusiveMaximum ? true : void 0;
		return {
			representation: {
				id: "effect/schema/isBetween",
				payload: {
					minimum: encodeNumberPayload(options.minimum),
					maximum: encodeNumberPayload(options.maximum),
					...exclusiveMinimum && { exclusiveMinimum },
					...exclusiveMaximum && { exclusiveMaximum }
				}
			},
			toJsonSchema: () => ({
				[exclusiveMinimum ? "exclusiveMinimum" : "minimum"]: options.minimum,
				[exclusiveMaximum ? "exclusiveMaximum" : "maximum"]: options.maximum
			})
		};
	}
});
/**
* Validates that a number is a multiple of the specified divisor.
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `multipleOf` constraint in JSON Schema.
* Negative divisors are normalized to their absolute value because JSON
* Schema requires `multipleOf` to be positive.
*
* **Gotchas**
*
* Throws a `RangeError` when `divisor` is zero or is not finite.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMultipleOf(divisor, annotations) {
	if (!globalThis.Number.isFinite(divisor) || divisor === 0) throw new globalThis.RangeError(`Expected a finite non-zero number, got ${globalThis.String(divisor)}`);
	divisor = globalThis.Math.abs(divisor);
	return makeFilter((input) => remainder(input, divisor) === 0, {
		expected: `a value that is a multiple of ${divisor}`,
		representation: {
			id: "effect/schema/isMultipleOf",
			payload: { divisor }
		},
		toJsonSchema: () => ({ multipleOf: divisor }),
		...annotations
	});
}
/**
* Validates that a number is a safe integer (within the safe integer range
* that can be exactly represented in JavaScript).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to `type: "integer"` with `minimum: Number.MIN_SAFE_INTEGER`
* and `maximum: Number.MAX_SAFE_INTEGER` in JSON Schema.
*
* Arbitrary:
*
* During arbitrary generation, this applies an integer constraint.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isInt(annotations) {
	return makeFilter((n) => globalThis.Number.isSafeInteger(n), {
		expected: "an integer",
		representation: {
			id: "effect/schema/isInt",
			payload: null
		},
		toJsonSchema: () => ({
			type: "integer",
			minimum: globalThis.Number.MIN_SAFE_INTEGER,
			maximum: globalThis.Number.MAX_SAFE_INTEGER
		}),
		arbitraryConstraint: { number: "integer" },
		...annotations
	});
}
/**
* Schema for integers, rejecting `NaN`, `Infinity`, and `-Infinity`.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Int = /*#__PURE__*/ Number.check(/*#__PURE__*/ isInt());
/**
* Schema for non-negative safe integers, including zero.
*
* **When to use**
*
* Use when you need a count, index, or size that cannot be negative.
*
* @see {@link Int} for safe integers that may be negative
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Natural = /*#__PURE__*/ Int.check(/*#__PURE__*/ isGreaterThanOrEqualTo(0));
/**
* Validates that a number is a 32-bit signed integer (range: -2,147,483,648 to
* 2,147,483,647).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `format: "int32"` constraint in OpenAPI 3.1,
* or `minimum`/`maximum` constraints in other JSON Schema targets.
*
* Arbitrary:
*
* During arbitrary generation, this applies integer and range
* constraints to ensure generated numbers are 32-bit signed integers.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isInt32(annotations) {
	return new FilterGroup([isInt(), isBetween({
		minimum: -0x80000000,
		maximum: 0x7fffffff
	})], {
		expected: "a 32-bit integer",
		...annotations
	});
}
/**
* Validates that a number is a 32-bit unsigned integer (range: 0 to
* 4,294,967,295).
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `format: "uint32"` constraint in OpenAPI 3.1,
* or `minimum`/`maximum` constraints in other JSON Schema targets.
*
* Arbitrary:
*
* During arbitrary generation, this applies integer and range
* constraints to ensure generated numbers are 32-bit unsigned integers.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isUint32(annotations) {
	return new FilterGroup([isInt(), isBetween({
		minimum: 0,
		maximum: 0xffffffff
	})], {
		expected: "a 32-bit unsigned integer",
		...annotations
	});
}
function encodeDatePayload(date) {
	if (globalThis.Number.isNaN(date.getTime())) throw new globalThis.RangeError(`Expected a valid Date, got ${format$1(date)}`);
	return date.toISOString();
}
/**
* Validates that a Date is greater than the specified value (exclusive).
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies an exclusive lower bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanDate = /*#__PURE__*/ makeIsGreaterThan({
	order: Date$1,
	annotate: (exclusiveMinimum) => {
		return {
			representation: {
				id: "effect/schema/isGreaterThanDate",
				payload: { exclusiveMinimum: encodeDatePayload(exclusiveMinimum) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a Date is greater than or equal to the specified date
* (inclusive).
*
* **Details**
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, as JSON Schema
* validates date strings, not Date objects.
*
* Arbitrary:
*
* During arbitrary generation, this applies an inclusive lower bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanOrEqualToDate = /*#__PURE__*/ makeIsGreaterThanOrEqualTo({
	order: Date$1,
	annotate: (minimum) => {
		return {
			representation: {
				id: "effect/schema/isGreaterThanOrEqualToDate",
				payload: { minimum: encodeDatePayload(minimum) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a Date is less than the specified value (exclusive).
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies an exclusive upper bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanDate = /*#__PURE__*/ makeIsLessThan({
	order: Date$1,
	annotate: (exclusiveMaximum) => {
		return {
			representation: {
				id: "effect/schema/isLessThanDate",
				payload: { exclusiveMaximum: encodeDatePayload(exclusiveMaximum) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a Date is less than or equal to the specified date
* (inclusive).
*
* **Details**
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, as JSON Schema
* validates date strings, not Date objects.
*
* Arbitrary:
*
* During arbitrary generation, this applies an inclusive upper bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanOrEqualToDate = /*#__PURE__*/ makeIsLessThanOrEqualTo({
	order: Date$1,
	annotate: (maximum) => {
		return {
			representation: {
				id: "effect/schema/isLessThanOrEqualToDate",
				payload: { maximum: encodeDatePayload(maximum) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a Date is within a specified range. The range boundaries can
* be inclusive or exclusive based on the provided options.
*
* **Details**
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, as JSON Schema
* validates date strings, not Date objects.
*
* Arbitrary:
*
* During arbitrary generation, this applies the specified lower and upper bounds.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isBetweenDate = /*#__PURE__*/ makeIsBetween({
	order: Date$1,
	annotate: (options) => {
		const exclusiveMinimum = options.exclusiveMinimum ? true : void 0;
		const exclusiveMaximum = options.exclusiveMaximum ? true : void 0;
		return {
			representation: {
				id: "effect/schema/isBetweenDate",
				payload: {
					minimum: encodeDatePayload(options.minimum),
					maximum: encodeDatePayload(options.maximum),
					...exclusiveMinimum && { exclusiveMinimum },
					...exclusiveMaximum && { exclusiveMaximum }
				}
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a BigInt is greater than the specified value (exclusive).
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies an exclusive lower bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanBigInt = /*#__PURE__*/ makeIsGreaterThan({
	order: BigInt$1,
	annotate: (exclusiveMinimum) => {
		return {
			representation: {
				id: "effect/schema/isGreaterThanBigInt",
				payload: { exclusiveMinimum: exclusiveMinimum.toString(10) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a BigInt is greater than or equal to the specified value
* (inclusive).
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies an inclusive lower bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanOrEqualToBigInt = /*#__PURE__*/ makeIsGreaterThanOrEqualTo({
	order: BigInt$1,
	annotate: (minimum) => {
		return {
			representation: {
				id: "effect/schema/isGreaterThanOrEqualToBigInt",
				payload: { minimum: minimum.toString(10) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a BigInt is less than the specified value (exclusive).
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies an exclusive upper bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanBigInt = /*#__PURE__*/ makeIsLessThan({
	order: BigInt$1,
	annotate: (exclusiveMaximum) => {
		return {
			representation: {
				id: "effect/schema/isLessThanBigInt",
				payload: { exclusiveMaximum: exclusiveMaximum.toString(10) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a BigInt is less than or equal to the specified value
* (inclusive).
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies an inclusive upper bound.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanOrEqualToBigInt = /*#__PURE__*/ makeIsLessThanOrEqualTo({
	order: BigInt$1,
	annotate: (maximum) => {
		return {
			representation: {
				id: "effect/schema/isLessThanOrEqualToBigInt",
				payload: { maximum: maximum.toString(10) }
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a BigInt is within a specified range. The range boundaries can
* be inclusive or exclusive based on the provided options.
*
* **Details**
*
* Arbitrary:
*
* During arbitrary generation, this applies the specified lower and upper bounds.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isBetweenBigInt = /*#__PURE__*/ makeIsBetween({
	order: BigInt$1,
	annotate: (options) => {
		const exclusiveMinimum = options.exclusiveMinimum ? true : void 0;
		const exclusiveMaximum = options.exclusiveMaximum ? true : void 0;
		return {
			representation: {
				id: "effect/schema/isBetweenBigInt",
				payload: {
					minimum: options.minimum.toString(10),
					maximum: options.maximum.toString(10),
					...exclusiveMinimum && { exclusiveMinimum },
					...exclusiveMaximum && { exclusiveMaximum }
				}
			},
			toJsonSchema: () => [{}, true]
		};
	}
});
/**
* Validates that a value has at least the specified length. Works with strings
* and arrays.
*
* **Details**
*
* JSON Schema:
*
* The bound must be finite; it is rounded down and clamped to zero. For arrays,
* this check corresponds to `minItems`. JavaScript counts UTF-16 code units
* while JSON Schema counts Unicode code points, so strings use
* `minLength: Math.ceil(minLength / 2)`, the tightest lower bound that cannot
* reject a string accepted by this check.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `minLength`
* constraint to ensure generated strings or arrays have at least the required
* length.
*
* **Example** (Checking minimum length)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const NonEmptyStringSchema = Schema.String.check(Schema.isMinLength(1))
* const NonEmptyArraySchema = Schema.Array(Schema.Number).check(Schema.isMinLength(1))
* Schema.is(NonEmptyStringSchema)("a") // => true
* Schema.is(NonEmptyArraySchema)([1]) // => true
* ```
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMinLength(minLength, annotations) {
	minLength = normalizeCardinality(minLength);
	return makeIsMinLength(minLength, Math.ceil(minLength / 2), annotations);
}
function makeIsMinLength(minLength, minCodePoints, annotations) {
	return makeFilter((input) => input.length >= minLength, {
		expected: `a value with a length of at least ${minLength}`,
		representation: {
			id: "effect/schema/isMinLength",
			payload: { minLength }
		},
		toJsonSchema: ({ type }) => type === "string" ? minLength <= 1 ? { minLength: minCodePoints } : [{ minLength: minCodePoints }, true] : type === "array" ? { minItems: minLength } : type === void 0 ? [{
			minLength: minCodePoints,
			minItems: minLength
		}, true] : [{}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: { minLength },
		...annotations
	});
}
/**
* Validates that a value has at least one element. Works with strings and arrays.
* This is equivalent to `isMinLength(1)`.
*
* **Details**
*
* JSON Schema:
*
* This check corresponds to the `minLength: 1` constraint for strings or the
* `minItems: 1` constraint for arrays in JSON Schema.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `minLength: 1`
* constraint to ensure generated strings or arrays are non-empty.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isNonEmpty(annotations) {
	return makeIsMinLength(1, 1, annotations);
}
/**
* Validates that a value has at most the specified length. Works with strings
* and arrays.
*
* **Details**
*
* JSON Schema:
*
* The bound must be finite; it is rounded down and clamped to zero. This check
* corresponds to `maxItems` for arrays. Strings use the same bound for
* `maxLength`, which cannot reject a string accepted by this check because a
* string has no more code points than UTF-16 code units.
*
* Arbitrary:
*
* During arbitrary generation, this applies a `maxLength`
* constraint to ensure generated strings or arrays have at most the required
* length.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMaxLength(maxLength, annotations) {
	maxLength = normalizeCardinality(maxLength);
	return makeFilter((input) => input.length <= maxLength, {
		expected: `a value with a length of at most ${maxLength}`,
		representation: {
			id: "effect/schema/isMaxLength",
			payload: { maxLength }
		},
		toJsonSchema: ({ type }) => type === "string" ? maxLength === 0 ? { maxLength } : [{ maxLength }, true] : type === "array" ? { maxItems: maxLength } : type === void 0 ? [{
			maxLength,
			maxItems: maxLength
		}, true] : [{}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: { maxLength },
		...annotations
	});
}
/**
* Validates that a value's length is within the specified range. Works with
* strings and arrays.
*
* **Details**
*
* JSON Schema:
*
* Both bounds must be finite; they are rounded down and clamped to zero. Arrays
* use the same bounds for `minItems` and `maxItems`. JavaScript counts UTF-16
* code units while JSON Schema counts Unicode code points, so strings use
* `Math.ceil(minimum / 2)` for `minLength` and `maximum` for `maxLength`. These
* are the tightest bounds that cannot reject a string accepted by this check.
*
* Arbitrary:
*
* During arbitrary generation, this applies `minLength` and
* `maxLength` constraints to ensure generated strings or arrays have a length
* within the specified range.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isBetweenLength(minimum, maximum, annotations) {
	minimum = normalizeCardinality(minimum);
	maximum = normalizeCardinality(maximum);
	return makeFilter((input) => input.length >= minimum && input.length <= maximum, {
		expected: minimum === maximum ? `a value with a length of ${minimum}` : `a value with a length between ${minimum} and ${maximum}`,
		representation: {
			id: "effect/schema/isBetweenLength",
			payload: {
				minimum,
				maximum
			}
		},
		toJsonSchema: ({ type }) => type === "string" ? maximum === 0 || Math.ceil(minimum / 2) > maximum ? {
			minLength: Math.ceil(minimum / 2),
			maxLength: maximum
		} : [{
			minLength: Math.ceil(minimum / 2),
			maxLength: maximum
		}, true] : type === "array" ? {
			minItems: minimum,
			maxItems: maximum
		} : type === void 0 ? [{
			minLength: Math.ceil(minimum / 2),
			maxLength: maximum,
			minItems: minimum,
			maxItems: maximum
		}, true] : [{}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: {
			minLength: minimum,
			maxLength: maximum
		},
		...annotations
	});
}
/**
* Validates that a string contains at least the specified number of Unicode code points.
*
* **Details**
*
* The bound must be finite; it is rounded down and clamped to zero. This check
* corresponds to `minLength` in JSON Schema and guides arbitrary generation by
* code point count.
*
* **Gotchas**
*
* Code points are not grapheme clusters: combining marks and joined emoji can
* contribute multiple code points to one visible character. Unpaired UTF-16
* surrogates count as one code point each. This check does not normalize strings.
*
* @see {@link isMinLength} for counting UTF-16 code units
* @see {@link isMaxCodePoints}
* @see {@link isBetweenCodePoints}
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMinCodePoints(minCodePoints, annotations) {
	minCodePoints = normalizeCardinality(minCodePoints);
	return makeFilter((input) => countCodePointsUpTo(input, minCodePoints) >= minCodePoints, {
		expected: `a string with at least ${minCodePoints} code points`,
		representation: {
			id: "effect/schema/isMinCodePoints",
			payload: { minCodePoints }
		},
		toJsonSchema: () => ({ minLength: minCodePoints }),
		arbitraryConstraint: { minCodePoints },
		...annotations
	});
}
/**
* Validates that a string contains at most the specified number of Unicode code points.
*
* **Details**
*
* The bound must be finite; it is rounded down and clamped to zero. This check
* corresponds to `maxLength` in JSON Schema and guides arbitrary generation by
* code point count.
*
* **Gotchas**
*
* Code points are not grapheme clusters: combining marks and joined emoji can
* contribute multiple code points to one visible character. Unpaired UTF-16
* surrogates count as one code point each. This check does not normalize strings.
*
* @see {@link isMaxLength} for counting UTF-16 code units
* @see {@link isMinCodePoints}
* @see {@link isBetweenCodePoints}
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMaxCodePoints(maxCodePoints, annotations) {
	maxCodePoints = normalizeCardinality(maxCodePoints);
	return makeFilter((input) => countCodePointsUpTo(input, maxCodePoints + 1) <= maxCodePoints, {
		expected: `a string with at most ${maxCodePoints} code points`,
		representation: {
			id: "effect/schema/isMaxCodePoints",
			payload: { maxCodePoints }
		},
		toJsonSchema: () => ({ maxLength: maxCodePoints }),
		arbitraryConstraint: { maxCodePoints },
		...annotations
	});
}
/**
* Validates that a string's Unicode code point count is within the specified inclusive range.
*
* **Details**
*
* Bounds must be finite; they are rounded down and clamped to zero. Equal bounds
* require an exact count. This check corresponds to `minLength` and `maxLength`
* in JSON Schema and guides arbitrary generation by code point count.
*
* **Gotchas**
*
* Code points are not grapheme clusters: combining marks and joined emoji can
* contribute multiple code points to one visible character. Unpaired UTF-16
* surrogates count as one code point each. This check does not normalize strings.
*
* @see {@link isBetweenLength} for counting UTF-16 code units
* @see {@link isMinCodePoints}
* @see {@link isMaxCodePoints}
* @stability stable
* @category validation
* @since 4.0.0
*/
function isBetweenCodePoints(minimum, maximum, annotations) {
	minimum = normalizeCardinality(minimum);
	maximum = normalizeCardinality(maximum);
	return makeFilter((input) => {
		const count = countCodePointsUpTo(input, maximum + 1);
		return count >= minimum && count <= maximum;
	}, {
		expected: minimum === maximum ? `a string with ${minimum} code points` : `a string with between ${minimum} and ${maximum} code points`,
		representation: {
			id: "effect/schema/isBetweenCodePoints",
			payload: {
				minimum,
				maximum
			}
		},
		toJsonSchema: () => ({ allOf: [{ minLength: minimum }, { maxLength: maximum }] }),
		arbitraryConstraint: {
			minCodePoints: minimum,
			maxCodePoints: maximum
		},
		...annotations
	});
}
function countCodePointsUpTo(input, limit) {
	if (limit === 0) return 0;
	let count = 0;
	for (const _ of input) if (++count >= limit) break;
	return count;
}
function normalizeCardinality(value) {
	if (!globalThis.Number.isFinite(value)) throw new globalThis.RangeError(`Expected a finite number, got ${value}`);
	return Math.max(0, Math.floor(value));
}
/**
* Validates that a value has at least the specified size. Works with values
* that have a `size` property, such as `Set` or `Map`.
*
* **Details**
*
* The bound must be finite; it is rounded down and clamped to zero.
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, as it applies to
* values with a `size` property rather than standard JSON Schema types.
*
* Arbitrary:
*
* During arbitrary generation, this applies a node-local `minSize` constraint.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMinSize(minSize, annotations) {
	minSize = normalizeCardinality(minSize);
	return makeFilter((input) => input.size >= minSize, {
		expected: `a value with a size of at least ${minSize}`,
		representation: {
			id: "effect/schema/isMinSize",
			payload: { minSize }
		},
		toJsonSchema: () => [{}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: { minSize },
		...annotations
	});
}
/**
* Validates that a value has at most the specified size. Works with values
* that have a `size` property, such as `Set` or `Map`.
*
* **Details**
*
* The bound must be finite; it is rounded down and clamped to zero.
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, as it applies to
* values with a `size` property rather than standard JSON Schema types.
*
* Arbitrary:
*
* During arbitrary generation, this applies a node-local `maxSize` constraint.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMaxSize(maxSize, annotations) {
	maxSize = normalizeCardinality(maxSize);
	return makeFilter((input) => input.size <= maxSize, {
		expected: `a value with a size of at most ${maxSize}`,
		representation: {
			id: "effect/schema/isMaxSize",
			payload: { maxSize }
		},
		toJsonSchema: () => [{}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: { maxSize },
		...annotations
	});
}
/**
* Validates that a value's size is within the specified range. Works with
* values that have a `size` property, such as `Set` or `Map`.
*
* **Details**
*
* Both bounds must be finite; they are rounded down and clamped to zero.
*
* JSON Schema:
*
* This check does not have a direct JSON Schema equivalent, as it applies to
* values with a `size` property rather than standard JSON Schema types.
*
* Arbitrary:
*
* During arbitrary generation, this applies node-local `minSize` and `maxSize` constraints.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isBetweenSize(minimum, maximum, annotations) {
	minimum = normalizeCardinality(minimum);
	maximum = normalizeCardinality(maximum);
	return makeFilter((input) => input.size >= minimum && input.size <= maximum, {
		expected: minimum === maximum ? `a value with a size of ${minimum}` : `a value with a size between ${minimum} and ${maximum}`,
		representation: {
			id: "effect/schema/isBetweenSize",
			payload: {
				minimum,
				maximum
			}
		},
		toJsonSchema: () => [{}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: {
			minSize: minimum,
			maxSize: maximum
		},
		...annotations
	});
}
/**
* Validates that an object contains at least the specified number of
* own enumerable properties, including both string and symbol keys.
*
* **Details**
*
* The bound must be finite; it is rounded down and clamped to zero.
*
* JSON Schema:
*
* This check corresponds to `minProperties` in JSON Schema. Effect applies the
* check to the decoded object, while JSON Schema applies it to the original
* input. Defaults and property transformations can therefore produce different
* results.
*
* Arbitrary:
*
* During arbitrary generation, this applies a node-local `minProperties` constraint.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMinProperties(minProperties, annotations) {
	minProperties = normalizeCardinality(minProperties);
	return makeFilter((input) => ownEnumerableKeys(input).length >= minProperties, {
		expected: `a value with at least ${minProperties === 1 ? "1 entry" : `${minProperties} entries`}`,
		representation: {
			id: "effect/schema/isMinProperties",
			payload: { minProperties }
		},
		toJsonSchema: ({ type }) => type === "object" ? { minProperties } : [{ minProperties }, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: { minProperties },
		...annotations
	});
}
/**
* Validates that an object contains at most the specified number of own
* enumerable properties, including both string and symbol keys.
*
* **Details**
*
* The bound must be finite; it is rounded down and clamped to zero.
*
* JSON Schema:
*
* This check corresponds to `maxProperties` in JSON Schema. Effect applies the
* check to the decoded object, while JSON Schema applies it to the original
* input. Excess-property handling and property transformations can therefore
* produce different results.
*
* Arbitrary:
*
* During arbitrary generation, this applies a node-local `maxProperties` constraint.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isMaxProperties(maxProperties, annotations) {
	maxProperties = normalizeCardinality(maxProperties);
	return makeFilter((input) => ownEnumerableKeys(input).length <= maxProperties, {
		expected: `a value with at most ${maxProperties === 1 ? "1 entry" : `${maxProperties} entries`}`,
		representation: {
			id: "effect/schema/isMaxProperties",
			payload: { maxProperties }
		},
		toJsonSchema: ({ type }) => type === "object" ? { maxProperties } : [{ maxProperties }, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: { maxProperties },
		...annotations
	});
}
/**
* Validates that an object contains between `minimum` and `maximum` own
* enumerable properties (inclusive), including both string and symbol keys.
*
* **Details**
*
* Both bounds must be finite; they are rounded down and clamped to zero.
*
* JSON Schema:
*
* This check corresponds to `minProperties` and `maxProperties` in JSON
* Schema. Effect applies the check to the decoded object, while JSON Schema
* applies it to the original input. Defaults, excess-property handling, and
* property transformations can therefore produce different results.
*
* Arbitrary:
*
* During arbitrary generation, this applies node-local `minProperties` and `maxProperties` constraints.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isBetweenProperties(minimum, maximum, annotations) {
	minimum = normalizeCardinality(minimum);
	maximum = normalizeCardinality(maximum);
	return makeFilter((input) => {
		const size = ownEnumerableKeys(input).length;
		return size >= minimum && size <= maximum;
	}, {
		expected: minimum === maximum ? `a value with exactly ${minimum === 1 ? "1 entry" : `${minimum} entries`}` : `a value with between ${minimum} and ${maximum} entries`,
		representation: {
			id: "effect/schema/isBetweenProperties",
			payload: {
				minimum,
				maximum
			}
		},
		toJsonSchema: ({ type }) => type === "object" ? {
			minProperties: minimum,
			maxProperties: maximum
		} : [{
			minProperties: minimum,
			maxProperties: maximum
		}, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		arbitraryConstraint: {
			minProperties: minimum,
			maxProperties: maximum
		},
		...annotations
	});
}
/**
* Validates that every own enumerable property key of an object satisfies the encoded side
* of the provided key schema.
*
* **Details**
*
* Checks both string and symbol keys. Non-enumerable and inherited properties
* are ignored.
*
* JSON Schema:
* This check corresponds to `propertyNames` in JSON Schema. Effect checks the
* decoded object's keys, including symbols, while JSON Schema checks the string
* names in the original input. Property transformations and excess-property
* handling can therefore produce different results.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isPropertyNames(keySchema, annotations) {
	const propertyNames = toEncoded(keySchema);
	const parser = _issue(propertyNames.ast);
	return makeFilter((input, ast, options) => {
		const keys = ownEnumerableKeys(input);
		const issues = [];
		for (const key of keys) {
			const issue = parser(key, options);
			if (issue !== void 0) {
				issues.push(new Pointer([key], issue));
				if (options.errors === "first") break;
			}
		}
		if (isArrayNonEmpty(issues)) return new Composite(ast, issues, input, options);
		return true;
	}, {
		expected: "an object with property names matching the schema",
		representation: {
			id: "effect/schema/isPropertyNames",
			payload: null,
			schemas: [propertyNames.ast]
		},
		toJsonSchema: ({ schemas, type }) => type === "object" ? { propertyNames: schemas[0] } : [{ propertyNames: schemas[0] }, true],
		[STRUCTURAL_ANNOTATION_KEY]: true,
		...annotations
	});
}
/**
* Validates that all items in an array are unique according to Effect equality.
*
* **Details**
*
* JSON Schema:
* This check corresponds to the `uniqueItems: true` constraint in JSON Schema.
*
* Arbitrary:
* During arbitrary generation, this applies a node-local identity selector
* for constructive uniqueness using Effect equality.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
function isUnique(annotations) {
	return makeFilter((input) => dedupe(input).length === input.length, {
		expected: "an array with unique items",
		representation: {
			id: "effect/schema/isUnique",
			payload: null
		},
		toJsonSchema: () => ({ uniqueItems: true }),
		arbitraryConstraint: { uniqueBy: identity },
		...annotations
	});
}
/**
* Validates that all first elements in an array of key-value tuples are unique according to Effect equality.
*
* **Details**
*
* Arbitrary:
* During arbitrary generation, this projects each entry to its key for constructive uniqueness.
*
* JSON Schema:
* JSON Schema has no equivalent constraint, so this check is omitted from generated documents.
*
* @see {@link isUnique} for validating uniqueness of complete array elements
* @stability stable
* @category validation
* @since 4.0.0
*/
function isUniqueKey(annotations) {
	return makeFilter((input) => dedupe(input.map(([key]) => key)).length === input.length, {
		expected: "an array with unique keys",
		representation: {
			id: "effect/schema/isUniqueKey",
			payload: null
		},
		arbitraryConstraint: { uniqueBy: (entry) => entry[0] },
		...annotations
	});
}
/**
* Schema for non-empty strings. Validates that a string has at least one
* character.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const NonEmptyString = /*#__PURE__*/ String.check(/*#__PURE__*/ isNonEmpty());
/**
* Schema for strings whose JavaScript `length` is exactly `1`.
*
* **When to use**
*
* Use to validate string values that must have `length === 1`.
*
* **Gotchas**
*
* This schema uses JavaScript `String.length`, so visible characters made from
* multiple UTF-16 code units do not satisfy `length === 1`.
*
* @see {@link String} for unconstrained string values
* @see {@link NonEmptyString} for strings with length greater than zero
* @see {@link isBetweenLength} for the underlying length check
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Char = /*#__PURE__*/ String.check(/*#__PURE__*/ isBetweenLength(1, 1));
const getErrorOptionsKey = (options) => (options?.includeStack === true ? 1 : 0) | (options?.excludeCause === true ? 2 : 0);
const getErrorOptions = (key) => {
	switch (key) {
		case 0: return;
		case 1: return { includeStack: true };
		case 2: return { excludeCause: true };
		case 3: return {
			includeStack: true,
			excludeCause: true
		};
	}
};
const errorSchemaCache = [];
/**
* Schema for JavaScript `Error` objects.
*
* **Details**
*
* Default JSON serializer:
*
* Encodes an `Error` as an object with `message`, optional `name`, and optional
* `cause` properties, and decodes that object back into an `Error`. Stack
* traces are omitted by default for security. Pass `{ includeStack: true }` to
* include stack traces, or `{ excludeCause: true }` to omit causes.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function ErrorInstance(options) {
	const key = getErrorOptionsKey(options);
	const cached = errorSchemaCache[key];
	if (cached !== void 0) return cached;
	const normalizedOptions = getErrorOptions(key);
	const schema = instanceOf(globalThis.Error, {
		representation: {
			id: "effect/schema/Error",
			payload: normalizedOptions ?? null
		},
		expected: "Error",
		toCodecJson: () => link()(JsonError, errorFromJsonError(normalizedOptions))
	});
	errorSchemaCache[key] = schema;
	return schema;
}
const defectSchemaCache = [];
/**
* Schema for unexpected defect values represented as `unknown` with a JSON
* encoded form.
*
* **When to use**
*
* Use when you need a schema for `Cause` defects or other unexpected failures
* whose runtime value may be any value.
*
* **Details**
*
* The encoded side is {@link Json}. During decoding, JSON objects with a string
* `message` property are decoded into JavaScript `Error` values, preserving a
* non-default `name` and any string `stack`. Other JSON values decode
* unchanged.
*
* During encoding, JavaScript `Error` values encode to JSON objects with
* `name`, `message`, and optional `cause` properties. Pass
* `{ includeStack: true }` to include string stack traces in encoded `Error`
* defects, or `{ excludeCause: true }` to omit causes. Other values are
* serialized through Effect's JSON formatter and then parsed back into JSON
* when possible.
*
* **Gotchas**
*
* This schema is for carrying defects across JSON boundaries, not for
* preserving every JavaScript value exactly. Some values cannot round-trip
* unchanged:
*
* - A non-`Error` object such as `{ message: "boom" }` encodes as an
*   error-shaped JSON object and decodes back as an `Error`.
* - JSON serialization normalizes unsupported values. For example,
*   `undefined` array elements encode as `null`, unsupported object properties
*   are omitted, and circular references are dropped.
* - Values that cannot be represented as JSON fall back to Effect's formatted
*   string representation.
*
* @see {@link ErrorInstance} for a schema that only accepts JavaScript `Error` values.
* @stability stable
* @category schemas
* @since 4.0.0
*/
function Defect(options) {
	const key = getErrorOptionsKey(options);
	const cached = defectSchemaCache[key];
	if (cached !== void 0) return cached;
	const schema = Json.pipe(decodeTo(Unknown, defectFromJson(getErrorOptions(key))));
	defectSchemaCache[key] = schema;
	return schema;
}
/**
* Schema for readonly maps whose keys and values conform to the provided
* schemas.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function ReadonlyMap(key, value) {
	const schema = declareConstructor()([key, value], ([key, value]) => {
		const array = ArraySchema(Tuple([key, value]));
		return (input, ast, options) => {
			if (input instanceof globalThis.Map) return mapBothEager(decodeUnknownEffect$1(array)([...input], options), {
				onSuccess: (array) => new globalThis.Map(array),
				onFailure: (issue) => makeCompositeAtKey(ast, "entries", issue, input, options)
			});
			return fail(new InvalidType(ast, input, options));
		};
	}, {
		representation: {
			id: "effect/schema/ReadonlyMap",
			payload: null
		},
		expected: "ReadonlyMap",
		toCodec: ([key, value]) => link()(ArraySchema(Tuple([key, value])), transform$1({
			decode: (entries) => new globalThis.Map(entries),
			encode: (map) => [...map.entries()]
		}))
	});
	return make(schema.ast, {
		key,
		value
	});
}
/**
* Schema for readonly sets whose values conform to the provided element schema.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function ReadonlySet(value) {
	const schema = declareConstructor()([value], ([value]) => {
		const array = ArraySchema(value);
		return (input, ast, options) => {
			if (input instanceof globalThis.Set) return mapBothEager(decodeUnknownEffect$1(array)([...input], options), {
				onSuccess: (array) => new globalThis.Set(array),
				onFailure: (issue) => makeCompositeAtKey(ast, "values", issue, input, options)
			});
			return fail(new InvalidType(ast, input, options));
		};
	}, {
		representation: {
			id: "effect/schema/ReadonlySet",
			payload: null
		},
		expected: "ReadonlySet",
		toCodec: ([value]) => link()(ArraySchema(value), transform$1({
			decode: (values) => new globalThis.Set(values),
			encode: (set) => [...set.values()]
		}))
	});
	return make(schema.ast, { value });
}
/**
* Schema for JavaScript `RegExp` objects.
*
* **Details**
*
* The default JSON serializer encodes a `RegExp` as `{ source, flags }`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const RegExp = /*#__PURE__*/ instanceOf(globalThis.RegExp, {
	representation: {
		id: "effect/schema/RegExp",
		payload: null
	},
	expected: "RegExp",
	toCodecJson: () => link()(Struct({
		source: String,
		flags: String
	}), transformEffect$1({
		decode: (e, options) => try_({
			try: () => new globalThis.RegExp(e.source, e.flags),
			catch: () => new InvalidValue({ expected: "valid RegExp source and flags" }, e, options)
		}),
		encode: (regExp) => succeed({
			source: regExp.source,
			flags: regExp.flags
		})
	}))
});
const URLString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a URL" });
/**
* Schema for JavaScript `URL` objects.
*
* **Details**
*
* Default JSON serializer:
*
* - encodes `URL` as a `string`
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const URL = /*#__PURE__*/ instanceOf(globalThis.URL, {
	representation: {
		id: "effect/schema/URL",
		payload: null
	},
	expected: "URL",
	toCodecJson: () => link()(URLString, urlFromString)
});
/**
* Schema that decodes a `string` into a `URL`.
*
* **Details**
*
* Decoding:
* - A **valid** URL `string` is decoded as a `URL`
*
* Encoding:
* - A `URL` is encoded as a `string`
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const URLFromString = /*#__PURE__*/ URLString.pipe(/*#__PURE__*/ decodeTo(URL, urlFromString));
const DateString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a Date" });
/**
* Schema for valid JavaScript `Date` objects.
*
* **When to use**
*
* Use to validate in-memory values that must already be valid JavaScript date
* objects.
*
* **Details**
*
* This schema accepts `Date` instances whose timestamp is not `NaN`. The
* default JSON serializer encodes dates as ISO 8601 strings.
*
* **Example** (Defining a Date schema)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const date = Schema.decodeUnknownSync(Schema.Date)(new Date("2024-01-01"))
* date.toISOString() // => "2024-01-01T00:00:00.000Z"
* ```
*
* @see {@link DateFromString} for decoding strings into Date instances
* @see {@link DateFromMillis} for decoding epoch milliseconds into Date instances
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Date = /*#__PURE__*/ declare((input) => input instanceof globalThis.Date && !globalThis.Number.isNaN(input.getTime()), {
	representation: {
		id: "effect/schema/Date",
		payload: null
	},
	expected: "a valid Date",
	toCodecJson: () => link()(DateString, dateFromString)
});
/**
* Schema that decodes a string into a JavaScript `Date`.
*
* **When to use**
*
* Use to model string-encoded dates that decode to JavaScript `Date` objects
* and encode back to strings.
*
* **Details**
*
* Decoding:
* The string is passed to JavaScript `Date` construction.
*
* Encoding:
* A `Date` is encoded as an ISO string.
*
* Invalid date strings fail decoding.
*
* @see {@link DateFromMillis} for decoding epoch milliseconds into Date instances
* @see {@link DateTimeUtcFromString} for decoding date-time strings into UTC values
* @see {@link Date} for accepting Date instances directly
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const DateFromString = /*#__PURE__*/ DateString.pipe(/*#__PURE__*/ decodeTo(Date, dateFromString));
/**
* Schema that decodes epoch milliseconds into a JavaScript `Date`.
*
* **When to use**
*
* Use to model numeric millisecond timestamps that decode to JavaScript `Date`
* objects and encode back to numbers.
*
* **Details**
*
* Decoding:
* A safe integer number of milliseconds since the Unix epoch is decoded as a
* `Date`.
*
* Encoding:
* A `Date` is encoded as its millisecond timestamp.
*
* **Gotchas**
*
* JavaScript `Date` supports a narrower range than safe integers, so integers
* outside the supported `Date` range fail decoding.
*
* @see {@link DateFromString} for decoding string-encoded dates
* @see {@link DateTimeUtcFromMillis} for decoding epoch milliseconds into UTC values
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const DateFromMillis = /*#__PURE__*/ Int.pipe(/*#__PURE__*/ decodeTo(Date, dateFromMillis));
const JsonString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as JSON" });
/**
* Returns a schema that decodes a JSON string and then decodes the parsed value
* using the given schema.
*
* **Details**
*
* This is useful when working with JSON-encoded strings where the actual
* structure of the value is known and described by an existing schema.
*
* During decoding, the resulting schema first parses the input string as JSON,
* using `reviver` when provided, and then runs the provided schema on the
* parsed result. During encoding, it first encodes with the provided schema and
* then passes the result to `JSON.stringify` with the optional `replacer` and
* `space`.
*
* **Example** (Formatting encoded JSON)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Struct({ a: Schema.Number })
* const schemaFromJsonString = Schema.fromJsonString(schema, { space: 2 })
*
* Schema.encodeSync(schemaFromJsonString)({ a: 1 }) // => "{\n  \"a\": 1\n}"
* ```
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function fromJsonString(schema, options) {
	return JsonString.pipe(decodeTo(schema, fromJsonString$1(options)));
}
/** @internal */
const UnknownFromJsonString = /*#__PURE__*/ fromJsonString(Unknown);
/**
* Schema for JavaScript `File` objects.
*
* **Details**
*
* The default JSON serializer encodes a `File` as `{ data, type, name, lastModified }`
* where `data` is base64-encoded.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const File = /*#__PURE__*/ instanceOf(globalThis.File, {
	representation: {
		id: "effect/schema/File",
		payload: null
	},
	expected: "File",
	toCodecJson: () => link()(Struct({
		data: String.check(isBase64()),
		type: String,
		name: String,
		lastModified: Int
	}), transformEffect$1({
		decode: (e, options) => match$1(decode$1(e.data), {
			onFailure: () => fail(new InvalidValue({ expected: "a valid Base64 string" }, e.data, options)),
			onSuccess: (bytes) => {
				const buffer = new globalThis.Uint8Array(bytes);
				return succeed(new globalThis.File([buffer], e.name, {
					type: e.type,
					lastModified: e.lastModified
				}));
			}
		}),
		encode: (file, options) => tryPromise({
			try: async () => {
				const bytes = new globalThis.Uint8Array(await file.arrayBuffer());
				return {
					data: encode$2(bytes),
					type: file.type,
					name: file.name,
					lastModified: file.lastModified
				};
			},
			catch: () => new InvalidValue({ expected: "a readable File" }, file, options)
		})
	}))
});
/**
* Schema for JavaScript `FormData` objects.
*
* **Details**
*
* The default JSON serializer encodes a `FormData` as an array of `[key, entry]`
* pairs where each entry is tagged as `"String"` or `"File"`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const FormData = /*#__PURE__*/ declare((u) => u instanceof globalThis.FormData, {
	representation: {
		id: "effect/schema/FormData",
		payload: null
	},
	expected: "FormData",
	toCodecJson: () => link()(ArraySchema(Tuple([String, Union([Struct({
		_tag: tag("String"),
		value: String
	}), Struct({
		_tag: tag("File"),
		value: File
	})])])), transformEffect$1({
		decode: (e) => {
			const out = new globalThis.FormData();
			for (const [key, entry] of e) out.append(key, entry.value);
			return succeed(out);
		},
		encode: (formData) => {
			return succeed(globalThis.Array.from(formData.entries()).map(([key, value]) => {
				if (typeof value === "string") return [key, {
					_tag: "String",
					value
				}];
				else return [key, {
					_tag: "File",
					value
				}];
			}));
		}
	}))
});
/**
* Schema for decoding `FormData` through a bracket-notation tree.
*
* **When to use**
*
* Use to decode browser or multipart form data into a structured schema value.
*
* **Details**
*
* The decoding process has two steps:
*
* 1. Parse `FormData` into a nested tree record.
* 2. Decode the parsed value with the given schema.
*
* You can express nested values using bracket notation.
*
* If you want to decode string fields into non-string primitive values, use
* `Schema.toCodecStringTree`.
*
* **Example** (Decoding a flat structure)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.fromFormData(
*   Schema.Struct({
*     a: Schema.String
*   })
* )
*
* const formData = new FormData()
* formData.append("a", "1")
* formData.append("b", "2")
*
* Schema.decodeUnknownSync(schema)(formData) // => { a: "1" }
* ```
*
* **Example** (Decoding nested fields)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.fromFormData(
*   Schema.Struct({
*     a: Schema.String,
*     b: Schema.Struct({
*       c: Schema.String,
*       d: Schema.String
*     })
*   })
* )
*
* const formData = new FormData()
* formData.append("a", "1")
* formData.append("b[c]", "2")
* formData.append("b[d]", "3")
*
* Schema.decodeUnknownSync(schema)(formData) // => { a: "1", b: { c: "2", d: "3" } }
* ```
*
* **Example** (Parsing non-string values)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.fromFormData(
*   Schema.toCodecStringTree(
*     Schema.Struct({
*       a: Schema.Int
*     })
*   )
* )
*
* const formData = new FormData()
* formData.append("a", "1")
*
* Schema.decodeUnknownSync(schema)(formData) // => { a: 1 }
* ```
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function fromFormData(schema) {
	return FormData.pipe(decodeTo(schema, fromFormData$1));
}
/**
* Schema for JavaScript `URLSearchParams` objects.
*
* **Details**
*
* The default JSON serializer encodes a `URLSearchParams` as a query string.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const URLSearchParams = /*#__PURE__*/ instanceOf(globalThis.URLSearchParams, {
	representation: {
		id: "effect/schema/URLSearchParams",
		payload: null
	},
	expected: "URLSearchParams",
	toCodecJson: () => link()(String.annotate({ expected: "a query string that will be decoded as URLSearchParams" }), transform$1({
		decode: (e) => new globalThis.URLSearchParams(e),
		encode: (params) => params.toString()
	}))
});
/**
* Schema for decoding `URLSearchParams` through a bracket-notation tree.
*
* **When to use**
*
* Use to decode query parameters into a structured schema value.
*
* **Details**
*
* The decoding process has two steps:
*
* 1. Parse `URLSearchParams` into a nested tree record.
* 2. Decode the parsed value with the given schema.
*
* You can express nested values using bracket notation.
*
* If you want to decode values that are not strings, use
* `Schema.toCodecStringTree`. This serializer preserves values such as
* numbers when compatible with the schema.
*
* **Example** (Decoding a flat structure)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.fromURLSearchParams(
*   Schema.Struct({
*     a: Schema.String
*   })
* )
*
* const urlSearchParams = new URLSearchParams("a=1&b=2")
*
* Schema.decodeUnknownSync(schema)(urlSearchParams) // => { a: "1" }
* ```
*
* **Example** (Decoding nested fields)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.fromURLSearchParams(
*   Schema.Struct({
*     a: Schema.String,
*     b: Schema.Struct({
*       c: Schema.String,
*       d: Schema.String
*     })
*   })
* )
*
* const urlSearchParams = new URLSearchParams("a=1&b[c]=2&b[d]=3")
*
* Schema.decodeUnknownSync(schema)(urlSearchParams) // => { a: "1", b: { c: "2", d: "3" } }
* ```
*
* **Example** (Parsing non-string values)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.fromURLSearchParams(
*   Schema.toCodecStringTree(
*     Schema.Struct({
*       a: Schema.Int
*     })
*   )
* )
*
* const urlSearchParams = new URLSearchParams("a=1&b=2")
*
* Schema.decodeUnknownSync(schema)(urlSearchParams) // => { a: 1 }
* ```
*
* @stability stable
* @category decoding
* @since 4.0.0
*/
function fromURLSearchParams(schema) {
	return URLSearchParams.pipe(decodeTo(schema, fromURLSearchParams$1));
}
/**
* Schema that parses a string into a `number` using JavaScript
* number coercion.
*
* **Details**
*
* Decoding:
* A `string` is decoded as a number, including possible non-finite values such as
* `NaN`, `Infinity`, and `-Infinity`. Use `FiniteFromString` to reject non-finite
* numbers.
*
* Encoding:
* A number is encoded as a `string`, preserving negative zero as `"-0"`.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const NumberFromString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a number" }).pipe(/*#__PURE__*/ decodeTo(Number, numberFromString));
/**
* Schema that parses a string into a finite number.
*
* **Details**
*
* Decoding:
* - A `string` is decoded as a finite number, rejecting `NaN`, `Infinity`, and
*   `-Infinity` values.
*
* Encoding:
* - A finite number is encoded as a `string`, preserving negative zero as `"-0"`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const FiniteFromString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a finite number" }).pipe(/*#__PURE__*/ decodeTo(Finite, numberFromString));
/**
* Schema that parses a string into a `bigint`.
*
* **When to use**
*
* Use to parse signed base-10 integer strings into bigint values while encoding
* bigint values back to decimal strings.
*
* **Details**
*
* Decoding:
* - A `string` is decoded as a `bigint`.
*
* Encoding:
* - A `bigint` is encoded as a `string`.
*
* **Gotchas**
*
* Decoding accepts only strings matching `^-?\d+$`.
*
* @see {@link isStringBigInt} for the string predicate used by this schema
* @see {@link BigInt} for validating values that are already bigint values
* @see {@link NumberFromString} for parsing JavaScript number strings, including non-finite values
* @see {@link BigDecimalFromString} for parsing decimal number strings
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const BigIntFromString = /*#__PURE__*/ make(bigIntString).pipe(/*#__PURE__*/ decodeTo(BigInt, bigintFromString));
/**
* Schema for strings that contains no leading or trailing whitespaces.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Trimmed = /*#__PURE__*/ String.check(/*#__PURE__*/ isTrimmed());
/**
* Schema that trims whitespace from a string.
*
* **Details**
*
* Decoding:
* - A `string` is decoded as a string with no leading or trailing whitespaces.
*
* Encoding:
* - The trimmed string is encoded as is.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Trim = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a trimmed string" }).pipe(/*#__PURE__*/ decodeTo(Trimmed, /*#__PURE__*/ trim()));
/**
* Decodes a base64 (RFC4648) encoded string into a UTF-8 string.
*
* **Details**
*
* Decoding:
* - A **valid** base64 encoded string is decoded as a UTF-8 `string`.
*
* Encoding:
* - A `string` is encoded as a base64-encoded string.
* - Encoding fails if the string contains an unpaired UTF-16 surrogate.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const StringFromBase64 = /*#__PURE__*/ String.annotate({ expected: "a base64 encoded string that will be decoded as a UTF-8 string" }).pipe(/*#__PURE__*/ decodeTo(String, stringFromBase64String));
/**
* Decodes a base64 (URL) encoded string into a UTF-8 string.
*
* **Details**
*
* Decoding:
* - A **valid** base64 (URL) encoded string is decoded as a UTF-8 `string`.
*
* Encoding:
* - A `string` is encoded as a base64 (URL) encoded string.
* - Encoding fails if the string contains an unpaired UTF-16 surrogate.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const StringFromBase64Url = /*#__PURE__*/ String.annotate({ expected: "a base64 (URL) encoded string that will be decoded as a UTF-8 string" }).pipe(/*#__PURE__*/ decodeTo(String, stringFromBase64UrlString));
/**
* Decodes a hex encoded string into a UTF-8 string.
*
* **Details**
*
* Decoding:
* - A **valid** hex encoded string is decoded as a UTF-8 `string`.
*
* Encoding:
* - A `string` is encoded as a hex string.
* - Encoding fails if the string contains an unpaired UTF-16 surrogate.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const StringFromHex = /*#__PURE__*/ String.annotate({ expected: "a hex encoded string that will be decoded as a UTF-8 string" }).pipe(/*#__PURE__*/ decodeTo(String, stringFromHexString));
/**
* Decodes a URI component encoded string into a UTF-8 string.
* Can be used to store data in a URL.
*
* **Details**
*
* Decoding:
* - A **valid** URI component encoded string is decoded as a UTF-8 `string`.
*
* Encoding:
* - A `string` is encoded as a URI component encoded string.
* - Encoding fails if the string contains an unpaired UTF-16 surrogate.
*
* **Example** (Decoding URI component strings)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const PaginationSchema = Schema.Struct({
*   maxItemPerPage: Schema.Number,
*   page: Schema.Number
* })
*
* const UrlSchema = Schema.StringFromUriComponent.pipe(
*   Schema.decodeTo(Schema.fromJsonString(PaginationSchema))
* )
*
* Schema.encodeSync(UrlSchema)({ maxItemPerPage: 10, page: 1 }) // => "%7B%22maxItemPerPage%22%3A10%2C%22page%22%3A1%7D"
* ```
*
* @stability stable
* @category schemas
* @since 3.12.0
*/
const StringFromUriComponent = /*#__PURE__*/ String.annotate({ expected: "a URI component encoded string that will be decoded as a UTF-8 string" }).pipe(/*#__PURE__*/ decodeTo(String, stringFromUriComponent));
/**
* Schema for property keys accepted by Effect schemas: finite `number`,
* `symbol`, or `string`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const PropertyKey = /*#__PURE__*/ Union([
	Finite,
	Symbol,
	String
]);
/**
* Schema for a Standard Schema v1 failure result.
*
* **Details**
*
* The result contains an `issues` array where each issue has a message and an
* optional path made of property keys or keyed path segments.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const StandardSchemaV1FailureResult = /*#__PURE__*/ Struct({ issues: /*#__PURE__*/ ArraySchema(/*#__PURE__*/ Struct({
	message: String,
	path: /*#__PURE__*/ optional(/*#__PURE__*/ ArraySchema(/*#__PURE__*/ Union([PropertyKey, /*#__PURE__*/ Struct({ key: PropertyKey })])))
})) });
/**
* Schema for a boolean parsed from 0 or 1.
*
* **When to use**
*
* Use when decoding data sources that represent booleans as `0 | 1` while
* keeping boolean values in the decoded model.
*
* **Details**
*
* Decoding accepts only `0 | 1`, maps `1` to `true`, and maps `0` to `false`.
* Encoding maps `true` to `1` and `false` to `0`.
*
* @see {@link Boolean} for validating values that are already booleans
* @see {@link Literals} for keeping bit literals instead of decoding them
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const BooleanFromBit = /*#__PURE__*/ Literals([0, 1]).pipe(/*#__PURE__*/ decodeTo(Boolean, /*#__PURE__*/ transform$1({
	decode: (bit) => bit === 1,
	encode: (bool) => bool ? 1 : 0
})));
const Base64String = /*#__PURE__*/ String.annotate({
	expected: "a base64 encoded string that will be decoded as Uint8Array",
	format: "byte",
	contentEncoding: "base64"
});
/**
* Schema for JavaScript `Uint8Array` objects.
*
* **Details**
*
* Default JSON serializer:
*
* The default JSON serializer encodes Uint8Array as a Base64 encoded string.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Uint8Array = /*#__PURE__*/ instanceOf(globalThis.Uint8Array, {
	representation: {
		id: "effect/schema/Uint8Array",
		payload: null
	},
	expected: "Uint8Array",
	toCodecJson: () => link()(Base64String, uint8ArrayFromBase64String)
});
/**
* Schema that decodes a base64 encoded string into a
* `Uint8Array`.
*
* **Details**
*
* Decoding:
* - A **valid** base64 encoded string is decoded as a `Uint8Array`.
*
* Encoding:
* - A `Uint8Array` is encoded as a base64-encoded string.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Uint8ArrayFromBase64 = /*#__PURE__*/ Base64String.pipe(/*#__PURE__*/ decodeTo(Uint8Array, uint8ArrayFromBase64String));
/**
* Schema that decodes a base64 (URL) encoded string into a
* `Uint8Array`.
*
* **Details**
*
* Decoding:
* - A **valid** base64 (URL) encoded string is decoded as a `Uint8Array`.
*
* Encoding:
* - A `Uint8Array` is encoded as a base64 (URL) encoded string.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Uint8ArrayFromBase64Url = /*#__PURE__*/ String.annotate({ expected: "a base64 (URL) encoded string that will be decoded as a Uint8Array" }).pipe(/*#__PURE__*/ decodeTo(Uint8Array, {
	decode: /*#__PURE__*/ decodeBase64Url(),
	encode: /*#__PURE__*/ encodeBase64Url()
}));
/**
* Schema that decodes a hex encoded string into a
* `Uint8Array`.
*
* **Details**
*
* Decoding:
* - A **valid** hex encoded string is decoded as a `Uint8Array`.
*
* Encoding:
* - A `Uint8Array` is encoded as a hex encoded string.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const Uint8ArrayFromHex = /*#__PURE__*/ String.annotate({ expected: "a hex encoded string that will be decoded as a Uint8Array" }).pipe(/*#__PURE__*/ decodeTo(Uint8Array, {
	decode: /*#__PURE__*/ decodeHex(),
	encode: /*#__PURE__*/ encodeHex()
}));
const bigDecimalFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => {
		const result = fromString(s);
		return isNone(result) ? fail(new InvalidValue({ expected: "a valid BigDecimal string" }, s, options)) : succeed(result.value);
	},
	encode: (bd) => succeed(format(bd))
});
/**
* Validates that a BigDecimal is greater than the specified value (exclusive).
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanBigDecimal = /*#__PURE__*/ makeIsGreaterThan({
	order: Order,
	formatter: (bd) => format(bd)
});
/**
* Validates that a BigDecimal is greater than or equal to the specified value
* (inclusive).
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isGreaterThanOrEqualToBigDecimal = /*#__PURE__*/ makeIsGreaterThanOrEqualTo({
	order: Order,
	formatter: (bd) => format(bd)
});
/**
* Validates that a BigDecimal is less than the specified value (exclusive).
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanBigDecimal = /*#__PURE__*/ makeIsLessThan({
	order: Order,
	formatter: (bd) => format(bd)
});
/**
* Validates that a BigDecimal is less than or equal to the specified value
* (inclusive).
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isLessThanOrEqualToBigDecimal = /*#__PURE__*/ makeIsLessThanOrEqualTo({
	order: Order,
	formatter: (bd) => format(bd)
});
/**
* Validates that a `BigDecimal` is within a specified range.
*
* **Details**
*
* The minimum and maximum boundaries are inclusive by default. Pass
* `exclusiveMinimum` or `exclusiveMaximum` to exclude either boundary.
*
* @stability stable
* @category validation
* @since 4.0.0
*/
const isBetweenBigDecimal = /*#__PURE__*/ makeIsBetween({
	order: Order,
	formatter: (bd) => format(bd)
});
const BigDecimalString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a BigDecimal" });
/**
* Schema for `BigDecimal` values.
*
* **When to use**
*
* Use when you already have Effect decimal instances and need schema
* validation, formatting, equivalence, and JSON string serialization.
*
* **Details**
*
* Default JSON serializer:
*
* - encodes `BigDecimal` as a `string`
*
* @see {@link BigDecimalFromString} for parsing string input into a BigDecimal
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const BigDecimal = /*#__PURE__*/ declare(isBigDecimal, {
	representation: {
		id: "effect/schema/BigDecimal",
		payload: null
	},
	expected: "BigDecimal",
	toCodecJson: () => link()(BigDecimalString, bigDecimalFromString),
	toFormatter: () => (bd) => format(bd)
});
/**
* Schema that parses a string into a `BigDecimal`.
*
* **When to use**
*
* Use to parse decimal or exponent-notation strings into arbitrary-precision
* BigDecimal values while encoding them back to strings.
*
* **Details**
*
* Decoding:
* - A `string` is decoded with `BigDecimal.fromString`.
*
* Encoding:
* - A `BigDecimal` is encoded with `BigDecimal.format`.
*
* **Gotchas**
*
* An empty string decodes as zero. Strings with a scale outside ±10,000, such
* as `"1e300000000"`, are rejected.
*
* @see {@link BigDecimal} for validating values that are already BigDecimal values
* @see {@link BigIntFromString} for parsing base-10 integer strings into bigint values
* @see {@link NumberFromString} for parsing JavaScript number strings
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const BigDecimalFromString = /*#__PURE__*/ BigDecimalString.pipe(/*#__PURE__*/ decodeTo(BigDecimal, bigDecimalFromString));
const rationalFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => {
		const result = fromString$3(s);
		return isNone(result) ? fail(new InvalidValue({ expected: "a valid Rational string" }, s, options)) : succeed(result.value);
	},
	encode: (rational) => succeed(format$4(rational))
});
const RationalString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a Rational" });
/**
* Schema for `Rational` values.
*
* **Details**
*
* The JSON codec encodes a rational as its canonical `numerator/denominator`
* string.
*
* @see {@link RationalFromString} for parsing fraction strings into a Rational
*
* @stability unstable
* @category schemas
* @since 4.1.3
*/
const Rational = /*#__PURE__*/ declare(isRational, {
	representation: {
		id: "effect/schema/Rational",
		payload: null
	},
	expected: "Rational",
	toCodecArbitrary: () => linkDecoding()(Struct({
		numerator: BigInt,
		denominator: BigInt.check(isGreaterThanOrEqualToBigInt(globalThis.BigInt(1)))
	}), transform(({ denominator, numerator }) => makeUnsafe$1(numerator, denominator))),
	toCodecJson: () => link()(RationalString, rationalFromString),
	toFormatter: () => format$4
});
/**
* Schema that parses a fraction string into a `Rational`.
*
* **Details**
*
* Decoding accepts `[+-]digits` or `[+-]digits/[+-]digits` via
* `Rational.fromString`; reducible fractions and negative denominators are
* normalized, and a zero denominator is rejected. Encoding uses
* `Rational.format`, so the output is always a reduced `numerator/denominator`
* string.
*
* @see {@link Rational} for validating values that are already Rational values
* @see {@link BigDecimalFromString} for parsing decimal strings
*
* @stability unstable
* @category schemas
* @since 4.1.3
*/
const RationalFromString = /*#__PURE__*/ RationalString.pipe(/*#__PURE__*/ decodeTo(Rational, rationalFromString));
/**
* Schema for exact, non-negative `ByteSize` values.
*
* **Details**
*
* The JSON codec encodes the byte count as a bigint string, preserving values
* beyond JavaScript's safe-integer range. The StringTree codec uses the
* human-readable byte-size syntax exposed by {@link ByteSizeFromString}.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const ByteSize = /*#__PURE__*/ declare(isByteSize, {
	representation: {
		id: "effect/schema/ByteSize",
		payload: null
	},
	expected: "ByteSize",
	toCodecJson: () => link()(BigInt.check(isGreaterThanOrEqualToBigInt(globalThis.BigInt(0))), transform$1({
		decode: bytes,
		encode: toBigInt
	})),
	toCodecStringTree: () => link()(ByteSizeString, byteSizeFromString)
});
const ByteSizeString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a ByteSize" });
/**
* Schema that decodes byte-size strings into exact, non-negative `ByteSize`
* values.
*
* **Details**
*
* Decoding accepts an unsigned base-10 integer or decimal followed by optional
* whitespace and one of these case-sensitive units:
*
* - bytes: `B`, `byte`, or `bytes`
* - decimal SI units (powers of 1,000): `kB`, `MB`, `GB`, `TB`, `PB`, `EB`,
*   `ZB`, `YB`, `RB`, or `QB`, plus their lowercase singular and plural names
* - binary IEC units (powers of 1,024): `KiB`, `MiB`, `GiB`, `TiB`, `PiB`,
*   `EiB`, `ZiB`, or `YiB`, plus their lowercase singular and plural names
*
* Leading and trailing whitespace is ignored. A decimal quantity must resolve
* to an integral number of bytes, so `1.5 kB` is accepted while `0.1 KiB` is
* rejected.
*
* Encoding returns the exact byte count as `<count> byte` or `<count> bytes`.
*
* **Gotchas**
*
* A unit is required. Signs, exponent notation, digit separators, and ambiguous
* unit spellings such as `KB`, `mb`, `Mb`, or `b` are rejected.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const ByteSizeFromString = /*#__PURE__*/ ByteSizeString.pipe(/*#__PURE__*/ decodeTo(ByteSize, byteSizeFromString));
/**
* Schema that decodes non-negative bigint byte counts.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const ByteSizeFromBigInt = /*#__PURE__*/ BigInt.pipe(/*#__PURE__*/ decodeTo(ByteSize, byteSizeFromBigInt));
/**
* Schema that decodes non-negative safe-integer byte counts.
*
* **Details**
*
* Encoding fails when the byte count exceeds `Number.MAX_SAFE_INTEGER`.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const ByteSizeFromNumber = /*#__PURE__*/ Number.pipe(/*#__PURE__*/ decodeTo(ByteSize, byteSizeFromNumber));
/**
* Creates a schema for `Cause.Reason` values using separate schemas for typed
* failures and unexpected defects.
*
* **When to use**
*
* Use when serializing or decoding individual cause reasons separately from a
* full failure cause, with distinct schemas for typed errors and defects.
*
* **Details**
*
* `Fail` reasons use the `error` schema, `Die` reasons use the `defect` schema,
* and `Interrupt` reasons carry only an optional fiber id.
*
* @see {@link Cause} for constructing schemas for full Cause values
* @see {@link CauseReasonIso} for the ISO shape of each cause reason
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function CauseReason(error, defect) {
	const schema = declareConstructor()([error, defect], ([error, defect]) => (input, ast, options) => {
		if (!isReason(input)) return fail(new InvalidType(ast, input, options));
		switch (input._tag) {
			case "Fail": return mapBothEager(decodeUnknownEffect$1(error)(input.error, options), {
				onSuccess: makeFailReason,
				onFailure: (issue) => makeCompositeAtKey(ast, "error", issue, input, options)
			});
			case "Die": return mapBothEager(decodeUnknownEffect$1(defect)(input.defect, options), {
				onSuccess: makeDieReason,
				onFailure: (issue) => makeCompositeAtKey(ast, "defect", issue, input, options)
			});
			case "Interrupt": return succeed(input);
		}
	}, {
		representation: {
			id: "effect/schema/CauseReason",
			payload: null
		},
		expected: "Cause.Failure",
		toCodec: ([error, defect]) => link()(Union([
			Struct({
				_tag: Literal("Fail"),
				error
			}),
			Struct({
				_tag: Literal("Die"),
				defect
			}),
			Struct({
				_tag: Literal("Interrupt"),
				fiberId: UndefinedOr(Finite)
			})
		]), transform$1({
			decode: (e) => {
				switch (e._tag) {
					case "Fail": return makeFailReason(e.error);
					case "Die": return makeDieReason(e.defect);
					case "Interrupt": return makeInterruptReason(e.fiberId);
				}
			},
			encode: (reason) => {
				switch (reason._tag) {
					case "Fail": return {
						_tag: "Fail",
						error: reason.error
					};
					case "Die": return {
						_tag: "Die",
						defect: reason.defect
					};
					case "Interrupt": return {
						_tag: "Interrupt",
						fiberId: reason.fiberId
					};
				}
			}
		}))
	});
	return make(schema.ast, {
		error,
		defect
	});
}
/**
* Creates a schema for `Cause` values using separate schemas for typed failures
* and unexpected defects.
*
* **When to use**
*
* Use to validate, transform, or serialize Effect failure causes when typed
* failures and unexpected defects need separate schemas.
*
* **Details**
*
* The `error` schema is applied to `Fail` reasons and the `defect` schema is
* applied to `Die` reasons. Interrupt reasons do not use either schema and
* carry only an optional fiber id.
*
* @see {@link CauseReason} for the schema used by each individual cause reason
* @see {@link CauseIso} for the ordered array representation used by the schema ISO
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function Cause(error, defect) {
	const schema = declareConstructor()([error, defect], ([error, defect]) => {
		const failures = ArraySchema(CauseReason(error, defect));
		return (input, ast, options) => {
			if (!isCause(input)) return fail(new InvalidType(ast, input, options));
			return mapBothEager(decodeUnknownEffect$1(failures)(input.reasons, options), {
				onSuccess: fromReasons,
				onFailure: (issue) => makeCompositeAtKey(ast, "reasons", issue, input, options)
			});
		};
	}, {
		representation: {
			id: "effect/schema/Cause",
			payload: null
		},
		expected: "Cause",
		toCodec: ([error, defect]) => link()(ArraySchema(CauseReason(error, defect)), transform$1({
			decode: fromReasons,
			encode: ({ reasons: failures }) => failures
		}))
	});
	return make(schema.ast, {
		error,
		defect
	});
}
function chunkLink(values) {
	return link()(values, transform$1({
		decode: fromArrayUnsafe,
		encode: fromIterable
	}));
}
/**
* Schema for chunks whose values conform to the provided element schema.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function Chunk(value) {
	const schema = declareConstructor()([value], ([value]) => {
		const values = ArraySchema(value);
		return (input, ast, options) => {
			if (isChunk(input)) return mapBothEager(decodeUnknownEffect$1(values)(fromIterable(input), options), {
				onSuccess: fromArrayUnsafe,
				onFailure: (issue) => makeCompositeAtKey(ast, "values", issue, input, options)
			});
			return fail(new InvalidType(ast, input, options));
		};
	}, {
		representation: {
			id: "effect/schema/Chunk",
			payload: null
		},
		expected: "Chunk",
		toCodec: ([value]) => chunkLink(ArraySchema(value)),
		toCodecArbitrary: ({ constraint, typeParameters: [value] }) => chunkLink(withArrayLengthConstraints(ArraySchema(value), constraint?.minLength, constraint?.maxLength)),
		toEquivalence: ([value]) => makeEquivalence(value)
	});
	return make(schema.ast, { value });
}
function dateTimeUtcFromInput() {
	return transformEffect((input, options) => {
		return match(make$1(input), {
			onNone: () => fail(new InvalidValue({ message: "Invalid DateTime input" }, input, options)),
			onSome: (dt) => succeed(toUtc(dt))
		});
	});
}
const timeZoneOffsetFromNumber = /*#__PURE__*/ transform$1({
	decode: (n) => zoneMakeOffset(n),
	encode: (tz) => tz.offset
});
const timeZoneNamedFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => {
		return match(zoneMakeNamed(s), {
			onNone: () => fail(new InvalidValue({ expected: "a valid IANA time zone" }, s, options)),
			onSome: succeed
		});
	},
	encode: (tz) => succeed(tz.id)
});
const timeZoneFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => {
		return match(zoneFromString(s), {
			onNone: () => fail(new InvalidValue({ expected: "a valid time zone" }, s, options)),
			onSome: succeed
		});
	},
	encode: (tz) => succeed(zoneToString(tz))
});
const dateTimeUtcFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => {
		return match(make$1(s), {
			onNone: () => fail(new InvalidValue({ expected: "a valid UTC DateTime string" }, s, options)),
			onSome: (result) => succeed(toUtc(result))
		});
	},
	encode: (utc) => succeed(formatIso(utc))
});
const dateTimeZonedFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => {
		return match(makeZonedFromString(s), {
			onNone: () => fail(new InvalidValue({ expected: "a valid Zoned DateTime string" }, s, options)),
			onSome: succeed
		});
	},
	encode: (zoned) => succeed(formatIsoZoned(zoned))
});
const arbitraryMinimumDateTimestamp = -864e13;
const arbitraryMaximumDateTimestamp = 864e13;
const arbitraryMinimumZonedDateTimeTimestamp = -86399999496e5;
const arbitraryMaximumZonedDateTimeTimestamp = 86399999496e5;
const arbitraryMinimumTimeZoneOffset = -432e5;
const arbitraryMaximumTimeZoneOffset = 504e5;
const arbitraryNamedTimeZones = [
	"UTC",
	"Europe/London",
	"America/New_York",
	"Asia/Tokyo",
	"Australia/Sydney"
];
function dateTimeArbitraryBounds(constraint, domainMinimum, domainMaximum) {
	const minimum = Math.max(domainMinimum, constraint?.minimum === void 0 ? domainMinimum : constraint.minimum.epochMilliseconds + (constraint.exclusiveMinimum === true ? 1 : 0));
	const maximum = Math.min(domainMaximum, constraint?.maximum === void 0 ? domainMaximum : constraint.maximum.epochMilliseconds - (constraint.exclusiveMaximum === true ? 1 : 0));
	return minimum <= maximum ? [minimum, maximum] : [domainMinimum, domainMaximum];
}
function dateTimeArbitraryInteger(minimum, maximum) {
	return Int.check(isBetween({
		minimum,
		maximum
	}));
}
function timeZoneArbitrarySchema() {
	return Union([dateTimeArbitraryInteger(arbitraryMinimumTimeZoneOffset, arbitraryMaximumTimeZoneOffset), Literals(arbitraryNamedTimeZones)]);
}
/**
* Schema for `DateTime.Utc` values.
*
* **When to use**
*
* Use to validate existing `DateTime.Utc` schema values and use the default JSON
* codec that represents them as UTC ISO strings.
*
* **Details**
*
* The default JSON codec decodes UTC ISO strings into `DateTime.Utc` values and
* encodes `DateTime.Utc` values as UTC ISO strings.
*
* @see {@link DateTimeUtcFromString} for decoding date-time strings into UTC values
* @see {@link DateTimeUtcFromDate} for decoding JavaScript Date values into UTC values
* @see {@link DateTimeUtcFromMillis} for decoding epoch milliseconds into UTC values
* @see {@link DateTimeZoned} for preserving zoned DateTime values
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const DateTimeUtc = /*#__PURE__*/ declare((u) => isDateTime(u) && isUtc(u), {
	representation: {
		id: "effect/schema/DateTimeUtc",
		payload: null
	},
	expected: "DateTime.Utc",
	toCodecArbitrary: ({ constraint }) => {
		const [minimum, maximum] = dateTimeArbitraryBounds(constraint, arbitraryMinimumDateTimestamp, arbitraryMaximumDateTimestamp);
		return linkDecoding()(dateTimeArbitraryInteger(minimum, maximum), transform(makeUnsafe));
	},
	toCodecJson: () => link()(String, dateTimeUtcFromString),
	toFormatter: () => (utc) => utc.toString()
});
/**
* Schema that decodes a `Date` into a `DateTime.Utc`.
*
* **When to use**
*
* Use when you need to decode valid JavaScript `Date` objects into
* `DateTime.Utc` values.
*
* **Details**
*
* Decoding:
* - A **valid** `Date` is decoded as a `DateTime.Utc`
*
* Encoding:
* - A `DateTime.Utc` is encoded as a `Date`
*
* @see {@link DateTimeUtc} for validating values that are already `DateTime.Utc`
* @see {@link DateTimeUtcFromString} for decoding date-time strings into UTC values
* @see {@link DateTimeUtcFromMillis} for decoding epoch milliseconds into UTC values
* @see {@link Date} for validating Date instances without converting them
*
* @stability stable
* @category schemas
* @since 3.12.0
*/
const DateTimeUtcFromDate = /*#__PURE__*/ Date.pipe(/*#__PURE__*/ decodeTo(DateTimeUtc, {
	decode: /*#__PURE__*/ dateTimeUtcFromInput(),
	encode: /*#__PURE__*/ transform(toDateUtc)
}));
/**
* Schema that decodes a date-time string into a `DateTime.Utc`.
*
* **Details**
*
* Decoding:
*
* - A string accepted by `DateTime.make` is parsed and normalized to UTC. Strings
*   without an explicit zone are interpreted as UTC.
*
* Encoding:
*
* - A `DateTime.Utc` is encoded as a UTC ISO 8601 string.
*
* @see {@link DateTimeUtcFromDate} for decoding JavaScript Date values into UTC values
* @see {@link DateTimeUtcFromMillis} for decoding epoch milliseconds into UTC values
* @see {@link DateFromString} for decoding strings into JavaScript Date instances
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const DateTimeUtcFromString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a DateTime.Utc" }).pipe(/*#__PURE__*/ decodeTo(DateTimeUtc, dateTimeUtcFromString));
const dateTimeUtcFromHttpDate = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => match$1(parseHttpDate(s), {
		onFailure: () => fail(new InvalidValue({ expected: "an HTTP date (RFC 9110 \u00A75.6.7)" }, s, options)),
		onSuccess: succeed
	}),
	encode: (utc) => succeed(formatHttpDate(utc))
});
/**
* Schema for HTTP date header values, such as `Date`, `Last-Modified` and
* `Expires`, decoded as `DateTime.Utc`.
*
* **When to use**
*
* Use with HTTP API header schemas that carry dates. Decoding accepts the
* three formats of RFC 9110 §5.6.7 and reads them as UTC; encoding emits the
* preferred IMF-fixdate form (`Sun, 06 Nov 1994 08:49:37 GMT`).
*
* **Example** (Decoding an HTTP date)
*
* ```ts
* import { DateTime, Schema } from "effect"
*
* const date = Schema.decodeSync(Schema.DateTimeUtcFromHttpDate)("Sun, 06 Nov 1994 08:49:37 GMT")
* const millis = DateTime.toEpochMillis(date) // => 784111777000
* ```
*
* @see {@link DateTimeUtcFromString} for ISO 8601 strings
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const DateTimeUtcFromHttpDate = /*#__PURE__*/ String.annotate({ expected: "an HTTP date string" }).pipe(/*#__PURE__*/ decodeTo(DateTimeUtc, dateTimeUtcFromHttpDate));
/**
* Schema that decodes a number into a `DateTime.Utc`.
*
* **Details**
*
* Decoding:
* - A number of milliseconds since the Unix epoch is decoded as a `DateTime.Utc`
*
* Encoding:
* - A `DateTime.Utc` is encoded as a number of milliseconds since the Unix epoch.
*
* @see {@link DateTimeUtcFromDate} for decoding JavaScript Date values into UTC values
* @see {@link DateTimeUtcFromString} for decoding date-time strings into UTC values
* @see {@link DateFromMillis} for decoding epoch milliseconds into JavaScript Date instances
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const DateTimeUtcFromMillis = /*#__PURE__*/ Int.pipe(/*#__PURE__*/ decodeTo(DateTimeUtc, {
	decode: /*#__PURE__*/ dateTimeUtcFromInput(),
	encode: /*#__PURE__*/ transform(toEpochMillis)
}));
/**
* Schema for `DateTime.TimeZone.Offset` values.
*
* **Details**
*
* Default JSON serializer:
*
* - encodes `DateTime.TimeZone.Offset` as a number (offset in milliseconds)
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const TimeZoneOffset = /*#__PURE__*/ declare(isTimeZoneOffset, {
	representation: {
		id: "effect/schema/TimeZoneOffset",
		payload: null
	},
	expected: "DateTime.TimeZone.Offset",
	toCodecJson: () => link()(Int, timeZoneOffsetFromNumber),
	toFormatter: () => (tz) => zoneToString(tz)
});
const TimeZoneNamedString = /*#__PURE__*/ String.annotate({ expected: "an IANA time zone identifier" });
/**
* Schema for `DateTime.TimeZone.Named` values.
*
* **Details**
*
* Default JSON serializer:
*
* - encodes `DateTime.TimeZone.Named` as a string (IANA time zone identifier)
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const TimeZoneNamed = /*#__PURE__*/ declare(isTimeZoneNamed, {
	representation: {
		id: "effect/schema/TimeZoneNamed",
		payload: null
	},
	expected: "DateTime.TimeZone.Named",
	toCodecArbitrary: () => linkDecoding()(Literals(arbitraryNamedTimeZones), transform(zoneMakeNamedUnsafe)),
	toCodecJson: () => link()(TimeZoneNamedString, timeZoneNamedFromString),
	toFormatter: () => (tz) => zoneToString(tz)
});
/**
* Schema that parses an IANA time zone identifier string into a `DateTime.TimeZone.Named`.
*
* **Details**
*
* Decoding:
* - A `string` is decoded as a `DateTime.TimeZone.Named`.
*
* Encoding:
* - A `DateTime.TimeZone.Named` is encoded as a `string`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const TimeZoneNamedFromString = /*#__PURE__*/ TimeZoneNamedString.pipe(/*#__PURE__*/ decodeTo(TimeZoneNamed, timeZoneNamedFromString));
const TimeZoneString = /*#__PURE__*/ String.annotate({ expected: "a time zone string (IANA identifier or offset like +03:00)" });
/**
* Schema for `DateTime.TimeZone` values.
*
* **Details**
*
* Default JSON serializer:
*
* - encodes `DateTime.TimeZone` as a string (IANA identifier or offset like
*   `+03:00`)
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const TimeZone = /*#__PURE__*/ declare(isTimeZone, {
	representation: {
		id: "effect/schema/TimeZone",
		payload: null
	},
	expected: "DateTime.TimeZone",
	toCodecArbitrary: () => linkDecoding()(timeZoneArbitrarySchema(), transform((value) => typeof value === "number" ? zoneMakeOffset(value) : zoneMakeNamedUnsafe(value))),
	toCodecJson: () => link()(TimeZoneString, timeZoneFromString),
	toFormatter: () => (tz) => zoneToString(tz)
});
/**
* Schema that parses a time zone string into a `DateTime.TimeZone`.
*
* **Details**
*
* Decoding:
* - A `string` (IANA identifier or offset like `+03:00`) is decoded as a `DateTime.TimeZone`.
*
* Encoding:
* - A `DateTime.TimeZone` is encoded as a `string`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const TimeZoneFromString = /*#__PURE__*/ TimeZoneString.pipe(/*#__PURE__*/ decodeTo(TimeZone, timeZoneFromString));
const DateTimeZonedString = /*#__PURE__*/ String.annotate({ expected: "a zoned DateTime string (e.g. 2024-01-01T00:00:00.000+00:00[Europe/London])" });
/**
* Schema for `DateTime.Zoned` values.
*
* **Details**
*
* Default JSON serializer:
*
* - encodes offset zones as an ISO date-time with a numeric offset, such as
*   `YYYY-MM-DDTHH:mm:ss.sss+HH:MM`
* - encodes named zones by appending the IANA identifier in brackets, such as
*   `YYYY-MM-DDTHH:mm:ss.sss+HH:MM[Time/Zone]`
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const DateTimeZoned = /*#__PURE__*/ declare((u) => isDateTime(u) && isZoned(u), {
	representation: {
		id: "effect/schema/DateTimeZoned",
		payload: null
	},
	expected: "DateTime.Zoned",
	toCodecArbitrary: ({ constraint }) => {
		const [minimum, maximum] = dateTimeArbitraryBounds(constraint, arbitraryMinimumZonedDateTimeTimestamp, arbitraryMaximumZonedDateTimeTimestamp);
		return linkDecoding()(Struct({
			epochMilliseconds: dateTimeArbitraryInteger(minimum, maximum),
			timeZone: timeZoneArbitrarySchema()
		}), transform(({ epochMilliseconds, timeZone }) => makeZonedUnsafe(epochMilliseconds, { timeZone })));
	},
	toCodecJson: () => link()(DateTimeZonedString, dateTimeZonedFromString),
	toFormatter: () => (zoned) => formatIsoZoned(zoned),
	toEquivalence: () => Equivalence
});
/**
* Schema that parses a zoned DateTime string into a `DateTime.Zoned`.
*
* **Details**
*
* Decoding:
* - A `string` (e.g. `2024-01-01T00:00:00.000+00:00[Europe/London]`) is decoded as a `DateTime.Zoned`.
*
* Encoding:
* - A `DateTime.Zoned` is encoded as a `string`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const DateTimeZonedFromString = /*#__PURE__*/ DateTimeZonedString.pipe(/*#__PURE__*/ decodeTo(DateTimeZoned, dateTimeZonedFromString));
const netAddressFromString = (declaration, parse, encode, identifier) => String.pipe(decodeTo(declaration, transformEffect$1({
	decode: (input, options) => {
		const result = parse(input);
		return isSuccess$1(result) ? succeed(result.success) : fail(new InvalidValue({ message: result.failure.message }, input, options));
	},
	encode: (value) => succeed(encode(value))
}))).annotate({ identifier });
/**
* Schema for already-constructed MAC address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacAddress = /*#__PURE__*/ declare(isMacAddress, { identifier: "MacAddress" });
/**
* Schema for MAC addresses encoded as canonical colon-separated hexadecimal strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacAddressFromString = /*#__PURE__*/ netAddressFromString(MacAddress, macAddressFromString, formatMacAddress, "MacAddressFromString");
/**
* Schema for already-constructed IPv4 address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4Address = /*#__PURE__*/ declare(isIpv4Address, { identifier: "Ipv4Address" });
/**
* Schema for IPv4 addresses encoded as canonical dotted-decimal strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4AddressFromString = /*#__PURE__*/ netAddressFromString(Ipv4Address, ipv4FromString$2, formatIp, "Ipv4AddressFromString");
/**
* Schema for already-constructed IPv6 address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6Address = /*#__PURE__*/ declare(isIpv6Address, { identifier: "Ipv6Address" });
/**
* Schema for IPv6 addresses encoded as canonical strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6AddressFromString = /*#__PURE__*/ netAddressFromString(Ipv6Address, ipv6FromString$2, formatIp, "Ipv6AddressFromString");
/**
* Schema for already-constructed IPv4 or IPv6 address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpAddress = /*#__PURE__*/ declare(isIpAddress, { identifier: "IpAddress" });
/**
* Schema for IP addresses encoded as canonical numeric strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpAddressFromString = /*#__PURE__*/ netAddressFromString(IpAddress, ipFromString, formatIp, "IpAddressFromString");
const netAddressRefinement = (schema, guard, expected, identifier) => refine(guard, { expected })(schema).annotate({ identifier });
/**
* Schema for already-constructed multicast IP addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpMulticastAddress = /*#__PURE__*/ netAddressRefinement(IpAddress, isMulticast, "a multicast address", "IpMulticastAddress");
/**
* Schema for multicast IP addresses encoded as numeric strings.
*
* **Example** (Decoding a validated multicast address)
*
* ```ts import.meta.vitest
* import { assert } from "@effect/vitest"
* import { Schema } from "effect"
* import { NetAddress } from "effect/net"
*
* const address = Schema.decodeUnknownSync(Schema.IpMulticastAddressFromString)("239.255.0.1")
* assert.isTrue(NetAddress.isMulticast(address))
* ```
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpMulticastAddressFromString = /*#__PURE__*/ netAddressRefinement(IpAddressFromString, isMulticast, "a multicast address", "IpMulticastAddressFromString");
/**
* Schema for already-constructed multicast MAC addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacMulticastAddress = /*#__PURE__*/ netAddressRefinement(MacAddress, isMulticast, "a multicast address", "MacMulticastAddress");
/**
* Schema for multicast MAC addresses encoded as canonical strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacMulticastAddressFromString = /*#__PURE__*/ netAddressRefinement(MacAddressFromString, isMulticast, "a multicast address", "MacMulticastAddressFromString");
/**
* Schema for already-constructed syntactic unicast IP addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpUnicastAddress = /*#__PURE__*/ netAddressRefinement(IpAddress, isUnicast, "a unicast address", "IpUnicastAddress");
/**
* Schema for syntactic unicast IP addresses encoded as numeric strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpUnicastAddressFromString = /*#__PURE__*/ netAddressRefinement(IpAddressFromString, isUnicast, "a unicast address", "IpUnicastAddressFromString");
/**
* Schema for already-constructed unicast MAC addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacUnicastAddress = /*#__PURE__*/ netAddressRefinement(MacAddress, isMacUnicast, "a unicast address", "MacUnicastAddress");
/**
* Schema for unicast MAC addresses encoded as canonical strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacUnicastAddressFromString = /*#__PURE__*/ netAddressRefinement(MacAddressFromString, isMacUnicast, "a unicast address", "MacUnicastAddressFromString");
/**
* Schema for the already-constructed IPv4 limited broadcast address.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4BroadcastAddress = /*#__PURE__*/ netAddressRefinement(Ipv4Address, isBroadcast, "a broadcast address", "Ipv4BroadcastAddress");
/**
* Schema for the IPv4 limited broadcast address encoded as a string.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4BroadcastAddressFromString = /*#__PURE__*/ netAddressRefinement(Ipv4AddressFromString, isBroadcast, "a broadcast address", "Ipv4BroadcastAddressFromString");
/**
* Schema for the already-constructed MAC all-ones broadcast address.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacBroadcastAddress = /*#__PURE__*/ netAddressRefinement(MacAddress, isMacBroadcast, "a broadcast address", "MacBroadcastAddress");
/**
* Schema for the MAC all-ones broadcast address encoded as a string.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacBroadcastAddressFromString = /*#__PURE__*/ netAddressRefinement(MacAddressFromString, isMacBroadcast, "a broadcast address", "MacBroadcastAddressFromString");
/**
* Schema for already-constructed loopback IP addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpLoopbackAddress = /*#__PURE__*/ netAddressRefinement(IpAddress, isLoopback, "a loopback address", "IpLoopbackAddress");
/**
* Schema for loopback IP addresses encoded as numeric strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpLoopbackAddressFromString = /*#__PURE__*/ netAddressRefinement(IpAddressFromString, isLoopback, "a loopback address", "IpLoopbackAddressFromString");
/**
* Schema for already-constructed link-local IP addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpLinkLocalAddress = /*#__PURE__*/ netAddressRefinement(IpAddress, isLinkLocal, "a link-local address", "IpLinkLocalAddress");
/**
* Schema for link-local IP addresses encoded as numeric strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpLinkLocalAddressFromString = /*#__PURE__*/ netAddressRefinement(IpAddressFromString, isLinkLocal, "a link-local address", "IpLinkLocalAddressFromString");
/**
* Schema for already-constructed unspecified IP addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpUnspecifiedAddress = /*#__PURE__*/ netAddressRefinement(IpAddress, isUnspecified, "an unspecified address", "IpUnspecifiedAddress");
/**
* Schema for unspecified IP addresses encoded as numeric strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpUnspecifiedAddressFromString = /*#__PURE__*/ netAddressRefinement(IpAddressFromString, isUnspecified, "an unspecified address", "IpUnspecifiedAddressFromString");
/**
* Schema for already-constructed RFC 1918 private-use addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4PrivateAddress = /*#__PURE__*/ netAddressRefinement(Ipv4Address, isPrivate, "a private address", "Ipv4PrivateAddress");
/**
* Schema for RFC 1918 private-use addresses encoded as strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4PrivateAddressFromString = /*#__PURE__*/ netAddressRefinement(Ipv4AddressFromString, isPrivate, "a private address", "Ipv4PrivateAddressFromString");
/**
* Schema for already-constructed IPv6 unique-local addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6UniqueLocalAddress = /*#__PURE__*/ netAddressRefinement(Ipv6Address, isUniqueLocal, "a unique-local address", "Ipv6UniqueLocalAddress");
/**
* Schema for IPv6 unique-local addresses encoded as strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6UniqueLocalAddressFromString = /*#__PURE__*/ netAddressRefinement(Ipv6AddressFromString, isUniqueLocal, "a unique-local address", "Ipv6UniqueLocalAddressFromString");
/**
* Schema for already-constructed locally administered MAC addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacLocallyAdministeredAddress = /*#__PURE__*/ netAddressRefinement(MacAddress, isMacLocallyAdministered, "a locally administered address", "MacLocallyAdministeredAddress");
/**
* Schema for locally administered MAC addresses encoded as strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacLocallyAdministeredAddressFromString = /*#__PURE__*/ netAddressRefinement(MacAddressFromString, isMacLocallyAdministered, "a locally administered address", "MacLocallyAdministeredAddressFromString");
/**
* Schema for already-constructed universally administered MAC addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacUniversallyAdministeredAddress = /*#__PURE__*/ netAddressRefinement(MacAddress, isMacUniversallyAdministered, "a universally administered address", "MacUniversallyAdministeredAddress");
/**
* Schema for universally administered MAC addresses encoded as strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const MacUniversallyAdministeredAddressFromString = /*#__PURE__*/ netAddressRefinement(MacAddressFromString, isMacUniversallyAdministered, "a universally administered address", "MacUniversallyAdministeredAddressFromString");
/**
* Schema for already-constructed IPv4 interface address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4Interface = /*#__PURE__*/ declare(isIpv4Interface, { identifier: "Ipv4Interface" });
/**
* Schema for IPv4 interface addresses encoded as an address and prefix length.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4InterfaceFromString = /*#__PURE__*/ netAddressFromString(Ipv4Interface, ipv4FromString, format$2, "Ipv4InterfaceFromString");
/**
* Schema for already-constructed IPv6 interface address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6Interface = /*#__PURE__*/ declare(isIpv6Interface, { identifier: "Ipv6Interface" });
/**
* Schema for IPv6 interface addresses encoded as an address and prefix length.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6InterfaceFromString = /*#__PURE__*/ netAddressFromString(Ipv6Interface, ipv6FromString, format$2, "Ipv6InterfaceFromString");
/**
* Schema for already-constructed IPv4 or IPv6 interface address values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpInterface = /*#__PURE__*/ declare(isIpInterface, { identifier: "IpInterface" });
/**
* Schema for IPv4 or IPv6 interface addresses encoded as an address and prefix length.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpInterfaceFromString = /*#__PURE__*/ netAddressFromString(IpInterface, fromString$1, format$2, "IpInterfaceFromString");
/**
* Schema for already-constructed canonical IPv4 network prefixes.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4Network = /*#__PURE__*/ declare(isIpv4Network, { identifier: "Ipv4Network" });
/**
* Schema for canonical IPv4 network prefixes encoded in CIDR notation.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv4NetworkFromString = /*#__PURE__*/ netAddressFromString(Ipv4Network, ipv4FromString$1, format$3, "Ipv4NetworkFromString");
/**
* Schema for already-constructed canonical IPv6 network prefixes.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6Network = /*#__PURE__*/ declare(isIpv6Network, { identifier: "Ipv6Network" });
/**
* Schema for canonical IPv6 network prefixes encoded in CIDR notation.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Ipv6NetworkFromString = /*#__PURE__*/ netAddressFromString(Ipv6Network, ipv6FromString$1, format$3, "Ipv6NetworkFromString");
/**
* Schema for already-constructed canonical IPv4 or IPv6 network prefixes.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpNetwork = /*#__PURE__*/ declare(isIpNetwork, { identifier: "IpNetwork" });
/**
* Schema for canonical IPv4 or IPv6 network prefixes encoded in CIDR notation.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const IpNetworkFromString = /*#__PURE__*/ netAddressFromString(IpNetwork, fromString$2, format$3, "IpNetworkFromString");
/**
* Schema for already-constructed resolved IPv4 internet addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const InetAddressV4 = /*#__PURE__*/ declare(isInetAddressV4, { identifier: "InetAddressV4" });
/**
* Schema for already-constructed resolved IPv6 internet addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const InetAddressV6 = /*#__PURE__*/ declare(isInetAddressV6, { identifier: "InetAddressV6" });
/**
* Schema for already-constructed resolved internet addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const InetAddress = /*#__PURE__*/ declare(isInetAddress, { identifier: "InetAddress" });
/**
* Schema for resolved internet addresses encoded as numeric socket strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const InetAddressFromString = /*#__PURE__*/ netAddressFromString(InetAddress, inetAddressFromString, formatInet, "InetAddressFromString");
/**
* Schema for already-constructed Unix-domain filesystem addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const UnixPathAddress = /*#__PURE__*/ declare(isUnixPathAddress, { identifier: "UnixPathAddress" });
/**
* Schema for Unix-domain filesystem addresses encoded as opaque path strings.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const UnixPathAddressFromString = /*#__PURE__*/ String.pipe(decodeTo(UnixPathAddress, transform$1({
	decode: unixPathAddress,
	encode: (address) => address.path
}))).annotate({ identifier: "UnixPathAddressFromString" });
/**
* Schema for already-constructed portable concrete socket addresses.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const SocketAddress = /*#__PURE__*/ declare(isSocketAddress, { identifier: "SocketAddress" });
/**
* Schema for normalized DNS domain names.
*
* **Details**
*
* Only names already in normalized form (lowercase ASCII, with
* internationalized labels in `xn--` form) are accepted. Use
* {@link DomainNameFromString} to normalize arbitrary input.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DomainName = /*#__PURE__*/ String.check(makeFilter(isDomainName, { expected: "a normalized domain name" })).pipe(brand("~effect/net/Host/DomainName")).annotate({ identifier: "DomainName" });
/**
* Schema for DNS domain names decoded from strings, normalizing case and
* converting internationalized names to their ASCII form.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DomainNameFromString = /*#__PURE__*/ netAddressFromString(DomainName, domainNameFromString, (name) => name, "DomainNameFromString");
/**
* Schema for canonical scoped IPv6 literals such as `fe80::1%eth0`.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const ScopedIpv6Literal = /*#__PURE__*/ String.check(makeFilter(isScopedIpv6Literal, { expected: "a canonical scoped IPv6 literal" })).pipe(brand("~effect/net/NetAddress/ScopedIpv6Literal")).annotate({ identifier: "ScopedIpv6Literal" });
/**
* Schema for scoped IPv6 literals decoded from strings, normalizing the address
* and numeric zones.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const ScopedIpv6LiteralFromString = /*#__PURE__*/ netAddressFromString(ScopedIpv6Literal, scopedIpv6LiteralFromString, (literal) => literal, "ScopedIpv6LiteralFromString");
/**
* Schema for hosts: numeric IP addresses, scoped IPv6 literals, or domain names.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const Host = /*#__PURE__*/ Union([
	IpAddress,
	ScopedIpv6Literal,
	DomainName
]).annotate({ identifier: "Host" });
/**
* Schema for hosts decoded from strings. Numeric IP strings decode to IP
* addresses; other strings decode to scoped IPv6 literals or domain names.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const HostFromString = /*#__PURE__*/ Union([
	IpAddressFromString,
	ScopedIpv6LiteralFromString,
	DomainNameFromString
]).annotate({ identifier: "HostFromString" });
/**
* Schema for already-constructed unresolved host and port values.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const HostPort = /*#__PURE__*/ declare(isHostPort, { identifier: "HostPort" });
/**
* Schema for unresolved endpoints encoded as `host:port` or `[IPv6]:port`
* strings.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const HostPortFromString = /*#__PURE__*/ netAddressFromString(HostPort, hostPortFromString, formatHostPort, "HostPortFromString");
/**
* Schema for TCP and UDP port numbers from 0 through 65535.
*
* **Details**
*
* Port 0 is accepted because it asks the operating system to choose a port
* when binding, and it matches the port range of `InetAddress` and `HostPort`.
* `Config.Port` accepts only 1 through 65535.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const Port = /*#__PURE__*/ Int.check(/*#__PURE__*/ isBetween({
	minimum: 0,
	maximum: 65535
}, { expected: "a port number" }));
const durationFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => match(fromInput(s), {
		onNone: () => fail(new InvalidValue({ expected: "a valid Duration string" }, s, options)),
		onSome: succeed
	}),
	encode: (duration) => succeed(globalThis.String(duration))
});
const durationFromNanos = /*#__PURE__*/ transformEffect$1({
	decode: (i) => succeed(nanos(i)),
	encode: (a, options) => match(toNanos(a), {
		onNone: () => fail(new InvalidValue({ expected: "a Duration representable as a bigint" }, a, options)),
		onSome: (nanos) => succeed(nanos)
	})
});
const durationFromMillis = /*#__PURE__*/ transform$1({
	decode: (i) => millis(i),
	encode: (a) => toMillis(a)
});
const durationFromIsoString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => match(fromIso(s), {
		onNone: () => fail(new InvalidValue({ expected: "an ISO 8601 duration without years or months" }, s, options)),
		onSome: succeed
	}),
	encode: (a, options) => match(formatIso$1(a), {
		onNone: () => fail(new InvalidValue({ expected: "a finite Duration" }, a, options)),
		onSome: succeed
	})
});
/**
* Schema for `Duration` values.
*
* **Details**
*
* The default JSON serializer encodes `Duration` as a tagged object with the
* duration type and value.
*
* **Example** (Defining a Duration schema)
*
* ```ts import.meta.vitest
* import { Duration, Schema } from "effect"
*
* Schema.decodeUnknownSync(Schema.Duration)(Duration.seconds(5)) // => Duration.seconds(5)
* ```
*
* @stability stable
* @category schemas
*
* @since 3.10.0
*/
const Duration = /*#__PURE__*/ declare(isDuration, {
	representation: {
		id: "effect/schema/Duration",
		payload: null
	},
	expected: "Duration",
	toCodecJson: () => link()(Union([
		Struct({ _tag: Literal("Infinity") }),
		Struct({ _tag: Literal("NegativeInfinity") }),
		Struct({
			_tag: Literal("Nanos"),
			value: BigInt
		}),
		Struct({
			_tag: Literal("Millis"),
			value: Int
		})
	]), transform$1({
		decode: (e) => {
			switch (e._tag) {
				case "Infinity": return infinity;
				case "NegativeInfinity": return negativeInfinity;
				case "Nanos": return nanos(e.value);
				case "Millis": return millis(e.value);
			}
		},
		encode: (duration) => {
			switch (duration.value._tag) {
				case "Infinity": return { _tag: "Infinity" };
				case "NegativeInfinity": return { _tag: "NegativeInfinity" };
				case "Nanos": return {
					_tag: "Nanos",
					value: duration.value.nanos
				};
				case "Millis": return {
					_tag: "Millis",
					value: duration.value.millis
				};
			}
		}
	}))
});
/**
* Schema that parses a string into a `Duration`.
*
* **Details**
*
* Decoding:
* - A `string` is decoded as a `Duration`, accepting any format that
*   `Duration.fromInput` can parse.
*
* Encoding:
* - A `Duration` is encoded as a parseable `string`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const DurationFromString = /*#__PURE__*/ (/* @__PURE__ */ String.annotate({ expected: "a string that will be decoded as a Duration" })).pipe(/*#__PURE__*/ decodeTo(Duration, durationFromString));
/**
* Schema that decodes a `bigint` into a `Duration`, treating the bigint as
* nanoseconds.
*
* **Details**
*
* Decoding:
* A `bigint` representing nanoseconds is decoded as a `Duration`.
*
* Encoding:
* Finite durations are encoded as a `bigint` number of nanoseconds. Encoding
* fails when the duration cannot be represented as nanoseconds, such as
* `Duration.infinity` or `Duration.negativeInfinity`.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const DurationFromNanos = /*#__PURE__*/ BigInt.pipe(/*#__PURE__*/ decodeTo(Duration, durationFromNanos));
/**
* Schema that decodes a number into a `Duration`, treating the number as
* milliseconds.
*
* **Details**
*
* Decoding:
* - A finite or infinite number is decoded as a `Duration`
*
* Encoding:
* - A `Duration` is encoded to a finite or infinite number of milliseconds
*
* **Gotchas**
*
* `NaN` is decoded as `Duration.zero`, matching `Duration.millis`.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
const DurationFromMillis = /*#__PURE__*/ Number.pipe(/*#__PURE__*/ decodeTo(Duration, durationFromMillis));
/**
* Schema that decodes an ISO 8601 duration string into a `Duration`.
*
* **Details**
*
* Decoding:
* - A string accepted by `Duration.fromIso` is decoded as a `Duration`, such
*   as `"PT1H30M"`, `"P1W2D"`, or `"-PT0.5S"`. Years and months are rejected
*   because they have no fixed length.
*
* Encoding:
* - A finite `Duration` is encoded with `Duration.formatIso`, using days,
*   hours, minutes, and seconds. Encoding fails for `Duration.infinity` and
*   `Duration.negativeInfinity`.
*
* @see {@link DurationFromString} for the `"5 seconds"` string format
*
* @stability stable
* @category schemas
* @since 4.1.0
*/
const DurationFromIsoString = /*#__PURE__*/ String.annotate({ expected: "an ISO 8601 duration string that will be decoded as a Duration" }).pipe(/*#__PURE__*/ decodeTo(Duration, durationFromIsoString));
/**
* Schema for supported DNS record types such as `"A"` or `"SRV"`.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsRecordType = /*#__PURE__*/ Literals(recordTypes);
const dnsCanonicalAddress = (schema, parse) => String.pipe(decodeTo(schema, transformEffect$1({
	decode: (input, options) => {
		const result = parse(input);
		if (isFailure(result)) return fail(new InvalidValue({ message: result.failure.message }, input, options));
		return formatIp(result.success) === input ? succeed(result.success) : fail(new InvalidValue({ message: "expected a canonical address" }, input, options));
	},
	encode: (address) => succeed(formatIp(address))
})));
const dnsUint8 = /*#__PURE__*/ Int.check(/*#__PURE__*/ isBetween({
	minimum: 0,
	maximum: 255
}));
const dnsUint16 = /*#__PURE__*/ Int.check(/*#__PURE__*/ isBetween({
	minimum: 0,
	maximum: 65535
}));
const dnsUint32 = /*#__PURE__*/ Int.check(/*#__PURE__*/ isBetween({
	minimum: 0,
	maximum: 0xffffffff
}));
const dnsSeconds = /*#__PURE__*/ dnsUint32.pipe(/*#__PURE__*/ decodeTo(Duration, /*#__PURE__*/ transform$1({
	decode: seconds,
	encode: toSeconds
})));
const dnsRecordOfType = (type, fields) => declare((u) => isDnsRecord(u) && u._tag === type, {
	identifier: `Dns${type.charAt(0)}${type.slice(1).toLowerCase()}Record`,
	toCodecJson: () => {
		const json = TaggedStruct(type, fields);
		return link()(json, transformEffect$1({
			decode: (input, options) => {
				const { _tag, ...rest } = input;
				const result = makeRecord(type, rest);
				return isSuccess$1(result) ? succeed(result.success) : fail(new InvalidValue({ message: result.failure.message }, input, options));
			},
			encode: (record) => succeed({ ...record })
		}));
	}
});
/**
* Schema for already-constructed IPv4 address (`A`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsARecord = /*#__PURE__*/ dnsRecordOfType("A", { address: /*#__PURE__*/ dnsCanonicalAddress(Ipv4Address, ipv4FromString$2) });
/**
* Schema for already-constructed IPv6 address (`AAAA`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsAaaaRecord = /*#__PURE__*/ dnsRecordOfType("AAAA", { address: /*#__PURE__*/ dnsCanonicalAddress(Ipv6Address, ipv6FromString$2) });
/**
* Schema for already-constructed certification authority authorization (`CAA`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsCaaRecord = /*#__PURE__*/ dnsRecordOfType("CAA", {
	critical: Boolean,
	tag: /*#__PURE__*/ String.check(/*#__PURE__*/ isPattern(/^[a-z0-9]+$/i)),
	value: String
});
/**
* Schema for already-constructed canonical name (`CNAME`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsCnameRecord = /*#__PURE__*/ dnsRecordOfType("CNAME", { target: DomainName });
/**
* Schema for already-constructed mail exchange (`MX`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsMxRecord = /*#__PURE__*/ dnsRecordOfType("MX", {
	exchange: DomainName,
	priority: dnsUint16
});
/**
* Schema for already-constructed naming authority pointer (`NAPTR`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsNaptrRecord = /*#__PURE__*/ dnsRecordOfType("NAPTR", {
	order: dnsUint16,
	preference: dnsUint16,
	flags: String,
	service: String,
	regexp: String,
	replacement: DomainName
});
/**
* Schema for already-constructed name server (`NS`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsNsRecord = /*#__PURE__*/ dnsRecordOfType("NS", { host: DomainName });
/**
* Schema for already-constructed pointer (`PTR`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsPtrRecord = /*#__PURE__*/ dnsRecordOfType("PTR", { host: NonEmptyString });
/**
* Schema for already-constructed start of authority (`SOA`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsSoaRecord = /*#__PURE__*/ dnsRecordOfType("SOA", {
	primary: DomainName,
	admin: NonEmptyString,
	serial: dnsUint32,
	refresh: dnsSeconds,
	retry: dnsSeconds,
	expire: dnsSeconds,
	minimum: dnsSeconds
});
/**
* Schema for already-constructed service locator (`SRV`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsSrvRecord = /*#__PURE__*/ dnsRecordOfType("SRV", {
	target: DomainName,
	port: dnsUint16,
	priority: dnsUint16,
	weight: dnsUint16
});
/**
* Schema for already-constructed TLS authentication (`TLSA`) DNS records.
*
* **Details**
*
* The default JSON serializer encodes the certificate association `data` as a
* hex string.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsTlsaRecord = /*#__PURE__*/ dnsRecordOfType("TLSA", {
	certUsage: dnsUint8,
	selector: dnsUint8,
	matchingType: dnsUint8,
	data: Uint8ArrayFromHex
});
/**
* Schema for already-constructed text (`TXT`) DNS records.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsTxtRecord = /*#__PURE__*/ dnsRecordOfType("TXT", { chunks: /*#__PURE__*/ NonEmptyArray(String) });
/**
* Schema for already-constructed DNS records of any supported record type.
*
* **Details**
*
* The default JSON serializer encodes records as objects tagged by record type,
* with addresses and names as canonical strings, SOA timers as whole seconds,
* and TLSA data as hex, such as
* `{ "_tag": "SRV", "target": "db.internal", "port": 5432, "priority": 10, "weight": 5 }`.
* Decoding accepts only canonical addresses and normalized domain names, and
* reports invalid fields with their path.
*
* @stability experimental
* @category schemas
* @since 4.0.0
*/
const DnsRecord = /*#__PURE__*/ Union([
	DnsARecord,
	DnsAaaaRecord,
	DnsCaaRecord,
	DnsCnameRecord,
	DnsMxRecord,
	DnsNaptrRecord,
	DnsNsRecord,
	DnsPtrRecord,
	DnsSoaRecord,
	DnsSrvRecord,
	DnsTlsaRecord,
	DnsTxtRecord
]).annotate({ identifier: "DnsRecord" });
const cryptoAlgorithmEquals = (self, that) => self === that || self.name === that.name && self.hash?.name === that.hash?.name && self.saltLength === that.saltLength;
const cryptoAlgorithmPayload = (algorithm) => {
	const payload = { name: algorithm.name };
	if (algorithm.hash !== void 0) payload.hash = algorithm.hash.name;
	if (algorithm.modulusLength !== void 0) payload.modulusLength = algorithm.modulusLength;
	if (algorithm.saltLength !== void 0) payload.saltLength = algorithm.saltLength;
	return payload;
};
const declareCryptoKey = (name, family, type, is, algorithm) => {
	const forbidden$1 = forbidden(() => `Cannot serialize ${family}.${type} values as JSON, use Schema.${name}FromFormat to read and write keys`);
	return declare((u) => is(u) && cryptoAlgorithmEquals(u.algorithm, algorithm), {
		expected: `${family}.${type} for ${algorithm.name}`,
		representation: {
			id: `effect/crypto/${name}`,
			payload: cryptoAlgorithmPayload(algorithm)
		},
		toCodecJson: () => link()(Unknown, {
			decode: forbidden$1,
			encode: forbidden$1
		}),
		toCodecArbitrary: () => link()(Never, {
			decode: forbidden$1,
			encode: forbidden$1
		}),
		toFormatter: () => (key) => globalThis.String(key),
		toEquivalence: () => (self, that) => self === that
	});
};
const cryptoIssue = (error, input, options) => new InvalidValue({
	message: error.message,
	cause: error
}, input, options);
const cryptoForbiddenEncode = (name, key, options) => fail(new Forbidden({ message: `Schema.${name} only decodes, pass { allowEncode: true } to encode the key` }, key, options));
const cryptoKeyFromBytes = (name, to, fromBytes, toBytes) => Uint8Array.pipe(decodeTo(to, transformEffect$1({
	decode: (bytes, options) => mapError(fromBytes(bytes), (error) => cryptoIssue(error, bytes, options)),
	encode: (key, options) => toBytes === void 0 ? cryptoForbiddenEncode(name, key, options) : mapError(toBytes(key), (error) => cryptoIssue(error, key, options))
})));
const CryptoJsonWebKeyMember = /*#__PURE__*/ optionalKey(String);
const CryptoJsonWebKey = /*#__PURE__*/ Struct({
	kty: CryptoJsonWebKeyMember,
	crv: CryptoJsonWebKeyMember,
	alg: CryptoJsonWebKeyMember,
	use: CryptoJsonWebKeyMember,
	key_ops: /*#__PURE__*/ optionalKey(/*#__PURE__*/ ArraySchema(String)),
	ext: /*#__PURE__*/ optionalKey(Boolean),
	k: CryptoJsonWebKeyMember,
	x: CryptoJsonWebKeyMember,
	y: CryptoJsonWebKeyMember,
	d: CryptoJsonWebKeyMember,
	n: CryptoJsonWebKeyMember,
	e: CryptoJsonWebKeyMember,
	p: CryptoJsonWebKeyMember,
	q: CryptoJsonWebKeyMember,
	dp: CryptoJsonWebKeyMember,
	dq: CryptoJsonWebKeyMember,
	qi: CryptoJsonWebKeyMember,
	oth: /*#__PURE__*/ optionalKey(/*#__PURE__*/ ArraySchema(/*#__PURE__*/ Struct({
		r: CryptoJsonWebKeyMember,
		d: CryptoJsonWebKeyMember,
		t: CryptoJsonWebKeyMember
	})))
});
const cryptoFormatData = (format) => format._tag === "jwk" ? CryptoJsonWebKey : format.pem ? String : Uint8Array;
const cryptoKeyFromFormat = (name, to, format, decode, canEncode) => {
	const writable = canEncode && format._tag !== "pkcs1" && format._tag !== "sec1";
	return cryptoFormatData(format).pipe(decodeTo(to, transformEffect$1({
		decode: (data, options) => flatMap(promise(() => Promise.resolve()), () => mapError(decode(data), (error) => cryptoIssue(error, data, options))),
		encode: (key, options) => writable ? mapError(encode$1(format, key), (error) => cryptoIssue(error, key, options)) : cryptoForbiddenEncode(name, key, options)
	})));
};
/**
* Schema for live `Mac.Key` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link MacKeyFromFormat} or {@link MacKeyFromBytes} to read and write keys.
* Keys display redacted, compare by reference, and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const MacKey = (algorithm) => declareCryptoKey("MacKey", "Mac", "Key", isKey$3, algorithm);
/**
* Schema that decodes raw key bytes into a `Mac.Key`.
*
* **Details**
*
* Decoding runs `Mac.key`, which is synchronous, so the schema works with
* `Schema.decodeSync`. Under `Config.schema` the bytes are read as base64. A
* `CryptoError` becomes an `InvalidValue` issue whose `cause` is the error.
* Encoding fails with a `Forbidden` issue unless `allowEncode` is `true`.
*
* **Example** (Reading an HMAC key from the environment)
*
* ```ts import.meta.vitest
* import { Config, ConfigProvider, Effect, Schema } from "effect"
* import { Mac } from "effect/crypto"
*
* const config = Config.schema(Schema.MacKeyFromBytes(Mac.hmacSha256), "HMAC_KEY")
* const provider = ConfigProvider.fromEnv({ env: { HMAC_KEY: "A".repeat(43) + "=" } })
* const key = await Effect.runPromise(Effect.provide(config, ConfigProvider.layer(provider)))
* key.algorithm.name // => "hmacSha256"
* ```
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const MacKeyFromBytes = (algorithm, options) => cryptoKeyFromBytes("MacKeyFromBytes", MacKey(algorithm), (bytes) => key$3(algorithm, bytes), options?.allowEncode === true ? toBytes$4 : void 0);
/**
* Schema that decodes a `Mac.Key` from a JWK with `KeyFormat.decodeSecret`.
*
* **Details**
*
* Decoding returns an Effect, so use the async decoding functions:
* `Schema.decodeSync` throws. A `CryptoError` becomes an `InvalidValue` issue
* whose `cause` is the error. Encoding fails with a `Forbidden` issue unless
* `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const MacKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("MacKeyFromFormat", MacKey(algorithm), format, (data) => decodeSecret(format, algorithm, data), options?.allowEncode === true);
/**
* Schema for live `Aead.Key` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link AeadKeyFromFormat} or {@link AeadKeyFromBytes} to read and write
* keys. Keys display redacted, compare by reference, and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const AeadKey = (algorithm) => declareCryptoKey("AeadKey", "Aead", "Key", isKey, algorithm);
/**
* Schema that decodes raw key bytes into an `Aead.Key`.
*
* **Details**
*
* Decoding runs `Aead.key`, which is synchronous, so the schema works with
* `Schema.decodeSync`. Under `Config.schema` the bytes are read as base64. A
* `CryptoError` becomes an `InvalidValue` issue whose `cause` is the error.
* Encoding fails with a `Forbidden` issue unless `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const AeadKeyFromBytes = (algorithm, options) => cryptoKeyFromBytes("AeadKeyFromBytes", AeadKey(algorithm), (bytes) => key(algorithm, bytes), options?.allowEncode === true ? toBytes : void 0);
/**
* Schema that decodes an `Aead.Key` from a JWK with `KeyFormat.decodeSecret`.
*
* **Details**
*
* Decoding returns an Effect, so use the async decoding functions:
* `Schema.decodeSync` throws. A `CryptoError` becomes an `InvalidValue` issue
* whose `cause` is the error. Encoding fails with a `Forbidden` issue unless
* `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const AeadKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("AeadKeyFromFormat", AeadKey(algorithm), format, (data) => decodeSecret(format, algorithm, data), options?.allowEncode === true);
/**
* Schema for live `Cipher.Key` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link CipherKeyFromFormat} or {@link CipherKeyFromBytes} to read and
* write keys. Keys display redacted, compare by reference, and have no
* `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const CipherKey = (algorithm) => declareCryptoKey("CipherKey", "Cipher", "Key", isKey$1, algorithm);
/**
* Schema that decodes raw key bytes into a `Cipher.Key`.
*
* **Details**
*
* Decoding runs `Cipher.key`, which is synchronous, so the schema works with
* `Schema.decodeSync`. Under `Config.schema` the bytes are read as base64. A
* `CryptoError` becomes an `InvalidValue` issue whose `cause` is the error.
* Encoding fails with a `Forbidden` issue unless `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const CipherKeyFromBytes = (algorithm, options) => cryptoKeyFromBytes("CipherKeyFromBytes", CipherKey(algorithm), (bytes) => key$1(algorithm, bytes), options?.allowEncode === true ? toBytes$1 : void 0);
/**
* Schema that decodes a `Cipher.Key` from a JWK with
* `KeyFormat.decodeSecret`.
*
* **Details**
*
* Decoding returns an Effect, so use the async decoding functions:
* `Schema.decodeSync` throws. A `CryptoError` becomes an `InvalidValue` issue
* whose `cause` is the error. Encoding fails with a `Forbidden` issue unless
* `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const CipherKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("CipherKeyFromFormat", CipherKey(algorithm), format, (data) => decodeSecret(format, algorithm, data), options?.allowEncode === true);
/**
* Schema for live `Signature.PublicKey` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link SignaturePublicKeyFromFormat} or {@link SignaturePublicKeyFromBytes}
* to read and write keys. Keys compare by reference and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const SignaturePublicKey = (algorithm) => declareCryptoKey("SignaturePublicKey", "Signature", "PublicKey", isPublicKey$2, algorithm);
/**
* Schema that decodes a raw public key into a `Signature.PublicKey`: 32 bytes
* for Ed25519, an uncompressed SEC1 point for ECDSA, or the FIPS 204 encoding
* for ML-DSA.
*
* **Details**
*
* Decoding runs `Signature.publicKey`, which is synchronous, so the schema
* works with `Schema.decodeSync`. Under `Config.schema` the bytes are read as
* base64. A `CryptoError` becomes an `InvalidValue` issue whose `cause` is
* the error. RSA public keys have no raw form, so passing an RSA algorithm is
* a type error.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const SignaturePublicKeyFromBytes = (algorithm) => cryptoKeyFromBytes("SignaturePublicKeyFromBytes", SignaturePublicKey(algorithm), (bytes) => publicKey$1(algorithm, bytes), toBytes$5);
/**
* Schema that decodes a `Signature.PublicKey` with
* `KeyFormat.decodePublic` and encodes it with `KeyFormat.encode`.
*
* **Details**
*
* The format must hold public keys: `KeyFormat.spki`, `KeyFormat.jwk`, or
* `KeyFormat.pem(KeyFormat.spki)`. A format for another role is a type
* error. Decoding runs the runtime's key import, so use the async decoding
* functions: `Schema.decodeSync` throws. A `CryptoError` becomes an
* `InvalidValue` issue whose `cause` is the error.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const SignaturePublicKeyFromFormat = (format, algorithm) => cryptoKeyFromFormat("SignaturePublicKeyFromFormat", SignaturePublicKey(algorithm), format, (data) => decodePublic(format, algorithm, data), true);
/**
* Schema for live `Signature.PrivateKey` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link SignaturePrivateKeyFromFormat} or
* {@link SignaturePrivateKeyFromBytes} to read and write keys. Keys display
* redacted, compare by reference, and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const SignaturePrivateKey = (algorithm) => declareCryptoKey("SignaturePrivateKey", "Signature", "PrivateKey", isPrivateKey$2, algorithm);
/**
* Schema that decodes an Ed25519 or ML-DSA seed into a `Signature.PrivateKey`.
*
* **Details**
*
* Decoding runs `Signature.privateKey`, which is synchronous, so the schema
* works with `Schema.decodeSync`. Under `Config.schema` the bytes are read as
* base64. A `CryptoError` becomes an `InvalidValue` issue whose `cause` is
* the error. ECDSA and RSA private keys have no raw form, so passing them is
* a type error. Encoding fails with a `Forbidden` issue unless `allowEncode`
* is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const SignaturePrivateKeyFromBytes = (algorithm, options) => cryptoKeyFromBytes("SignaturePrivateKeyFromBytes", SignaturePrivateKey(algorithm), (bytes) => privateKey$1(algorithm, bytes), options?.allowEncode === true ? toBytes$5 : void 0);
/**
* Schema that decodes a `Signature.PrivateKey` with
* `KeyFormat.decodePrivate`.
*
* **Details**
*
* The format must hold private keys: `KeyFormat.pkcs8`, `KeyFormat.jwk`,
* `KeyFormat.pkcs1`, `KeyFormat.sec1`, or their PEM forms. A format for
* another role is a type error. Decoding runs the runtime's key import, so
* use the async decoding functions: `Schema.decodeSync` throws. A
* `CryptoError` becomes an `InvalidValue` issue whose `cause` is the error.
* Encoding fails with a `Forbidden` issue unless `allowEncode` is `true`,
* and always for the read-only PKCS#1 and SEC1 formats.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const SignaturePrivateKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("SignaturePrivateKeyFromFormat", SignaturePrivateKey(algorithm), format, (data) => decodePrivate(format, algorithm, data), options?.allowEncode === true);
/**
* Schema for live `KeyAgreement.PublicKey` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link KeyAgreementPublicKeyFromFormat} or
* {@link KeyAgreementPublicKeyFromBytes} to read and write keys. Keys compare
* by reference and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyAgreementPublicKey = (algorithm) => declareCryptoKey("KeyAgreementPublicKey", "KeyAgreement", "PublicKey", isPublicKey, algorithm);
/**
* Schema that decodes a raw public key into a `KeyAgreement.PublicKey`: 32
* bytes for X25519, or an uncompressed SEC1 point for ECDH.
*
* **Details**
*
* Decoding runs `KeyAgreement.publicKey`, which is synchronous, so the schema
* works with `Schema.decodeSync`. Under `Config.schema` the bytes are read as
* base64. A `CryptoError` becomes an `InvalidValue` issue whose `cause` is
* the error.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyAgreementPublicKeyFromBytes = (algorithm) => cryptoKeyFromBytes("KeyAgreementPublicKeyFromBytes", KeyAgreementPublicKey(algorithm), (bytes) => publicKey(algorithm, bytes), toBytes$2);
/**
* Schema that decodes a `KeyAgreement.PublicKey` with
* `KeyFormat.decodePublic` and encodes it with `KeyFormat.encode`.
*
* **Details**
*
* The format must hold public keys: `KeyFormat.spki`, `KeyFormat.jwk`, or
* `KeyFormat.pem(KeyFormat.spki)`. A format for another role is a type
* error. Decoding runs the runtime's key import, so use the async decoding
* functions: `Schema.decodeSync` throws. A `CryptoError` becomes an
* `InvalidValue` issue whose `cause` is the error.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyAgreementPublicKeyFromFormat = (format, algorithm) => cryptoKeyFromFormat("KeyAgreementPublicKeyFromFormat", KeyAgreementPublicKey(algorithm), format, (data) => decodePublic(format, algorithm, data), true);
/**
* Schema for live `KeyAgreement.PrivateKey` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link KeyAgreementPrivateKeyFromFormat} or
* {@link KeyAgreementPrivateKeyFromBytes} to read and write keys. Keys
* display redacted, compare by reference, and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyAgreementPrivateKey = (algorithm) => declareCryptoKey("KeyAgreementPrivateKey", "KeyAgreement", "PrivateKey", isPrivateKey, algorithm);
/**
* Schema that decodes an X25519 private key into a
* `KeyAgreement.PrivateKey`.
*
* **Details**
*
* Decoding runs `KeyAgreement.privateKey`, which is synchronous, so the
* schema works with `Schema.decodeSync`. Under `Config.schema` the bytes are
* read as base64. A `CryptoError` becomes an `InvalidValue` issue whose
* `cause` is the error. ECDH private keys have no raw form, so passing them
* is a type error. Encoding fails with a `Forbidden` issue unless
* `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyAgreementPrivateKeyFromBytes = (algorithm, options) => cryptoKeyFromBytes("KeyAgreementPrivateKeyFromBytes", KeyAgreementPrivateKey(algorithm), (bytes) => privateKey(algorithm, bytes), options?.allowEncode === true ? toBytes$2 : void 0);
/**
* Schema that decodes a `KeyAgreement.PrivateKey` with
* `KeyFormat.decodePrivate`.
*
* **Details**
*
* The format must hold private keys: `KeyFormat.pkcs8`, `KeyFormat.jwk`,
* `KeyFormat.sec1`, or their PEM forms. A format for another role is a type
* error. Decoding runs the runtime's key import, so use the async decoding
* functions: `Schema.decodeSync` throws. A `CryptoError` becomes an
* `InvalidValue` issue whose `cause` is the error. Encoding fails with a
* `Forbidden` issue unless `allowEncode` is `true`, and always for the
* read-only PKCS#1 and SEC1 formats.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyAgreementPrivateKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("KeyAgreementPrivateKeyFromFormat", KeyAgreementPrivateKey(algorithm), format, (data) => decodePrivate(format, algorithm, data), options?.allowEncode === true);
/**
* Schema for live AES-KW `KeyWrap.Key` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link KeyWrapKeyFromFormat} or {@link KeyWrapKeyFromBytes} to read and
* write keys. Keys display redacted, compare by reference, and have no
* `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapKey = (algorithm) => declareCryptoKey("KeyWrapKey", "KeyWrap", "Key", isKey$2, algorithm);
/**
* Schema that decodes raw key bytes into an AES-KW `KeyWrap.Key`.
*
* **Details**
*
* Decoding runs `KeyWrap.key`, which is synchronous, so the schema works with
* `Schema.decodeSync`. Under `Config.schema` the bytes are read as base64. A
* `CryptoError` becomes an `InvalidValue` issue whose `cause` is the error.
* Encoding fails with a `Forbidden` issue unless `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapKeyFromBytes = (algorithm, options) => cryptoKeyFromBytes("KeyWrapKeyFromBytes", KeyWrapKey(algorithm), (bytes) => key$2(algorithm, bytes), options?.allowEncode === true ? toBytes$3 : void 0);
/**
* Schema that decodes an AES-KW `KeyWrap.Key` from a JWK with
* `KeyFormat.decodeSecret`.
*
* **Details**
*
* Decoding returns an Effect, so use the async decoding functions:
* `Schema.decodeSync` throws. A `CryptoError` becomes an `InvalidValue` issue
* whose `cause` is the error. Encoding fails with a `Forbidden` issue unless
* `allowEncode` is `true`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("KeyWrapKeyFromFormat", KeyWrapKey(algorithm), format, (data) => decodeSecret(format, algorithm, data), options?.allowEncode === true);
/**
* Schema for live RSA-OAEP `KeyWrap.PublicKey` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link KeyWrapPublicKeyFromFormat} to read and write keys. RSA-OAEP keys
* have no raw form. Keys compare by reference and have no `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapPublicKey = (algorithm) => declareCryptoKey("KeyWrapPublicKey", "KeyWrap", "PublicKey", isPublicKey$1, algorithm);
/**
* Schema that decodes an RSA-OAEP `KeyWrap.PublicKey` with
* `KeyFormat.decodePublic` and encodes it with `KeyFormat.encode`.
*
* **Details**
*
* The format must hold public keys: `KeyFormat.spki`, `KeyFormat.jwk`, or
* `KeyFormat.pem(KeyFormat.spki)`. A format for another role is a type
* error. Decoding runs the runtime's key import, so use the async decoding
* functions: `Schema.decodeSync` throws. A `CryptoError` becomes an
* `InvalidValue` issue whose `cause` is the error.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapPublicKeyFromFormat = (format, algorithm) => cryptoKeyFromFormat("KeyWrapPublicKeyFromFormat", KeyWrapPublicKey(algorithm), format, (data) => decodePublic(format, algorithm, data), true);
/**
* Schema for live RSA-OAEP `KeyWrap.PrivateKey` values of an algorithm.
*
* **Details**
*
* Decoding checks the key's algorithm and returns the key itself. The key has
* no JSON form: `toCodecJson` fails with a `Forbidden` issue, so use
* {@link KeyWrapPrivateKeyFromFormat} to read and write keys. RSA-OAEP keys
* have no raw form. Keys display redacted, compare by reference, and have no
* `Arbitrary`.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapPrivateKey = (algorithm) => declareCryptoKey("KeyWrapPrivateKey", "KeyWrap", "PrivateKey", isPrivateKey$1, algorithm);
/**
* Schema that decodes an RSA-OAEP `KeyWrap.PrivateKey` with
* `KeyFormat.decodePrivate`.
*
* **Details**
*
* The format must hold private keys: `KeyFormat.pkcs8`, `KeyFormat.jwk`,
* `KeyFormat.pkcs1`, or their PEM forms. A format for another role is a type
* error. Decoding runs the runtime's key import, so use the async decoding
* functions: `Schema.decodeSync` throws. A `CryptoError` becomes an
* `InvalidValue` issue whose `cause` is the error. Encoding fails with a
* `Forbidden` issue unless `allowEncode` is `true`, and always for the
* read-only PKCS#1 format.
*
* @stability unstable
* @category crypto
* @since 4.0.0
*/
const KeyWrapPrivateKeyFromFormat = (format, algorithm, options) => cryptoKeyFromFormat("KeyWrapPrivateKeyFromFormat", KeyWrapPrivateKey(algorithm), format, (data) => decodePrivate(format, algorithm, data), options?.allowEncode === true);
/**
* Creates a schema for `Exit` values using schemas for the success value, typed
* failure, and unexpected defect channels.
*
* **When to use**
*
* Use when serializing or validating an effect outcome where success, typed
* failure, and defects each need their own schema.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function Exit(value, error, defect) {
	const schema = declareConstructor()([
		value,
		error,
		defect
	], ([value, error, defect]) => {
		const cause = Cause(error, defect);
		return (input, ast, options) => {
			if (!isExit(input)) return fail(new InvalidType(ast, input, options));
			switch (input._tag) {
				case "Success": return mapBothEager(decodeUnknownEffect$1(value)(input.value, options), {
					onSuccess: succeed$1,
					onFailure: (issue) => makeCompositeAtKey(ast, "value", issue, input, options)
				});
				case "Failure": return mapBothEager(decodeUnknownEffect$1(cause)(input.cause, options), {
					onSuccess: failCause,
					onFailure: (issue) => makeCompositeAtKey(ast, "cause", issue, input, options)
				});
			}
		};
	}, {
		representation: {
			id: "effect/schema/Exit",
			payload: null
		},
		expected: "Exit",
		toCodec: ([value, error, defect]) => link()(Union([Struct({
			_tag: Literal("Success"),
			value
		}), Struct({
			_tag: Literal("Failure"),
			cause: Cause(error, defect)
		})]), transform$1({
			decode: (e) => e._tag === "Success" ? succeed$1(e.value) : failCause(e.cause),
			encode: (exit) => isSuccess(exit) ? {
				_tag: "Success",
				value: exit.value
			} : {
				_tag: "Failure",
				cause: exit.cause
			}
		}))
	});
	return make(schema.ast, {
		value,
		error,
		defect
	});
}
function graphEncodedSchema(type, node, edge) {
	return Struct({
		type: Literal(type),
		nodes: ArraySchema(Struct({
			index: Natural,
			data: node
		})),
		edges: ArraySchema(Struct({
			index: Natural,
			source: Natural,
			target: Natural,
			data: edge
		}))
	});
}
function graphDecode(input, options) {
	let previous = -1;
	const indexes = /* @__PURE__ */ new Set();
	for (let i = 0; i < input.nodes.length; i++) {
		const index = input.nodes[i].index;
		if (index <= previous) return fail(new Pointer([
			"nodes",
			i,
			"index"
		], new InvalidValue({ expected: "a strictly increasing node index" }, index, options)));
		previous = index;
		indexes.add(index);
	}
	previous = -1;
	for (let i = 0; i < input.edges.length; i++) {
		const edge = input.edges[i];
		if (edge.index <= previous) return fail(new Pointer([
			"edges",
			i,
			"index"
		], new InvalidValue({ expected: "a strictly increasing edge index" }, edge.index, options)));
		previous = edge.index;
		if (!indexes.has(edge.source)) return fail(new Pointer([
			"edges",
			i,
			"source"
		], new InvalidValue({ expected: "an encoded node index" }, edge.source, options)));
		if (!indexes.has(edge.target)) return fail(new Pointer([
			"edges",
			i,
			"target"
		], new InvalidValue({ expected: "an encoded node index" }, edge.target, options)));
	}
	return succeed(hydrate(input));
}
function graphEncode(input, type, options) {
	if (!isGraph(input) || input.mutable || input.type !== type) return fail(new InvalidValue({ expected: `an immutable ${type} Graph` }, input, options));
	return succeed(snapshot(input));
}
function graphToEquivalence(node, edge) {
	return (self, that) => {
		const a = snapshot(self);
		const b = snapshot(that);
		if (a.type !== b.type || a.nodes.length !== b.nodes.length || a.edges.length !== b.edges.length) return false;
		for (let i = 0; i < a.nodes.length; i++) if (a.nodes[i].index !== b.nodes[i].index || !node(a.nodes[i].data, b.nodes[i].data)) return false;
		for (let i = 0; i < a.edges.length; i++) {
			const ae = a.edges[i];
			const be = b.edges[i];
			const sameEndpoints = a.type === "directed" ? ae.source === be.source && ae.target === be.target : ae.source === be.source && ae.target === be.target || ae.source === be.target && ae.target === be.source;
			if (ae.index !== be.index || !sameEndpoints || !edge(ae.data, be.data)) return false;
		}
		return true;
	};
}
function graphToArbitrary(type, node, edge) {
	return linkDecoding()(Union([Null, Struct({
		nodes: NonEmptyArray(node),
		edges: ArraySchema(Tuple([
			Natural,
			Natural,
			edge
		]))
	})]), transform((input) => {
		if (input === null) return hydrate({
			type,
			nodes: [],
			edges: []
		});
		const nodes = input.nodes.map((data, index) => ({
			index,
			data
		}));
		return hydrate({
			type,
			nodes,
			edges: input.edges.map(([source, target, data], index) => ({
				index,
				source: source % nodes.length,
				target: target % nodes.length,
				data
			}))
		});
	}));
}
function Graph(type, node, edge) {
	const schema = declareConstructor()([node, edge], ([node, edge]) => {
		const encoded = graphEncodedSchema(type, node, edge);
		return (input, ast, options) => {
			if (!isGraph(input) || input.mutable || input.type !== type) return fail(new InvalidType(ast, input, options));
			return flatMap(decodeUnknownEffect$1(encoded)(snapshot(input), options), (snapshot) => graphDecode(snapshot, options));
		};
	}, {
		representation: {
			id: "effect/schema/Graph",
			payload: type
		},
		expected: `an immutable ${type} Graph`,
		toCodec: ([node, edge]) => link()(graphEncodedSchema(type, node, edge), transformEffect$1({
			decode: graphDecode,
			encode: (graph, options) => graphEncode(graph, type, options)
		})),
		toCodecArbitrary: ({ typeParameters: [node, edge] }) => graphToArbitrary(type, node, edge),
		toEquivalence: ([node, edge]) => graphToEquivalence(node, edge)
	});
	return make(schema.ast, {
		type,
		node,
		edge
	});
}
function hashMapLink(entries) {
	return link()(entries, transform$1({
		decode: fromIterable$1,
		encode: toEntries
	}));
}
/**
* Schema for hash maps whose keys and values conform to the provided schemas.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function HashMap(key, value) {
	const schema = declareConstructor()([key, value], ([key, value]) => {
		const entries = ArraySchema(Tuple([key, value]));
		return (input, ast, options) => {
			if (isHashMap(input)) return mapBothEager(decodeUnknownEffect$1(entries)(toEntries(input), options), {
				onSuccess: fromIterable$1,
				onFailure: (issue) => makeCompositeAtKey(ast, "entries", issue, input, options)
			});
			return fail(new InvalidType(ast, input, options));
		};
	}, {
		representation: {
			id: "effect/schema/HashMap",
			payload: null
		},
		expected: "HashMap",
		toCodec: ([key, value]) => hashMapLink(ArraySchema(Tuple([key, value]))),
		toCodecArbitrary: ({ constraint, typeParameters: [key, value] }) => hashMapLink(withArrayLengthConstraints(ArraySchema(Tuple([key, value])).check(isUniqueKey()), constraint?.minSize, constraint?.maxSize)),
		toEquivalence: ([key, value]) => makeCompareMap(key, value)
	});
	return make(schema.ast, {
		key,
		value
	});
}
function hashSetLink(values) {
	return link()(values, transform$1({
		decode: fromIterable$2,
		encode: fromIterable
	}));
}
/**
* Schema for hash sets whose values conform to the provided element schema.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function HashSet(value) {
	const schema = declareConstructor()([value], ([value]) => {
		const values = ArraySchema(value);
		return (input, ast, options) => {
			if (isHashSet(input)) return mapBothEager(decodeUnknownEffect$1(values)(fromIterable(input), options), {
				onSuccess: fromIterable$2,
				onFailure: (issue) => makeCompositeAtKey(ast, "values", issue, input, options)
			});
			return fail(new InvalidType(ast, input, options));
		};
	}, {
		representation: {
			id: "effect/schema/HashSet",
			payload: null
		},
		expected: "HashSet",
		toCodec: ([value]) => hashSetLink(ArraySchema(value)),
		toCodecArbitrary: ({ constraint, typeParameters: [value] }) => hashSetLink(withArrayLengthConstraints(ArraySchema(value).check(isUnique()), constraint?.minSize, constraint?.maxSize)),
		toEquivalence: ([value]) => makeCompareSet(value)
	});
	return make(schema.ast, { value });
}
/**
* Schema for `Option<A>` values.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function Option(value) {
	const schema = declareConstructor()([value], ([value]) => (input, ast, options) => {
		if (isOption(input)) {
			if (isNone(input)) return succeedNone;
			return mapBothEager(decodeUnknownEffect$1(value)(input.value, options), {
				onSuccess: some,
				onFailure: (issue) => makeCompositeAtKey(ast, "value", issue, input, options)
			});
		}
		return fail(new InvalidType(ast, input, options));
	}, {
		representation: {
			id: "effect/schema/Option",
			payload: null
		},
		expected: "Option",
		toCodec: ([value]) => link()(Union([Struct({
			_tag: Literal("Some"),
			value
		}), Struct({ _tag: Literal("None") })]), transform$1({
			decode: (e) => e._tag === "None" ? none() : some(e.value),
			encode: (o) => isSome(o) ? {
				_tag: "Some",
				value: o.value
			} : { _tag: "None" }
		}))
	});
	return make(schema.ast, { value });
}
/**
* Decodes a nullable, required value `T` to a required `Option<T>` value.
*
* **Details**
*
* Decoding maps `null` to `None` and all other values to `Some`. Encoding maps
* `None` to `null` and maps `Some` to its value.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function OptionFromNullOr(schema) {
	return NullOr(schema).pipe(decodeTo(Option(toType(schema)), optionFromNullOr()));
}
/**
* Decodes a required value that may be `undefined` to a required `Option<T>`
* value.
*
* **Details**
*
* Decoding maps `undefined` to `None` and all other values to `Some`. Encoding
* maps `None` to `undefined` and maps `Some` to its value.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function OptionFromUndefinedOr(schema) {
	return UndefinedOr(schema).pipe(decodeTo(Option(toType(schema)), optionFromUndefinedOr()));
}
/**
* Decodes a nullish value `T` to a required `Option<T>` value.
*
* **Details**
*
* Decoding maps `null` and `undefined` to `None` and all other values to
* `Some`. Encoding maps `None` to `null` or `undefined` depending on
* `options.onNoneEncoding`, which defaults to `undefined`, and maps `Some` to
* its value.
*
* @stability stable
* @category schemas
* @since 3.10.0
*/
function OptionFromNullishOr(schema, options) {
	return NullishOr(schema).pipe(decodeTo(Option(toType(schema)), optionFromNullishOr(options)));
}
/**
* Schema for HTTP cookie values.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Cookie = /*#__PURE__*/ declare(isCookie, {
	representation: {
		id: "effect/http/Cookie",
		payload: null
	},
	expected: "Cookie"
});
/**
* Schema for HTTP cookie collections.
*
* **Details**
*
* JSON encoding uses `Set-Cookie` header strings, while isomorphic encoding uses
* the ordered array of cookies.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Cookies = /*#__PURE__*/ declare(isCookies, {
	representation: {
		id: "effect/http/Cookies",
		payload: null
	},
	expected: "Cookies",
	toCodecJson: () => link()(ArraySchema(String), transform$1({
		decode: fromSetCookie,
		encode: toSetCookieHeaders
	})),
	toCodecIso: () => link()(ArraySchema(Cookie), transform$1({
		decode: fromIterable$3,
		encode: (cookies) => cookies.cookies
	}))
});
/**
* Schema that decodes HTTP cookies into a record of decoded string values keyed
* by cookie name.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const RecordFromCookies = /*#__PURE__*/ Cookies.pipe(/*#__PURE__*/ decodeTo(/*#__PURE__*/ Record(String, String), /*#__PURE__*/ transform$1({
	decode: toRecord,
	encode: (self) => fromIterable$3(globalThis.Object.entries(self).map(([name, value]) => makeCookieUnsafe(name, value)))
})));
/**
* Schema for HTTP headers encoded as records of string values.
*
* **Details**
*
* Decoding normalizes header names; encoding returns a plain record.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const Headers = /*#__PURE__*/ declare(isHeaders, {
	representation: {
		id: "effect/http/Headers",
		payload: null
	},
	expected: "Headers",
	toEquivalence: () => Equivalence$1,
	toCodec: () => link()(Record(String, String), transform$1({
		decode: fromInput$1,
		encode: (headers) => ({ ...headers })
	}))
});
/**
* Schema for parsed `Retry-After` header values.
*
* **Details**
*
* Matches `Headers.RetryAfter`: either `{ _tag: "Duration", duration }` or
* `{ _tag: "DateTime", dateTime }`. The duration must be finite and
* non-negative. Use {@link RetryAfterFromString} for the header string form.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const RetryAfter = /*#__PURE__*/ Union([/*#__PURE__*/ Struct({
	_tag: /*#__PURE__*/ tag("Duration"),
	duration: /*#__PURE__*/ Duration.check(/*#__PURE__*/ makeFilter((d) => isFinite$1(d) && !isNegative(d), { expected: "a finite, non-negative duration" }))
}), /*#__PURE__*/ Struct({
	_tag: /*#__PURE__*/ tag("DateTime"),
	dateTime: DateTimeUtc
})]);
const retryAfterFromString = /*#__PURE__*/ transformEffect$1({
	decode: (s, options) => match$1(parseRetryAfter(s), {
		onFailure: () => fail(new InvalidValue({ expected: "whole non-negative seconds or an HTTP date (RFC 9110 \u00A710.2.3)" }, s, options)),
		onSuccess: succeed
	}),
	encode: (self) => succeed(formatRetryAfter(self))
});
/**
* Schema for `Retry-After` header values, decoded with
* `Headers.parseRetryAfter`.
*
* **When to use**
*
* Use with HTTP API header schemas that carry `Retry-After`. Decoding accepts
* whole non-negative seconds or an HTTP date and rejects anything else;
* encoding emits the delay as whole seconds, rounding a fractional second up,
* or the date as an IMF-fixdate.
*
* **Example** (Decoding a Retry-After header)
*
* ```ts
* import { Schema } from "effect"
*
* const value = Schema.decodeSync(Schema.RetryAfterFromString)("120")
* // => { _tag: "Duration", duration: Duration.seconds(120) }
* ```
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const RetryAfterFromString = /*#__PURE__*/ String.annotate({ expected: "a Retry-After header value" }).pipe(/*#__PURE__*/ decodeTo(RetryAfter, retryAfterFromString));
/**
* Schema for `Link` header values (RFC 8288), decoded with
* `Headers.parseLink` and encoded with `Headers.formatLink`.
*
* **When to use**
*
* Use with `HttpClientResponse.schemaHeaders` or HTTP API header schemas
* that carry a `Link` header.
*
* **Details**
*
* Decoding never fails on a string, because `Headers.parseLink` is lenient.
*
* **Example** (Decoding a Link header)
*
* ```ts
* import { Schema } from "effect"
*
* const links = Schema.decodeSync(Schema.LinkHeaderFromString)('</items?page=2>; rel="next"')
* // => [{ target: "/items?page=2", rel: ["next"], params: {} }]
* ```
*
* @stability unstable
* @category schemas
* @since 4.1.6
*/
const LinkHeaderFromString = /*#__PURE__*/ String.annotate({ expected: "a Link header value" }).pipe(/*#__PURE__*/ decodeTo(/*#__PURE__*/ ArraySchema(/*#__PURE__*/ Struct({
	target: String,
	rel: /*#__PURE__*/ ArraySchema(String),
	params: /*#__PURE__*/ Record(String, String)
})), /*#__PURE__*/ transform$1({
	decode: parseLink,
	encode: formatLink
})));
/**
* Schema for HTTP URL parameters.
*
* **Details**
*
* The encoded representation is an array of string key-value tuples.
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const UrlParams = /*#__PURE__*/ declare(isUrlParams, {
	representation: {
		id: "effect/http/UrlParams",
		payload: null
	},
	expected: "UrlParams",
	toEquivalence: () => Equivalence$2,
	toCodec: () => link()(ArraySchema(Tuple([String, String])), transform$1({
		decode: make$2,
		encode: (self) => self.params.map(([key, value]) => [key, unwrap(value)])
	}))
});
/**
* Extracts a JSON value from the first occurrence of the given `field` in URL
* parameters.
*
* **Example** (Decoding a JSON parameter field)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
* import { UrlParams } from "effect/http"
*
* const extractFoo = Schema.JsonFromUrlParamsField("foo").pipe(
*   Schema.decodeTo(Schema.Struct({
*     some: Schema.String,
*     number: Schema.Number
*   }))
* )
*
* const decoded = Schema.decodeSync(extractFoo)(UrlParams.fromInput({
*   foo: `{"some":"bar","number":42}`,
*   baz: "qux"
* }))
* const result = [decoded.some, decoded.number] // => ["bar", 42]
* ```
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const JsonFromUrlParamsField = (field, options) => UrlParams.pipe(decodeTo(fromJsonString(Unknown, options), transformEffect$1({
	decode: (params) => match(getFirst(params, field), {
		onNone: () => fail(new Pointer([field], new MissingKey(void 0))),
		onSome: succeed
	}),
	encode: (value) => succeed(make$2([[field, value]]))
})));
/**
* Schema that decodes URL parameters into a record of string values.
*
* **Details**
*
* Keys with one value decode to a string, and keys with multiple values decode to
* a non-empty readonly array of strings.
*
* **Example** (Decoding URL parameters to a record)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
* import { UrlParams } from "effect/http"
*
* const toStruct = Schema.RecordFromUrlParams.pipe(
*   Schema.decodeTo(Schema.Struct({
*     some: Schema.String,
*     number: Schema.FiniteFromString
*   }))
* )
*
* const decoded = Schema.decodeSync(toStruct)(UrlParams.fromInput({
*   some: "value",
*   number: 42
* }))
* const result = [decoded.some, decoded.number] // => ["value", 42]
* ```
*
* @stability unstable
* @category schemas
* @since 4.0.0
*/
const RecordFromUrlParams = /*#__PURE__*/ UrlParams.pipe(/*#__PURE__*/ decodeTo(/*#__PURE__*/ Record(String, /*#__PURE__*/ Union([String, /*#__PURE__*/ NonEmptyArray(String)])), /*#__PURE__*/ transform$1({
	decode: toReadonlyRecord,
	encode: fromInput$2
})));
/**
* Decodes an optional value `A` to a required `Option<A>` value.
*
* **Details**
*
* Decoding maps a missing key to `None` and a present value to `Some`.
* Encoding maps `None` to a missing key and maps `Some` to its value.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function OptionFromOptionalKey(schema) {
	return optionalKey(schema).pipe(decodeTo(Option(toType(schema)), optionFromOptionalKey()));
}
/**
* Decodes an optional or `undefined` value `A` to a required `Option<A>`
* value.
*
* **Details**
*
* Decoding maps a missing key or a present `undefined` value to `None`, and
* maps all other values to `Some`. Encoding maps `None` to a missing key and
* maps `Some` to its value.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function OptionFromOptional(schema) {
	return optional(schema).pipe(decodeTo(Option(toType(schema)), optionFromOptional()));
}
/**
* Decodes an optional or `null` or `undefined` value `A` to a required `Option<A>`
* value.
*
* **Details**
*
* Decoding maps a missing key, `undefined`, or `null` to `None`, and maps all
* other values to `Some`. Encoding maps `Some` to its value. `None` is encoded
* according to `options.onNoneEncoding`: `"omit"` encodes a missing key,
* `null` encodes `null`, and `undefined` encodes `undefined`.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function OptionFromOptionalNullOr(schema, options) {
	const onNoneEncoding = options === void 0 ? "omit" : options.onNoneEncoding;
	const noneValue = onNoneEncoding === null ? null : void 0;
	return optional(NullOr(schema)).pipe(decodeTo(Option(toType(schema)), transformOptional({
		decode: (oe) => oe.pipe(filter(isNotNullish), some),
		encode: onNoneEncoding === "omit" ? flatten : (ot) => some(getOrElse(flatten(ot), () => noneValue))
	})));
}
/**
* Schema for `Redacted` values, which hide their contents from inspection.
*
* **Details**
*
* Options:
*
* - `label`: When provided, the schema will behave as follows:
*   - Values will be validated against the label in addition to the wrapped schema
*   - The default JSON serializer will deserialize into a `Redacted` instance with the label
*   - The arbitrary generator will produce a `Redacted` instance with the label
*   - The formatter will return the label
* - `disallowJsonEncode`: When set to `true`, when attempting to encode a `Redacted` instance
*   into JSON, it will fail with an error. This is useful when the wrapped schema is
*   sensitive and should not be exposed in JSON.
*
* @see {@link RedactedFromValue} for decoding raw values and wrapping them in `Redacted`.
* @stability stable
* @category schemas
* @since 3.10.0
*/
function Redacted(value$3, options) {
	const label = typeof options?.label === "string" ? options.label : void 0;
	const disallowJsonEncode = options?.disallowJsonEncode === true;
	const normalizedOptions = label !== void 0 ? disallowJsonEncode ? {
		label,
		disallowJsonEncode: true
	} : { label } : disallowJsonEncode ? { disallowJsonEncode: true } : void 0;
	const decodeLabel = label !== void 0 ? decodeUnknownEffect$1(Literal(label)) : void 0;
	const schema = declareConstructor()([value$3], ([value$2]) => (input, ast, poptions) => {
		if (isRedacted(input)) {
			const label = decodeLabel !== void 0 ? mapErrorEager(decodeLabel(input.label, poptions), (issue) => new Pointer(["label"], issue)) : void_;
			return flatMapEager(label, () => mapBothEager(decodeUnknownEffect$1(value$2)(value(input), poptions), {
				onSuccess: (value) => make$4(value, { label: input.label }),
				onFailure: () => {
					return new Composite(ast, [new Pointer(["value"], new InvalidValue(void 0, input, poptions))], input, poptions);
				}
			}));
		}
		return fail(new InvalidType(ast, input, poptions));
	}, {
		representation: {
			id: "effect/schema/Redacted",
			payload: normalizedOptions ?? null
		},
		expected: "Redacted",
		toCodecJson: ([value$4]) => link()(value$4, {
			decode: transform((e) => make$4(e, { label })),
			encode: disallowJsonEncode ? forbidden((oe) => "Cannot serialize Redacted" + (isSome(oe) && typeof oe.value.label === "string" ? ` with label: "${oe.value.label}"` : "")) : transform(value)
		}),
		toEquivalence: ([value]) => makeEquivalence$1(value)
	});
	return make(schema.ast, { value: value$3 });
}
/**
* Decodes a value and wraps it in `Redacted<A>`. Unlike {@link Redacted} which
* expects the input to already be a `Redacted` instance, this schema decodes
* the raw value and wraps it.
*
* @see {@link Redacted} for schemas whose input is already a `Redacted` value.
* @stability stable
* @category schemas
* @since 4.0.0
*/
function RedactedFromValue(value$1, options) {
	return decodeTo(Redacted(toType(value$1), {
		label: options?.label,
		disallowJsonEncode: options?.disallowEncode
	}), {
		decode: transform((t) => make$4(t, { label: options?.label })),
		encode: options?.disallowEncode ? forbidden((oe) => "Cannot encode Redacted" + (isSome(oe) && typeof oe.value.label === "string" ? ` with label: "${oe.value.label}"` : "")) : transform(value)
	})(value$1);
}
/**
* Schema for `Result<A, E>` values.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function Result(success, failure) {
	const schema = declareConstructor()([success, failure], ([success, failure]) => (input, ast, options) => {
		if (!isResult(input)) return fail(new InvalidType(ast, input, options));
		switch (input._tag) {
			case "Success": return mapBothEager(decodeEffect$1(success)(input.success, options), {
				onSuccess: succeed$2,
				onFailure: (issue) => makeCompositeAtKey(ast, "success", issue, input, options)
			});
			case "Failure": return mapBothEager(decodeEffect$1(failure)(input.failure, options), {
				onSuccess: fail$1,
				onFailure: (issue) => makeCompositeAtKey(ast, "failure", issue, input, options)
			});
		}
	}, {
		representation: {
			id: "effect/schema/Result",
			payload: null
		},
		expected: "Result",
		toCodec: ([success, failure]) => link()(Union([Struct({
			_tag: Literal("Success"),
			success
		}), Struct({
			_tag: Literal("Failure"),
			failure
		})]), transform$1({
			decode: (e) => e._tag === "Success" ? succeed$2(e.success) : fail$1(e.failure),
			encode: (r) => isSuccess$1(r) ? {
				_tag: "Success",
				success: r.success
			} : {
				_tag: "Failure",
				failure: r.failure
			}
		}))
	});
	return make(schema.ast, {
		success,
		failure
	});
}
const semVerStringTransformation = (parse, format) => transformEffect$1({
	decode: (input, options) => mapErrorEager(fromResult(parse(input)), (error) => new InvalidValue({ message: error.message }, input, options)),
	encode: (value) => succeed(format(value))
});
const SemVerCoreArbitrary = /*#__PURE__*/ Struct({
	major: Natural,
	minor: Natural,
	patch: Natural,
	prerelease: /*#__PURE__*/ ArraySchema(/*#__PURE__*/ Union([Natural, /*#__PURE__*/ String.check(/*#__PURE__*/ isPattern(/^[0-9]*[A-Za-z-][0-9A-Za-z-]*$/))]))
});
const semVerFromString = /*#__PURE__*/ semVerStringTransformation(parse, format$5);
const SemVerString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a SemVer" });
/**
* Schema for `SemVer` values.
*
* **Details**
*
* The JSON and StringTree codecs encode a version as its canonical string,
* including build metadata.
*
* @see {@link SemVerFromString} for parsing version strings
* @stability unstable
* @category schemas
* @since 4.0.6
*/
const SemVer = /*#__PURE__*/ declare(isSemVer, {
	representation: {
		id: "effect/schema/SemVer",
		payload: null
	},
	expected: "SemVer",
	toCodecArbitrary: () => linkDecoding()(Struct({
		...SemVerCoreArbitrary.fields,
		build: ArraySchema(String.check(isPattern(/^[0-9A-Za-z-]+$/)))
	}), transform(make$5)),
	toCodecJson: () => link()(SemVerString, semVerFromString),
	toFormatter: () => format$5
});
/**
* Schema that parses a Semantic Versioning 2.0.0 string into a `SemVer`.
*
* **Details**
*
* Decodes with `SemVer.parse`, rejecting a `v` prefix, surrounding whitespace,
* partial versions, and leading zeros. Encodes with `SemVer.format`, including
* build metadata.
*
* @see {@link SemVer} for validating values that are already SemVer values
* @stability unstable
* @category schemas
* @since 4.0.6
*/
const SemVerFromString = /*#__PURE__*/ SemVerString.pipe(/*#__PURE__*/ decodeTo(SemVer, semVerFromString));
const semVerRangeFromString = /*#__PURE__*/ semVerStringTransformation(parse$1, format$6);
const SemVerRangeString = /*#__PURE__*/ String.annotate({ expected: "a string that will be decoded as a SemVer range" });
/**
* Schema for `SemVerRange` values.
*
* **Details**
*
* The JSON and StringTree codecs encode a range with `SemVerRange.format`.
*
* @see {@link SemVerRangeFromString} for parsing range strings
* @stability unstable
* @category schemas
* @since 4.0.6
*/
const SemVerRange = /*#__PURE__*/ declare(isSemVerRange, {
	representation: {
		id: "effect/schema/SemVerRange",
		payload: null
	},
	expected: "SemVerRange",
	toCodecArbitrary: () => linkDecoding()(ArraySchema(ArraySchema(Struct({
		operator: Literals([
			"",
			"=",
			"<",
			"<=",
			">",
			">=",
			"~",
			"^"
		]),
		version: SemVerCoreArbitrary
	})).check(isMinLength(1))), transform((sets) => parseUnsafe(sets.map((set) => set.map(({ operator, version }) => `${operator}${format$5(make$5(version))}`).join(" ")).join(" || ")))),
	toCodecJson: () => link()(SemVerRangeString, semVerRangeFromString),
	toFormatter: () => format$6
});
/**
* Schema that parses an npm-style version range string into a `SemVerRange`.
*
* **Details**
*
* Decodes with `SemVerRange.parse` and encodes with `SemVerRange.format`,
* preserving parsed operators and normalizing wildcard spellings.
*
* @see {@link SemVerRange} for validating values that are already ranges
* @stability unstable
* @category schemas
* @since 4.0.6
*/
const SemVerRangeFromString = /*#__PURE__*/ SemVerRangeString.pipe(/*#__PURE__*/ decodeTo(SemVerRange, semVerRangeFromString));
const immerable = /*#__PURE__*/ globalThis.Symbol.for("immer-draftable");
const payloadToken = {};
function makeClass(Inherited, identifier, struct$1, annotations, proto) {
	const getClassSchema = getClassSchemaFactory(struct$1, identifier, annotations);
	const ClassTypeId = getClassTypeId(identifier);
	const out = class extends Inherited {
		constructor(...[input, options]) {
			const payload = options?.["~payload"];
			const value = payload?.token === payloadToken ? payload.value : struct$1.make(input ?? {}, options);
			super(value, {
				...options,
				disableChecks: true,
				"~payload": {
					token: payloadToken,
					value
				}
			});
		}
		static [TypeId] = TypeId;
		get [ClassTypeId]() {
			return ClassTypeId;
		}
		static [immerable] = true;
		static identifier = identifier;
		static fields = struct$1.fields;
		static get ast() {
			return getClassSchema(this).ast;
		}
		static pipe() {
			return pipeArguments(this, arguments);
		}
		static rebuild(ast) {
			return getClassSchema(this).rebuild(ast);
		}
		static make(input, options) {
			return makeClassSync(toType$1(getClassSchema(this).ast), input ?? {}, options, (fields) => makeClassTrusted(this, fields));
		}
		static makeOption(input, options) {
			return makeOption(getClassSchema(this))(input ?? {}, options);
		}
		static makeEffect(input, options) {
			return getClassSchema(this).makeEffect(input ?? {}, options);
		}
		static annotate(annotations) {
			return this.rebuild(annotate$1(this.ast, annotations));
		}
		static annotateKey(annotations) {
			return this.rebuild(annotateKey$1(this.ast, annotations));
		}
		static check(...checks) {
			return this.rebuild(appendChecks(this.ast, checks));
		}
		static extend(identifier) {
			return (schema, annotations) => {
				const extension = isStruct(schema) ? schema : Struct(schema);
				const fields = {
					...struct$1.fields,
					...extension.fields
				};
				const ast = struct(fields, struct$1.ast.checks, { identifier });
				return makeClass(this, identifier, makeStruct(appendChecks(ast, extension.ast.checks), fields), annotations, proto);
			};
		}
		static mapFields(f, options) {
			return struct$1.mapFields(f, options);
		}
	};
	if (proto !== void 0) Object.assign(out.prototype, proto(identifier));
	return out;
}
/**
* Constructs a class instance from fields that were already validated against
* the class struct, without running the constructor's schema pass.
*
* @internal
*/
function makeClassTrusted(self, fields) {
	return new self(fields, { "~payload": {
		token: payloadToken,
		value: fields
	} });
}
function getClassTransformation(self) {
	return new Transformation(transform((input) => makeClassTrusted(self, input)), passthrough());
}
function getClassTypeId(identifier) {
	return `~effect/Schema/Class/${identifier}`;
}
function getClassSchemaFactory(from, identifier, annotations) {
	let memo;
	return (self) => {
		if (memo !== void 0) return memo;
		const ClassTypeId = getClassTypeId(identifier);
		const isClassValue = (input) => input instanceof self || hasProperty(input, ClassTypeId);
		const transformation = getClassTransformation(self);
		return memo = decodeTo(make(new Declaration([from.ast], () => (input, ast, options) => {
			return isClassValue(input) ? succeed(input) : fail(new InvalidType(ast, input, options));
		}, {
			identifier,
			[CONSTRUCTOR_ANNOTATION_KEY]: ([from]) => ({
				isConstructed: isClassValue,
				link: new Link(from, transformation)
			}),
			toCodec: ([from]) => new Link(from.ast, transformation),
			toEquivalence: ([from]) => from,
			toFormatter: ([from]) => (t) => `${self.identifier}(${from(t)})`,
			[SENTINELS_ANNOTATION_KEY]: collectSentinels(from.ast),
			...annotations
		})), transformation)(from);
	};
}
function isStruct(schema) {
	return isSchema(schema);
}
/**
* Creates a schema-backed class whose constructor validates input against a
* {@link Struct} schema. Construction throws an `Error` with a
* `SchemaIssue.Issue` in its `cause` on invalid input.
*
* **When to use**
*
* Use when you need a schema-backed data class with validated construction,
* schema-derived decoding/encoding, and class-style methods or inheritance.
*
* **Details**
*
* Pass the desired class type as the first type parameter. The second optional
* type parameter can be used to add nominal brands.
*
* The `identifier` is the schema's stable runtime name. It is exposed on the
* class, stored in the schema AST, and used to label diagnostics and generated
* references as well as to format class instances.
*
* It also derives a runtime marker that recognizes instances across hot module
* reloads, where `instanceof` can fail because the constructor has been
* replaced. The identifier is explicit because the outer JavaScript class name
* is not available while the `extends` expression is evaluated and may change
* through renaming or minification.
*
* **Gotchas**
*
* To subclass a `Schema.Class`, use `Base.extend<Self>(...)`, even when only
* adding methods or getters. Pass `{}` for the fields when none are added.
* Plain `class Child extends Base` is unsupported.
*
* Passing `disableChecks: true` skips filters and checks, not parsing of types
* and structure. Wrong types and shapes are still rejected, and constructor
* defaults still apply.
*
* **Example** (Defining a basic class)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* class Person extends Schema.Class<Person>("Person")({
*   name: Schema.String,
*   age: Schema.Number
* }) {}
*
* const alice = new Person({ name: "Alice", age: 30 })
* alice.name // => "Alice"
* String(alice) // => "Person({\"name\":\"Alice\",\"age\":30})"
* ```
*
* **Example** (Extending a class)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* class Animal extends Schema.Class<Animal>("Animal")({
*   name: Schema.String
* }) {}
*
* class Dog extends Animal.extend<Dog>("Dog")({
*   breed: Schema.String
* }) {}
*
* const dog = new Dog({ name: "Rex", breed: "Labrador" })
* dog.name // => "Rex"
* dog.breed // => "Labrador"
* ```
*
* @see {@link TaggedClass} for adding a `_tag` literal field to the class schema
* @see {@link Error} for defining schema-backed error classes
* @see {@link TaggedError} for defining tagged schema-backed error classes
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const Class = (identifier) => (schema, annotations) => {
	const struct = isStruct(schema) ? schema : Struct(schema);
	return makeClass(Class$1, identifier, struct, annotations, (identifier) => ({ toString() {
		return `${identifier}(${format$1({ ...this })})`;
	} }));
};
/**
* Defines a schema-backed class with an automatically populated `_tag` field.
*
* **When to use**
*
* Use to define class instances that are validated by a schema and participate
* in tagged union matching.
*
* **Details**
*
* The optional `identifier` parameter overrides the schema identifier;
* it defaults to the `tag` value.
*
* **Example** (Defining a tagged class)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* class Circle extends Schema.TaggedClass<Circle>()("Circle", {
*   radius: Schema.Number
* }) {}
*
* const c = new Circle({ radius: 5 })
* c._tag // => "Circle"
* c.radius // => 5
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const TaggedClass = (identifier) => {
	return (tagValue, schema, annotations) => {
		const struct = isStruct(schema) ? schema.mapFields((fields) => ({
			_tag: tag(tagValue),
			...fields
		}), { unsafePreserveChecks: true }) : TaggedStruct(tagValue, schema);
		return Class(identifier ?? tagValue)(struct, annotations);
	};
};
/**
* Creates a schema-backed error class that can be used as a typed,
* yieldable error in Effect programs. Combines {@link Class} validation with
* the `YieldableError` interface so instances can be yielded directly inside
* `Effect.gen`.
*
* **Example** (Schema-backed error)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* class NotFound extends Schema.Error<NotFound>("NotFound")({
*   id: Schema.Number
* }) {}
*
* const program = Effect.gen(function*() {
*   yield* new NotFound({ id: 1 })
* })
* const error = await Effect.runPromise(Effect.flip(program))
* error.id // => 1
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const Error = (identifier) => (schema, annotations) => {
	const struct = isStruct(schema) ? schema : Struct(schema);
	return makeClass(Error$1, identifier, struct, annotations, (identifier) => ({ name: identifier }));
};
/**
* Defines a schema-backed yieldable error class with an automatically populated
* `_tag` field.
*
* **When to use**
*
* Use to define typed errors that are schema validated, yielded in `Effect.gen`,
* and matched as tagged union members.
*
* **Example** (Defining a tagged error class)
*
* ```ts import.meta.vitest
* import { Effect, Schema } from "effect"
*
* class NotFound extends Schema.TaggedError<NotFound>()("NotFound", {
*   id: Schema.Number
* }) {}
*
* const program = Effect.gen(function*() {
*   yield* new NotFound({ id: 42 })
* })
* const error = await Effect.runPromise(Effect.flip(program))
* error._tag // => "NotFound"
* error.id // => 42
* ```
*
* @stability stable
* @category constructors
* @since 3.10.0
*/
const TaggedError = (identifier) => {
	return (tagValue, schema, annotations) => {
		const struct = isStruct(schema) ? schema.mapFields((fields) => ({
			_tag: tag(tagValue),
			...fields
		}), { unsafePreserveChecks: true }) : TaggedStruct(tagValue, schema);
		return Error(identifier ?? tagValue)(struct, annotations);
	};
};
/**
* Attaches a custom formatter used by `toFormatter`.
*
* **Details**
*
* Use this when the formatter derived from the schema structure is not suitable.
* The annotation is applied through this helper because adding it directly to
* `Annotations.Bottom` would make schemas invariant.
*
* @stability stable
* @category formatting
* @since 4.0.0
*/
function overrideToFormatter(toFormatter) {
	return (self) => self.annotate({ toFormatter });
}
/**
* Derives a string formatter from the decoded type side of a schema. The
* formatter converts decoded values to human-readable strings, recursing into
* structs, arrays, and unions.
*
* **Details**
*
* The optional `onBefore` hook receives type-side AST nodes with encoding
* transformations removed, before the default formatting logic runs.
* Use {@link toEncoded} before this function to format encoded values.
*
* @stability stable
* @category formatting
* @since 4.0.0
*/
function toFormatter(schema, options) {
	return toFormatter$1(schema.ast, options);
}
/**
* Overrides the equivalence derivation for a schema by supplying a custom
* `Equivalence`.
*
* **When to use**
*
* Use when you need a custom equivalence instead of the default structural
* equivalence derived by {@link toEquivalence}.
*
* @stability stable
* @category instances
* @since 4.0.0
*/
function overrideToEquivalence(toEquivalence) {
	return (self) => self.annotate({ toEquivalence });
}
/**
* Derives an `Equivalence` from the decoded type side of a schema. Two decoded
* values are considered equal when every field and nested field compares equal
* according to the schema structure.
*
* **Details**
*
* Use {@link toEncoded} before this function to compare encoded values.
*
* **Example** (Comparing structs)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const eq = Schema.toEquivalence(Schema.Struct({ id: Schema.Number, name: Schema.String }))
*
* eq({ id: 1, name: "Alice" }, { id: 1, name: "Alice" }) // => true
* eq({ id: 1, name: "Alice" }, { id: 2, name: "Alice" }) // => false
* ```
*
* @stability stable
* @category instances
* @since 4.0.0
*/
function toEquivalence(schema) {
	return toEquivalence$1(schema.ast);
}
/**
* Derives an intermediate `SchemaRepresentation.Document` from the encoded
* side of a schema.
*
* **When to use**
*
* Use when you have a `Schema` and need its live structural representation for inspection, persistence, or compilation.
*
* **Details**
*
* Use {@link toType} before this function to represent the type side instead.
* The optional reference policy controls which candidates are extracted into the document's reference table. By
* default, only candidates with a resolved identifier become references; recursive candidates always require one.
* TypeScript-only distinctions such as those added by {@link brand} are not
* part of the schema AST and are therefore omitted.
*
* @see {@link SchemaRepresentation.toRepresentation} for converting a `SchemaAST.AST` directly
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function toRepresentation(schema, options) {
	return toRepresentation$1(schema.ast, options);
}
/**
* Returns a JSON Schema document using draft 2020-12.
*
* **When to use**
*
* Use when you need a draft-2020-12 description of the canonical JSON form of a runtime schema.
*
* **Details**
*
* The document describes the encoded side of `Schema.toCodecJson(schema)`.
* Use that codec to decode JSON inputs. For example, it decodes JSON `null`
* to JavaScript `undefined` for a field defined with `Schema.optional(Schema.String)`.
* Decoding the same input with the original schema rejects `null`.
*
* The `options` parameter controls reference extraction and generation details
* such as excess properties and synthesized check descriptions; it does not
* change the draft target. The reference policy receives canonical JSON
* encoded ASTs. By default, anonymous non-recursive candidates remain inline,
* while candidates with resolved identifiers become definitions. Declarations
* are lowered through their `toCodecJson` or `toCodec` annotation when
* available before the representation document is compiled.
*
* The generated document is intended for preliminary validation. JSON Schema
* and Effect checks do not always have identical semantics, so the Effect
* decoder remains the final authority. Passing JSON Schema validation does not
* guarantee that Effect decoding will succeed.
*
* **Gotchas**
*
* JSON Schema generation is best-effort. String length uses Unicode code points
* in JSON Schema and UTF-16 code units in Effect. A generated `pattern` cannot
* retain JavaScript RegExp flags. Object property checks apply to the original
* input in JSON Schema but to the decoded object in Effect. When a `oneOf`
* branch contains a known approximation, the compiler emits `anyOf` so that
* the approximation cannot create a false rejection. Unions with only exact
* branches retain `oneOf`. Custom `toJsonSchema` callbacks return `[schema, true]` for safe,
* looser approximations and are responsible for the semantics they declare. When
* canonical JSON derivation adds an artificial transformation, checks and
* annotations on its source node are not copied to the JSON target, so they do
* not appear in the emitted document. Opaque declarations without a structural
* codec are represented by an unconstrained JSON Schema. The default
* `onExcessProperty: "ignore"` matches the decoder default and leaves
* index-signature keys without exact selectors open. In `"error"` mode, the compiler
* constrains those keys with `propertyNames` and applies a permissive choice of
* candidate index value schemas. The Effect decoder enforces the exact
* key-value association.
*
* **Example** (Decoding JSON with the matching codec)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const schema = Schema.Struct({
*   name: Schema.optional(Schema.String)
* })
*
* const document = Schema.toJsonSchemaDocument(schema)
* const jsonCodec = Schema.toCodecJson(schema)
*
* Schema.decodeUnknownResult(schema)({ name: null })._tag // => "Failure"
* Schema.decodeUnknownSync(jsonCodec)({ name: null }) // => { name: undefined }
* Schema.decodeUnknownSync(jsonCodec)({}) // => {}
* Schema.encodeSync(jsonCodec)({ name: undefined }) // => { name: null }
* ```
*
* @see {@link toCodecJson} for decoding and encoding the canonical JSON representation
* @see {@link SchemaRepresentation.toJsonSchemaDocument} for compiling an existing live representation document
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function toJsonSchemaDocument(schema, options) {
	const document = toRepresentation$1(toCodecJsonAST(schema.ast), options);
	return toJsonSchemaDocument$1(document, options);
}
/**
* Derives a canonical JSON codec from a schema. The encoded form is `Json`, and
* decoding produces the schema's `Type`.
*
* **Details**
*
* Derivation does not run transformations. Annotation links may be asynchronous,
* may fail, and may use optional services; the consuming parser chooses the
* execution and failure handling. Because hooks do not widen the returned
* service types, links cannot require services not declared by the input schema.
*
* **Gotchas**
*
* Declarations without a `toCodecJson` or `toCodec` annotation use `Json` as
* their encoded schema. This keeps codec construction total, but encoding or
* decoding can still fail when declaration values are not JSON values. A
* `toCodecJson` callback can return `undefined` when the declaration is already
* in canonical JSON form. When derivation adds an artificial transformation,
* checks and annotations remain on its source node rather than being copied to
* the JSON target. Source checks still run after the transformation.
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const toCodecJson = toCodecJson$1;
/**
* Derives an isomorphism codec from a schema. The encoded form is the schema's
* `Iso` type — the intermediate representation used for round-tripping.
*
* **Details**
*
* Annotation links may be asynchronous, may fail, and may use optional services;
* the consuming parser chooses the execution and failure handling.
*
* **Gotchas**
*
* Links cannot require services because the returned `Codec` does not expose
* service requirements.
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const toCodecIso = toCodecIso$1;
/**
* Converts a schema to the StringTree canonical codec, where every leaf value
* becomes a string while preserving the original structure.
*
* **Details**
*
* Derivation does not run transformations. Annotation links may be asynchronous,
* may fail, and may use optional services; the consuming parser chooses the
* execution and failure handling. Links cannot require services not declared by
* the input schema because hooks do not widen the returned service types.
*
* **Gotchas**
*
* Declarations must provide a structural `toCodecStringTree`, `toCodecJson`, or
* `toCodec` encoding. A callback can return `undefined` when the declaration is
* already in canonical StringTree form.
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const toCodecStringTree = toCodecStringTree$1;
/**
* Allows array schemas to decode from either an array input or a single value
* input.
*
* **When to use**
*
* Use when you need to accept transport formats that may represent a
* single-item array as a bare value, such as query-string or form-data adapters.
*
* **Gotchas**
*
* This combinator is intentionally not part of `toCodecStringTree`; it adds a
* decoding convenience rather than a canonical StringTree representation. It
* does not parse comma-separated strings.
*
* @stability stable
* @category converting
* @since 4.0.0
*/
const toCodecArrayFromSingle = toCodecArrayFromSingle$1;
/**
* Derives a JSON codec, like {@link toCodecJson}, that also accepts the
* `null` values Go's `encoding/json` writes for nil pointers, slices, and maps.
*
* **When to use**
*
* Use when decoding JSON produced by a Go service (for example the Docker
* Engine or Kubernetes APIs), where any field the API document describes as
* optional, or any slice or map, may arrive as `null`.
*
* **Details**
*
* Decoding applies these rules at every level of the schema:
*
* - An optional key that is `null` decodes as a missing key.
* - A required array (`Schema.Array`) that is `null` decodes as `[]`.
* - A required record (`Schema.Record`) that is `null` decodes as `{}`.
*
* Array and record rules also apply at the top level and to nested collection
* values. Tuples, non-empty arrays, and structs are not treated as collections;
* collection checks still apply to the empty value.
*
* Encoding is unchanged from {@link toCodecJson}: the added rules only decode
* `null` and do not emit it. A missing key stays missing.
*
* These rules also accept `encoding/json/v2` output. By default, v2 writes
* nil slices and maps as `[]` and `{}`, but it can be configured to emit
* `null` instead.
*
* **Gotchas**
*
* - Normalization deliberately discards the distinction between nil and empty
*   Go slices or maps. They are distinguishable in Go, and unmarshalling a
*   missing key, `null`, or an empty collection can affect existing values
*   differently. Use {@link toCodecJson} with explicit nullable schemas when
*   that distinction matters.
* - A key whose schema already accepts `null` (for example
*   `Schema.NullOr(X)`, `Schema.Unknown`, or `Schema.Json`) keeps `null` as a
*   value.
* - A required field that is not an array or a record (a nil pointer to a Go
*   struct, for example) still fails on `null`. Make it optional if the API
*   can omit it.
* - A nil `[]byte` is written as `null` by `encoding/json` (and as `""` by
*   version 2), but its schema is a base64 string, not an array. A required
*   `[]byte` field that is `null` fails; make it optional if the API can send
*   `null`.
* - Only these `null` rules are covered. Field formats such as durations,
*   base64 bytes, and numbers encoded as strings belong in the field schemas.
*
* **Example** (Decoding a Go response with nil fields)
*
* ```ts import.meta.vitest
* import { Schema } from "effect"
*
* const Container = Schema.Struct({
*   Id: Schema.String,
*   Names: Schema.Array(Schema.String),
*   Labels: Schema.Record(Schema.String, Schema.String),
*   Status: Schema.optionalKey(Schema.String)
* })
*
* const decode = Schema.decodeUnknownSync(Schema.toCodecGoJson(Container))
*
* decode({ Id: "a", Names: null, Labels: null, Status: null }) // => { Id: "a", Names: [], Labels: {} }
* ```
*
* @see {@link toCodecJson} for the canonical JSON codec
* @stability unstable
* @category converting
* @since 4.0.6
*/
const toCodecGoJson = toCodecGoJson$1;
/**
* Derives an XML encoder from a codec.
*
* **Details**
*
* The returned function encodes a value through `toCodecStringTree` and returns
* an `Effect` that succeeds with the XML string or fails with a
* {@link SchemaIssue.Issue} if codec encoding fails.
*
* @stability stable
* @category encoding
* @since 4.0.0
*/
function toEncoderXml(codec, options) {
	return toEncoderXml$1(codec, options);
}
/**
* Derives an `Iso` optic from a schema that isomorphically converts between
* the schema's `Type` and its `Iso` (intermediate / serialized form).
*
* **Details**
*
* Reading through the `Iso` encodes the schema value, while replacing through
* it decodes the new focus.
*
* **Gotchas**
*
* This API runs synchronously, so failing, asynchronous, or service-dependent
* transformations can throw. Schema failures use `"Schema validation failed"`
* with a `SchemaIssue.Issue` in `cause`; format it with
* `SchemaIssue.makeFormatterDefault()`. Consume {@link toCodecIso} with an
* effectful parser for asynchronous execution or explicit failure handling.
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function toIso(schema) {
	return toIso$1(schema);
}
/**
* Returns an identity `Iso` over the schema's source (`Type`) side.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function toIsoSource(schema) {
	return toIsoSource$1(schema);
}
/**
* Returns an identity `Iso` over the schema's focus (`Iso`) side.
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
function toIsoFocus(schema) {
	return toIsoFocus$1(schema);
}
/**
* Overrides a schema's derived ISO codec with an explicit target codec.
*
* **When to use**
*
* Use to provide a custom ISO transformation when the default derivation is not
* appropriate.
*
* **Details**
*
* The resulting schema carries a custom `Iso` type parameter and uses the
* provided `decode` and `encode` getters to transform between the schema type
* and the target codec.
*
* @stability stable
* @category transforming
* @since 4.0.0
*/
function overrideToCodecIso(to, transformation) {
	return (schema) => {
		return make(annotate$1(schema.ast, { toCodecIso: () => new Link(to.ast, makeTransformation(transformation)) }), { schema });
	};
}
/**
* Derives a JSON Patch differ from a codec. Serializes values to JSON (via
* {@link toCodecJson}), computes RFC 6902 JSON Patch operations between old
* and new values, and can apply patches back to the typed value.
*
* **Details**
*
* `diff` encodes both values before computing the patch. `patch` encodes the old
* value, applies the patch to its JSON representation, and decodes the result.
*
* **Gotchas**
*
* This API runs synchronously, so failing, asynchronous, or service-dependent
* transformations can throw. Schema failures use `"Schema validation failed"`
* with a `SchemaIssue.Issue` in `cause`; format it with
* `SchemaIssue.makeFormatterDefault()`. Invalid patch operations instead produce
* {@link JsonPatch.apply} errors.
*
* @stability stable
* @category converting
* @since 4.0.0
*/
function toDifferJsonPatch(schema) {
	return toDifferJsonPatch$1(schema);
}
/**
* Creates a recursive schema for a {@link Tree} of values described by `node`.
* The resulting schema accepts a single node value, an array of trees, or an
* object whose values are trees.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
function Tree(node) {
	const Tree$ref = suspend(() => Tree);
	const Tree = Union([
		node,
		ArraySchema(Tree$ref),
		Record(String, Tree$ref)
	]);
	return Tree;
}
/**
* Schema that accepts and validates any immutable JSON-compatible value.
*
* **Example** (Validating a JSON value)
*
* ```ts import.meta.vitest
* import { Option, Schema } from "effect"
*
* Schema.decodeUnknownOption(Schema.Json)({ key: [1, true, null] }) // => Option.some({ key: [1, true, null] })
* ```
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const Json = /*#__PURE__*/ make(Json$1);
/**
* Schema for readonly string-keyed records whose values are JSON-compatible.
*
* **When to use**
*
* Use when you need to validate a JSON object rather than any JSON value.
*
* **Example** (Validating a JSON object)
*
* ```ts import.meta.vitest
* import { Option, Schema } from "effect"
*
* Schema.decodeUnknownOption(Schema.JsonObject)({ key: [1, true, null] }) // => Option.some({ key: [1, true, null] })
* Schema.decodeUnknownOption(Schema.JsonObject)([1, 2, 3]) // => Option.none()
* ```
*
* @see {@link Json} for a schema that also accepts JSON arrays and primitive values
* @stability stable
* @category schemas
* @since 4.0.0
*/
const JsonObject = /*#__PURE__*/ Record(String, Json);
const JsonError = /*#__PURE__*/ Struct({
	message: String,
	name: /*#__PURE__*/ optionalKey(String),
	stack: /*#__PURE__*/ optionalKey(String),
	cause: /*#__PURE__*/ optionalKey(Json)
});
/**
* Schema that accepts any mutable JSON-compatible value. See {@link Json} for
* the immutable variant.
*
* @stability stable
* @category schemas
* @since 4.0.0
*/
const MutableJson = /*#__PURE__*/ make(MutableJson$1);
/**
* Resolves the typed annotations from a schema. The term "resolve" (rather
* than "get") reflects the lookup strategy: if the schema has checks, the
* annotations are taken from the last check; otherwise they are taken from
* the base schema instance.
*
* @stability stable
* @category getters
* @since 4.0.0
*/
function resolveAnnotations(schema) {
	return resolve(schema.ast);
}
/**
* Resolves the context (key-level) annotations from a schema. Context
* annotations are those attached via `annotateKey` and live on the AST's
* `context` rather than on the schema node itself.
*
* @stability stable
* @category getters
* @since 4.0.0
*/
function resolveAnnotationsKey(schema) {
	return schema.ast.context?.annotations;
}
export { AeadKey, AeadKeyFromBytes, AeadKeyFromFormat, Any, ArraySchema as Array, ArrayEnsure, BigDecimal, BigDecimalFromString, BigInt, BigIntFromString, Boolean, BooleanFromBit, BooleanLiterals, ByteSize, ByteSizeFromBigInt, ByteSizeFromNumber, ByteSizeFromString, Cause, CauseReason, Char, Chunk, CipherKey, CipherKeyFromBytes, CipherKeyFromFormat, Class, Cookie, Cookies, Date, DateFromMillis, DateFromString, DateTimeUtc, DateTimeUtcFromDate, DateTimeUtcFromHttpDate, DateTimeUtcFromMillis, DateTimeUtcFromString, DateTimeZoned, DateTimeZonedFromString, Defect, DnsARecord, DnsAaaaRecord, DnsCaaRecord, DnsCnameRecord, DnsMxRecord, DnsNaptrRecord, DnsNsRecord, DnsPtrRecord, DnsRecord, DnsRecordType, DnsSoaRecord, DnsSrvRecord, DnsTlsaRecord, DnsTxtRecord, DomainName, DomainNameFromString, Duration, DurationFromIsoString, DurationFromMillis, DurationFromNanos, DurationFromString, Enum, Error, ErrorInstance, Exit, FalseLiterals, File, Finite, FiniteFromString, FormData, Graph, HashMap, HashSet, Headers, Host, HostFromString, HostPort, HostPortFromString, InetAddress, InetAddressFromString, InetAddressV4, InetAddressV6, Int, IpAddress, IpAddressFromString, IpInterface, IpInterfaceFromString, IpLinkLocalAddress, IpLinkLocalAddressFromString, IpLoopbackAddress, IpLoopbackAddressFromString, IpMulticastAddress, IpMulticastAddressFromString, IpNetwork, IpNetworkFromString, IpUnicastAddress, IpUnicastAddressFromString, IpUnspecifiedAddress, IpUnspecifiedAddressFromString, Ipv4Address, Ipv4AddressFromString, Ipv4BroadcastAddress, Ipv4BroadcastAddressFromString, Ipv4Interface, Ipv4InterfaceFromString, Ipv4Network, Ipv4NetworkFromString, Ipv4PrivateAddress, Ipv4PrivateAddressFromString, Ipv6Address, Ipv6AddressFromString, Ipv6Interface, Ipv6InterfaceFromString, Ipv6Network, Ipv6NetworkFromString, Ipv6UniqueLocalAddress, Ipv6UniqueLocalAddressFromString, Json, JsonFromUrlParamsField, JsonObject, KeyAgreementPrivateKey, KeyAgreementPrivateKeyFromBytes, KeyAgreementPrivateKeyFromFormat, KeyAgreementPublicKey, KeyAgreementPublicKeyFromBytes, KeyAgreementPublicKeyFromFormat, KeyWrapKey, KeyWrapKeyFromBytes, KeyWrapKeyFromFormat, KeyWrapPrivateKey, KeyWrapPrivateKeyFromFormat, KeyWrapPublicKey, KeyWrapPublicKeyFromFormat, LinkHeaderFromString, Literal, Literals, MacAddress, MacAddressFromString, MacBroadcastAddress, MacBroadcastAddressFromString, MacKey, MacKeyFromBytes, MacKeyFromFormat, MacLocallyAdministeredAddress, MacLocallyAdministeredAddressFromString, MacMulticastAddress, MacMulticastAddressFromString, MacUnicastAddress, MacUnicastAddressFromString, MacUniversallyAdministeredAddress, MacUniversallyAdministeredAddressFromString, MutableJson, Natural, Never, NonEmptyArray, NonEmptyString, Null, NullOr, NullishOr, Number, NumberFromString, ObjectKeyword, Opaque, Option, OptionFromNullOr, OptionFromNullishOr, OptionFromOptional, OptionFromOptionalKey, OptionFromOptionalNullOr, OptionFromUndefinedOr, Port, PropertyKey, Rational, RationalFromString, ReadonlyMap, ReadonlySet, Record, RecordFromCookies, RecordFromUrlParams, Redacted, RedactedFromValue, RegExp, Result, RetryAfter, RetryAfterFromString, SchemaError, Schema_exports, ScopedIpv6Literal, ScopedIpv6LiteralFromString, SemVer, SemVerFromString, SemVerRange, SemVerRangeFromString, SignaturePrivateKey, SignaturePrivateKeyFromBytes, SignaturePrivateKeyFromFormat, SignaturePublicKey, SignaturePublicKeyFromBytes, SignaturePublicKeyFromFormat, SocketAddress, StandardSchemaV1FailureResult, String, StringForLiteralAutocomplete, StringFromBase64, StringFromBase64Url, StringFromHex, StringFromUriComponent, Struct, StructWithRest, Symbol, TaggedClass, TaggedError, TaggedStruct, TaggedUnion, TemplateLiteral, TemplateLiteralParser, TimeZone, TimeZoneFromString, TimeZoneNamed, TimeZoneNamedFromString, TimeZoneOffset, Tree, Trim, Trimmed, TrueLiterals, Tuple, TupleWithRest, URL, URLFromString, URLSearchParams, Uint8Array, Uint8ArrayFromBase64, Uint8ArrayFromBase64Url, Uint8ArrayFromHex, Undefined, UndefinedOr, Union, UniqueArray, UniqueSymbol, UnixPathAddress, UnixPathAddressFromString, Unknown, UnknownFromJsonString, UrlParams, Void, annotate, annotateEncoded, annotateKey, asserts, brand, catchDecoding, catchDecodingWithContext, catchEncoding, catchEncodingWithContext, check, declare, declareConstructor, decode, decodeEffect, decodeExit, decodeOption, decodePromise, decodeResult, decodeSync, decodeTo, decodeUnknownEffect, decodeUnknownExit, decodeUnknownOption, decodeUnknownPromise, decodeUnknownResult, decodeUnknownSync, encode, encodeEffect, encodeExit, encodeKeys, encodeOption, encodePromise, encodeResult, encodeSync, encodeTo, encodeUnknownEffect, encodeUnknownExit, encodeUnknownOption, encodeUnknownPromise, encodeUnknownResult, encodeUnknownSync, extendTo, fieldsAssign, flip, fromBrand, fromFormData, fromJsonString, fromURLSearchParams, instanceOf, is, isAscii, isBase64, isBase64Url, isBetween, isBetweenBigDecimal, isBetweenBigInt, isBetweenCodePoints, isBetweenDate, isBetweenLength, isBetweenProperties, isBetweenSize, isCapitalized, isEndingWith, isFinite, isGUID, isGreaterThan, isGreaterThanBigDecimal, isGreaterThanBigInt, isGreaterThanDate, isGreaterThanOrEqualTo, isGreaterThanOrEqualToBigDecimal, isGreaterThanOrEqualToBigInt, isGreaterThanOrEqualToDate, isIncluding, isInt, isInt32, isLessThan, isLessThanBigDecimal, isLessThanBigInt, isLessThanDate, isLessThanOrEqualTo, isLessThanOrEqualToBigDecimal, isLessThanOrEqualToBigInt, isLessThanOrEqualToDate, isLowercased, isMaxCodePoints, isMaxLength, isMaxProperties, isMaxSize, isMinCodePoints, isMinLength, isMinProperties, isMinSize, isMultipleOf, isNonEmpty, isPattern, isPropertyNames, isSchema, isSchemaError, isStartingWith, isStringBigInt, isStringFinite, isStringSymbol, isTrimmed, isULID, isUUID, isUint32, isUncapitalized, isUnique, isUniqueKey, isUppercased, link, linkDecoding, make, makeClassTrusted, makeFilter, makeFilterGroup, makeIsBetween, makeIsGreaterThan, makeIsGreaterThanOrEqualTo, makeIsLessThan, makeIsLessThanOrEqualTo, makeIsMultipleOf, middlewareDecoding, middlewareEncoding, mutable, mutableKey, optional, optionalKey, overrideToCodecIso, overrideToEquivalence, overrideToFormatter, readonlyKey, refine, required, requiredKey, resolveAnnotations, resolveAnnotationsKey, revealBottom, revealCodec, suspend, tag, tagDefaultOmit, toCodecArrayFromSingle, toCodecGoJson, toCodecIso, toCodecJson, toCodecStringTree, toDifferJsonPatch, toEncoded, toEncoderXml, toEquivalence, toFormatter, toIso, toIsoFocus, toIsoSource, toJsonSchemaDocument, toRepresentation, toStandardJSONSchemaV1, toStandardSchemaV1, toTaggedUnion, toType, withArrayLengthConstraints, withConstructorDefault, withDecodingDefault, withDecodingDefaultKey, withDecodingDefaultType, withDecodingDefaultTypeKey };
