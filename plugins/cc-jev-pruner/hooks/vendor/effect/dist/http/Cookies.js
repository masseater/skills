import { Error, TaggedError } from "../Data.js";
import { fromInputUnsafe, isFinite, seconds, toSeconds } from "../Duration.js";
import { dual } from "../Function.js";
import { BaseProto } from "../Inspectable.js";
import { assignProperty } from "../internal/record.js";
import { pipeArguments } from "../Pipeable.js";
import { hasProperty } from "../Predicate.js";
import { fail, getOrThrow, succeed } from "../Result.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/http/Cookies.js
const TypeId = "~effect/http/Cookies";
/**
* Returns `true` when a value is a `Cookies` collection.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isCookies = (u) => hasProperty(u, TypeId);
const CookieTypeId = "~effect/http/Cookies/Cookie";
/**
* Returns `true` when a value is a `Cookie`.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isCookie = (u) => hasProperty(u, CookieTypeId);
const CookieErrorTypeId = "~effect/http/Cookies/CookieError";
/**
* Error reason describing why cookie construction failed, such as invalid name,
* value, domain, path, or infinite max-age.
*
* @stability unstable
* @category errors
* @since 4.0.0
*/
var CookiesErrorReason = class extends Error {};
/**
* Error returned when a cookie name, value, domain, path, or max-age option is invalid.
*
* **Details**
*
* Inspect `reason` to determine the specific validation failure.
*
* @stability unstable
* @category errors
* @since 4.0.0
*/
var CookiesError = class CookiesError extends (/*#__PURE__*/ TaggedError("CookiesError")) {
	/**
	* Creates a cookie error from a reason tag and optional cause.
	*
	* @stability unstable
	* @since 4.0.0
	*/
	static fromReason(reason, cause) {
		return new CookiesError({ reason: new CookiesErrorReason({
			_tag: reason,
			cause
		}) });
	}
	/**
	* Marks this value as a cookie validation error for runtime guards.
	*
	* @stability unstable
	* @since 4.0.0
	*/
	[CookieErrorTypeId] = CookieErrorTypeId;
	/**
	* Uses the concrete cookie error reason as the public message.
	*
	* @stability unstable
	* @since 4.0.0
	*/
	get message() {
		return this.reason._tag;
	}
};
const Proto = {
	[TypeId]: TypeId,
	...BaseProto,
	toJSON() {
		return {
			_id: "effect/Cookies",
			cookies: this.cookies.map((cookie) => cookie.toJSON())
		};
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
const make = (cookies) => {
	const self = Object.create(Proto);
	self.cookies = cookies;
	return self;
};
/**
* Create a Cookies object from an Iterable
*
* **Details**
*
* Cookies are added in order, replacing cookies with the same name, domain and
* path.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const fromIterable = (cookies) => setAllCookie(empty, cookies);
/**
* Create a Cookies object from a set of Set-Cookie headers
*
* **Details**
*
* Cookies with the same name but a different `Domain` or `Path` are all kept.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const fromSetCookie = (headers) => {
	const arrayHeaders = typeof headers === "string" ? [headers] : headers;
	const cookies = [];
	for (const header of arrayHeaders) {
		const cookie = parseSetCookie(header.trim());
		if (cookie) cookies.push(cookie);
	}
	return fromIterable(cookies);
};
const cookieDomain = (cookie) => cookie.options?.domain?.replace(/^\./, "").toLowerCase() || void 0;
function parseSetCookie(header) {
	const parts = header.split(";").map((_) => _.trim()).filter((_) => _ !== "");
	if (parts.length === 0) return;
	const firstEqual = parts[0].indexOf("=");
	if (firstEqual === -1) return;
	const name = parts[0].slice(0, firstEqual).replace(cookieWhitespaceRegExp, "");
	if (!cookieNameRegExp.test(name)) return;
	const valueEncoded = parts[0].slice(firstEqual + 1).replace(cookieWhitespaceRegExp, "");
	const value = tryDecodeURIComponent(valueEncoded);
	if (parts.length === 1) return Object.assign(Object.create(CookieProto), {
		name,
		value,
		valueEncoded
	});
	const options = {};
	for (let i = 1; i < parts.length; i++) {
		const part = parts[i];
		const equalIndex = part.indexOf("=");
		const key = equalIndex === -1 ? part : part.slice(0, equalIndex).trim();
		const value = equalIndex === -1 ? void 0 : part.slice(equalIndex + 1).trim();
		switch (key.toLowerCase()) {
			case "domain": {
				if (value === void 0) break;
				const domain = value.trim().replace(/^\./, "");
				if (domain) options.domain = domain;
				break;
			}
			case "expires": {
				if (value === void 0) break;
				const date = new Date(value);
				if (!isNaN(date.getTime())) options.expires = date;
				break;
			}
			case "max-age":
				if (value === void 0 || !maxAgeRegExp.test(value)) break;
				options.maxAge = seconds(parseInt(value, 10));
				break;
			case "path":
				if (value === void 0) break;
				if (value[0] === "/") options.path = value;
				break;
			case "priority":
				if (value === void 0) break;
				switch (value.toLowerCase()) {
					case "low":
						options.priority = "low";
						break;
					case "medium":
						options.priority = "medium";
						break;
					case "high": options.priority = "high";
				}
				break;
			case "httponly":
				options.httpOnly = true;
				break;
			case "secure":
				options.secure = true;
				break;
			case "partitioned":
				options.partitioned = true;
				break;
			case "samesite":
				if (value === void 0) break;
				switch (value.toLowerCase()) {
					case "lax":
						options.sameSite = "lax";
						break;
					case "strict":
						options.sameSite = "strict";
						break;
					case "none": options.sameSite = "none";
				}
		}
	}
	return Object.assign(Object.create(CookieProto), {
		name,
		value,
		valueEncoded,
		options: Object.keys(options).length > 0 ? options : void 0
	});
}
/**
* An empty Cookies object
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const empty = /*#__PURE__*/ make([]);
const fieldContentRegExp = /^[\u0009\u0020-\u007e\u0080-\u00ff]+$/;
const cookieNameRegExp = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;
const cookieWhitespaceRegExp = /^[\t ]+|[\t ]+$/g;
const maxAgeRegExp = /^-?[0-9]+$/;
const cookieDomainRegExp = /^[\u0009\u0020-\u003a\u003c-\u007e\u0080-\u00ff]+$/;
const cookiePathRegExp = /^[\u0020-\u003a\u003c-\u007e]+$/;
const CookieProto = {
	[CookieTypeId]: CookieTypeId,
	...BaseProto,
	toJSON() {
		return {
			_id: "effect/Cookies/Cookie",
			name: this.name,
			value: this.value,
			options: this.options
		};
	}
};
/**
* Creates a cookie, validating the name, encoded value, domain, path, and finite `maxAge`.
*
* **Details**
*
* Returns a `CookiesError` in the `Result` failure channel when validation fails.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
function makeCookie(name, value, options) {
	const encodedValue = encodeURIComponent(value);
	const error = validateCookie(name, encodedValue, options);
	if (error !== void 0) return fail(error);
	return succeed(Object.assign(Object.create(CookieProto), {
		name,
		value,
		valueEncoded: encodedValue,
		options
	}));
}
function validateCookie(name, encodedValue, options) {
	if (!cookieNameRegExp.test(name)) return CookiesError.fromReason("InvalidCookieName");
	if (encodedValue && !fieldContentRegExp.test(encodedValue)) return CookiesError.fromReason("InvalidCookieValue");
	if (options?.domain !== void 0 && !cookieDomainRegExp.test(options.domain)) return CookiesError.fromReason("InvalidCookieDomain");
	if (options?.path !== void 0 && !cookiePathRegExp.test(options.path)) return CookiesError.fromReason("InvalidCookiePath");
	if (options?.maxAge !== void 0 && !isFinite(fromInputUnsafe(options.maxAge))) return CookiesError.fromReason("CookieInfinityMaxAge");
}
/**
* Create a new cookie, throwing an error if invalid
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const makeCookieUnsafe = (name, value, options) => getOrThrow(makeCookie(name, value, options));
/**
* Adds multiple cookies to a Cookies object, replacing cookies with the same
* name, domain and path
*
* @stability unstable
* @category combinators
* @since 4.0.0
*/
const setAllCookie = /*#__PURE__*/ dual(2, (self, cookies) => {
	const result = self.cookies.slice();
	for (const cookie of cookies) {
		const domain = cookieDomain(cookie);
		const path = cookie.options?.path;
		const index = result.findIndex((existing) => existing.name === cookie.name && existing.options?.path === path && cookieDomain(existing) === domain);
		if (index !== -1) result.splice(index, 1);
		result.push(cookie);
	}
	return make(result);
});
/**
* Serializes a cookie into a string.
*
* **Details**
*
* Adapted from https://github.com/fastify/fastify-cookie under MIT License
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
function serializeCookie(self) {
	const error = validateCookie(self.name, self.valueEncoded, self.options);
	if (error !== void 0) throw error;
	let str = self.name + "=" + self.valueEncoded;
	if (self.options === void 0) return str;
	const options = self.options;
	if (options.maxAge !== void 0) {
		const maxAge = toSeconds(fromInputUnsafe(options.maxAge));
		str += "; Max-Age=" + Math.trunc(maxAge);
	}
	if (options.domain !== void 0 && !options.hostOnly) str += "; Domain=" + options.domain;
	if (options.path !== void 0) str += "; Path=" + options.path;
	if (options.priority !== void 0) switch (options.priority) {
		case "low":
			str += "; Priority=Low";
			break;
		case "medium":
			str += "; Priority=Medium";
			break;
		case "high": str += "; Priority=High";
	}
	if (options.expires !== void 0) str += "; Expires=" + options.expires.toUTCString();
	if (options.httpOnly) str += "; HttpOnly";
	if (options.secure) str += "; Secure";
	if (options.partitioned) str += "; Partitioned";
	if (options.sameSite !== void 0) switch (options.sameSite) {
		case "lax":
			str += "; SameSite=Lax";
			break;
		case "strict":
			str += "; SameSite=Strict";
			break;
		case "none": str += "; SameSite=None";
	}
	return str;
}
/**
* Converts a `Cookies` collection to a record of decoded cookie values keyed by cookie name.
*
* **Details**
*
* Uses the cookie set last for each name.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const toRecord = (self) => {
	const record = {};
	for (const cookie of self.cookies) assignProperty(record, cookie.name, cookie.value);
	return record;
};
/**
* Serializes a `Cookies` collection into an array of `Set-Cookie` header values.
*
* **Details**
*
* Cookies are listed in the order they were last set.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const toSetCookieHeaders = (self) => self.cookies.map(serializeCookie);
const tryDecodeURIComponent = (str) => {
	try {
		return decodeURIComponent(str);
	} catch (_) {
		return str;
	}
};
export { CookiesError, CookiesErrorReason, empty, fromIterable, fromSetCookie, isCookie, isCookies, makeCookie, makeCookieUnsafe, serializeCookie, setAllCookie, toRecord, toSetCookieHeaders };
