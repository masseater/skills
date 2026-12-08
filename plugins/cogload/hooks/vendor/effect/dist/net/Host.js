import { equals, symbol } from "../Equal.js";
import { combine, hash, number, symbol as symbol$1 } from "../Hash.js";
import { BaseProto } from "../Inspectable.js";
import { hasProperty } from "../Predicate.js";
import { fail, isSuccess, map, succeed } from "../Result.js";
import { NetAddressError, formatIp, ipFromString, scopedIpv6LiteralFromString } from "./NetAddress.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/net/Host.js
const TypeId = "~effect/net/Host";
const hostError = (input, message) => fail(new NetAddressError({
	input,
	message
}));
const asciiName = /^[a-z0-9_.-]*$/i;
const nonAscii = /[\u0080-\uffff]/g;
const labelPattern = /^[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?$/;
const numericLabel = /^(?:\d+|0x[0-9a-f]*)$/;
const validateDomainName = (name) => {
	if (name === ".") return void 0;
	const relative = name.endsWith(".") ? name.slice(0, -1) : name;
	if (relative.length === 0) return "domain name must not be empty";
	if (relative.length > 253) return "domain name must be at most 253 characters";
	const labels = relative.split(".");
	for (const label of labels) {
		if (label.length === 0) return "domain name labels must not be empty";
		if (label.length > 63) return "domain name labels must be at most 63 characters";
		if (!labelPattern.test(label)) return "domain name labels must contain only letters, digits, hyphens, or underscores and must not start or end with a hyphen";
	}
	if (numericLabel.test(labels[labels.length - 1])) return "the last domain name label must not be numeric";
};
const toAsciiDomainName = (input) => {
	if (asciiName.test(input)) return input.toLowerCase();
	if (!asciiName.test(input.normalize("NFC").replace(nonAscii, ""))) return void 0;
	try {
		return new URL(`http://${input}`).hostname;
	} catch {
		return;
	}
};
/**
* Returns `true` when a value is a valid, normalized domain name.
*
* @stability experimental
* @category guards
* @since 4.0.0
*/
const isDomainName = (u) => typeof u === "string" && /^[a-z0-9_.-]+$/.test(u) && validateDomainName(u) === void 0;
/**
* Returns `true` when a value is an unresolved host and port.
*
* @stability experimental
* @category guards
* @since 4.0.0
*/
const isHostPort = (u) => hasProperty(u, TypeId);
/**
* Parses and normalizes a domain name.
*
* **Details**
*
* ASCII names are lowercased. Names containing non-ASCII characters are
* converted to their ASCII (`xn--`) form using the WHATWG URL host parser, then
* validated with the same rules as ASCII names. A trailing dot is preserved.
*
* **Example** (Normalizing domain names)
*
* ```ts import.meta.vitest
* import { Result } from "effect"
* import { Host } from "effect/net"
*
* Result.getOrThrow(Host.domainNameFromString("Example.COM")) // => "example.com"
* Result.getOrThrow(Host.domainNameFromString("bücher.example")) // => "xn--bcher-kva.example"
* Result.isFailure(Host.domainNameFromString("1.2.3.4")) // => true
* ```
*
* @stability experimental
* @category decoding
* @since 4.0.0
*/
const domainNameFromString = (input) => {
	const name = toAsciiDomainName(input);
	if (name === void 0) return hostError(input, "invalid domain name");
	const error = validateDomainName(name);
	return error === void 0 ? succeed(name) : hostError(input, error);
};
/**
* Parses a host as a numeric IP address, a scoped IPv6 literal, or a domain
* name, in that order.
*
* **Example** (Parsing hosts)
*
* ```ts import.meta.vitest
* import { Result } from "effect"
* import { Host, NetAddress } from "effect/net"
*
* NetAddress.isIpAddress(Result.getOrThrow(Host.hostFromString("10.0.0.5"))) // => true
* Result.getOrThrow(Host.hostFromString("fe80::1%eth0")) // => "fe80::1%eth0"
* Result.getOrThrow(Host.hostFromString("DB.internal")) // => "db.internal"
* ```
*
* @stability experimental
* @category decoding
* @since 4.0.0
*/
const hostFromString = (input) => {
	if (input.includes("%")) return scopedIpv6LiteralFromString(input);
	if (input.includes(":")) return ipFromString(input);
	if (/^[\d.]+$/.test(input)) {
		const address = ipFromString(input);
		if (isSuccess(address)) return address;
	}
	return domainNameFromString(input);
};
/**
* Formats a host without brackets.
*
* @stability experimental
* @category encoding
* @since 4.0.0
*/
const formatHost = (self) => typeof self === "string" ? self : formatIp(self);
const HostPortProto = {
	...BaseProto,
	_tag: "HostPort",
	[TypeId]: TypeId,
	[symbol](that) {
		return isHostPort(that) && this.port === that.port && equals(this.host, that.host);
	},
	[symbol$1]() {
		return combine(hash(this.host), number(this.port));
	},
	toString() {
		return formatHostPort(this);
	},
	toJSON() {
		return this.toString();
	}
};
const isPort = (port) => Number.isInteger(port) && port >= 0 && port <= 65535;
const makeHostPort = (host, port) => {
	const self = Object.create(HostPortProto);
	self.host = host;
	self.port = port;
	return Object.freeze(self);
};
/**
* Parses `host:port`, `[IPv6]:port`, or `[IPv6%zone]:port`.
*
* **Details**
*
* IPv6 hosts must be bracketed and other hosts must not be. The port is
* required and must be an unpadded decimal integer from 0 through 65535. A
* zone follows the `%` directly; the percent-encoded `%25` separator of RFC
* 6874 URLs is not decoded, because `[fe80::1%253]:80` would be ambiguous.
*
* **Example** (Parsing host and port strings)
*
* ```ts import.meta.vitest
* import { Result } from "effect"
* import { Host } from "effect/net"
*
* const endpoint = Result.getOrThrow(Host.hostPortFromString("DB.internal:5432"))
* endpoint.host // => "db.internal"
* endpoint.port // => 5432
* Host.formatHostPort(Result.getOrThrow(Host.hostPortFromString("[::1]:80"))) // => "[::1]:80"
* ```
*
* @see {@link formatHostPort} for the inverse operation
* @stability experimental
* @category decoding
* @since 4.0.0
*/
const hostPortFromString = (input) => {
	let hostText;
	let portText;
	if (input.startsWith("[")) {
		const end = input.indexOf("]");
		if (end === -1 || input[end + 1] !== ":") return hostError(input, "expected [IPv6]:port");
		hostText = input.slice(1, end);
		portText = input.slice(end + 2);
		if (!hostText.includes(":")) return hostError(input, "only IPv6 addresses use brackets");
	} else {
		const separator = input.lastIndexOf(":");
		if (separator === -1) return hostError(input, "expected host:port");
		if (input.indexOf(":") !== separator) return hostError(input, "IPv6 addresses must be bracketed");
		hostText = input.slice(0, separator);
		portText = input.slice(separator + 1);
	}
	if (!/^(0|[1-9]\d*)$/.test(portText)) return hostError(input, "port must be an unpadded decimal integer");
	const port = Number(portText);
	if (!isPort(port)) return hostError(input, "port must be an integer from 0 through 65535");
	return map(hostFromString(hostText), (host) => makeHostPort(host, port));
};
/**
* Formats a host and port, bracketing IPv6 hosts.
*
* @see {@link hostPortFromString} for the inverse operation
* @stability experimental
* @category encoding
* @since 4.0.0
*/
const formatHostPort = (self) => {
	const host = formatHost(self.host);
	return host.includes(":") ? `[${host}]:${self.port}` : `${host}:${self.port}`;
};
export { domainNameFromString, formatHost, formatHostPort, hostFromString, hostPortFromString, isDomainName, isHostPort };
