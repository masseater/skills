import { Equivalence } from "../Bytes.js";
import { TaggedError } from "../Data.js";
import { equals, symbol } from "../Equal.js";
import { array, combine, hash, number, optimize, string, symbol as symbol$1 } from "../Hash.js";
import { BaseProto } from "../Inspectable.js";
import { hasProperty } from "../Predicate.js";
import { fail, flatMap, isFailure, isSuccess, map, succeed } from "../Result.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/net/NetAddress.js
const TypeId = "~effect/net/NetAddress";
const ipv4Value = (self) => self.value;
const ipv6Words = (self) => self;
const getMacBytes = (self) => self.bytes;
/**
* A checked network-address operation failure retaining the address or supplied input.
*
* **Details**
*
* Address-based operations retain the address value. Parsing and numeric
* construction retain the supplied string or array. Composed operations forward
* errors from the failing operation unchanged. Failures from external operations
* retain the original exception in `cause` when available.
*
* @stability unstable
* @category errors
* @since 4.0.0
*/
var NetAddressError = class extends (/*#__PURE__*/ TaggedError("NetAddressError")) {};
const isAddress = (u) => hasProperty(u, TypeId);
/**
* Returns `true` when a value is an IPv4 address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpv4Address = (u) => isAddress(u) && u._tag === "Ipv4Address";
/**
* Returns `true` when a value is an IPv6 address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpv6Address = (u) => isAddress(u) && u._tag === "Ipv6Address";
/**
* Returns `true` when a value is an IPv4 or IPv6 address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpAddress = (u) => isIpv4Address(u) || isIpv6Address(u);
/**
* Returns the bit width of an IP address.
*
* @stability unstable
* @category getters
* @since 4.0.0
*/
const width = (address) => isIpv4Address(address) ? 32 : 128;
/**
* Returns `true` when a value is a MAC address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isMacAddress = (u) => isAddress(u) && u._tag === "MacAddress";
/**
* Returns `true` when a value is a resolved IPv4 internet address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isInetAddressV4 = (u) => isAddress(u) && u._tag === "InetAddressV4";
/**
* Returns `true` when a value is a resolved IPv6 internet address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isInetAddressV6 = (u) => isAddress(u) && u._tag === "InetAddressV6";
/**
* Returns `true` when a value is a resolved internet address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isInetAddress = (u) => isInetAddressV4(u) || isInetAddressV6(u);
/**
* Returns `true` when a value is a Unix-domain filesystem address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isUnixPathAddress = (u) => isAddress(u) && u._tag === "UnixPathAddress";
/**
* Returns `true` when a value is a portable concrete socket address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isSocketAddress = (u) => isInetAddress(u) || isUnixPathAddress(u);
const Ipv4Proto = {
	...BaseProto,
	_tag: "Ipv4Address",
	[TypeId]: TypeId,
	[symbol](that) {
		return isIpv4Address(that) && ipv4Value(this) === ipv4Value(that);
	},
	[symbol$1]() {
		return optimize(combine(ipv4HashSeed, ipv4Value(this) | 0));
	},
	toString() {
		return formatIp(this);
	},
	toJSON() {
		return this.toString();
	}
};
const Ipv6Proto = {
	...BaseProto,
	_tag: "Ipv6Address",
	[TypeId]: TypeId,
	[symbol](that) {
		if (!isIpv6Address(that)) return false;
		const self = ipv6Words(this);
		const other = ipv6Words(that);
		return self.w0 === other.w0 && self.w1 === other.w1 && self.w2 === other.w2 && self.w3 === other.w3;
	},
	[symbol$1]() {
		const self = ipv6Words(this);
		let h = combine(ipv6HashSeed, self.w0 | 0);
		h = combine(h, self.w1 | 0);
		h = combine(h, self.w2 | 0);
		return optimize(combine(h, self.w3 | 0));
	},
	toString() {
		return formatIp(this);
	},
	toJSON() {
		return this.toString();
	}
};
const MacProto = {
	...BaseProto,
	_tag: "MacAddress",
	[TypeId]: TypeId,
	[symbol](that) {
		return isMacAddress(that) && Equivalence(getMacBytes(this), getMacBytes(that));
	},
	[symbol$1]() {
		return combine(macHashSeed, array(getMacBytes(this)));
	},
	toString() {
		return formatMacAddress(this);
	},
	toJSON() {
		return this.toString();
	}
};
const ipv4HashSeed = /*#__PURE__*/ string("Ipv4Address");
const ipv6HashSeed = /*#__PURE__*/ string("Ipv6Address");
const macHashSeed = /*#__PURE__*/ string("MacAddress");
const makeIpv4 = (value) => {
	const self = Object.create(Ipv4Proto);
	self.value = value >>> 0;
	return Object.freeze(self);
};
const makeIpv6 = (w0, w1, w2, w3) => {
	const self = Object.create(Ipv6Proto);
	self.w0 = w0 >>> 0;
	self.w1 = w1 >>> 0;
	self.w2 = w2 >>> 0;
	self.w3 = w3 >>> 0;
	return Object.freeze(self);
};
const packOctets = (a, b, c, d) => (a << 24 | b << 16 | c << 8 | d) >>> 0;
const wordToOctets = (word) => [
	word >>> 24,
	word >>> 16 & 255,
	word >>> 8 & 255,
	word & 255
];
const makeMac = (bytes) => {
	const self = Object.assign(Object.create(MacProto), { bytes: new Uint8Array(bytes) });
	return Object.freeze(self);
};
const addressError = (input, message) => fail(new NetAddressError({
	input,
	message
}));
const allIntegersInRange = (values, max) => {
	for (let i = 0; i < values.length; i++) {
		const n = values[i];
		if (!Number.isInteger(n) || n < 0 || n > max) return false;
	}
	return true;
};
/**
* Creates an IPv4 address from four checked octets.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const ipv4FromOctets = (octets) => {
	if (!allIntegersInRange(octets, 255)) return addressError(octets, "octets must be integers from 0 through 255");
	return succeed(makeIpv4(packOctets(octets[0], octets[1], octets[2], octets[3])));
};
/**
* Creates an IPv6 address from eight checked 16-bit segments.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const ipv6FromSegments = (segments) => {
	if (!allIntegersInRange(segments, 65535)) return addressError(segments, "segments must be integers from 0 through 65535");
	return succeed(makeIpv6(segments[0] * 65536 + segments[1], segments[2] * 65536 + segments[3], segments[4] * 65536 + segments[5], segments[6] * 65536 + segments[7]));
};
/**
* Parses a colon-separated MAC address containing six two-digit hexadecimal octets.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const macAddressFromString = (input) => {
	if (!/^(?:[0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$/.test(input)) return addressError(input, "expected six two-digit hexadecimal octets separated by colons");
	return succeed(makeMac(new Uint8Array(input.split(":").map((part) => Number.parseInt(part, 16)))));
};
/**
* Parses a strict dotted-decimal IPv4 address.
*
* **Details**
*
* Multi-digit octets with a leading zero are rejected to avoid octal ambiguity.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipv4FromString = (input) => {
	const parts = input.split(".");
	if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return addressError(input, "expected exactly four decimal octets");
	if (parts.some((part) => part.length > 1 && part[0] === "0")) return addressError(input, "leading zeroes are not allowed");
	const octets = parts.map(Number);
	if (octets.some((part) => part > 255)) return addressError(input, "octets must be at most 255");
	return ipv4FromOctets([
		octets[0],
		octets[1],
		octets[2],
		octets[3]
	]);
};
const parseIpv6Segments = (input) => {
	if (input.includes("[") || input.includes("]") || input.includes("%")) return addressError(input, "brackets and zone identifiers are not valid in a bare IPv6 address");
	const halves = input.split("::");
	if (halves.length > 2) return addressError(input, "only one compression marker is allowed");
	const head = halves[0] === "" ? [] : halves[0].split(":");
	const tail = halves.length === 2 && halves[1] !== "" ? halves[1].split(":") : [];
	if (head.some((part) => part === "") || tail.some((part) => part === "")) return addressError(input, "empty segments are only valid in the compression marker");
	const trailing = tail.length > 0 ? tail[tail.length - 1] : head.length > 0 ? head[head.length - 1] : "";
	let embedded;
	if (trailing.includes(".")) {
		if (halves.length === 2 && tail.length === 0) return addressError(input, "embedded IPv4 syntax must be trailing");
		const parsed = map(ipv4FromString(trailing), (address) => {
			const value = ipv4Value(address);
			return [value >>> 16, value & 65535];
		});
		if (isFailure(parsed)) return parsed;
		embedded = parsed.success;
		if (tail.length > 0) tail.pop();
		else head.pop();
	}
	const explicit = head.length + tail.length + (embedded ? 2 : 0);
	if (halves.length === 1 ? explicit !== 8 : explicit >= 8) return addressError(input, halves.length === 1 ? "expected eight segments" : "compression must replace at least one segment");
	const parse = (part) => /^[0-9a-fA-F]{1,4}$/.test(part) ? Number.parseInt(part, 16) : void 0;
	const parsedHead = head.map(parse);
	const parsedTail = tail.map(parse);
	if (parsedHead.some((part) => part === void 0) || parsedTail.some((part) => part === void 0)) return addressError(input, "segments must contain one through four hexadecimal digits");
	return succeed([
		...parsedHead,
		...Array(8 - explicit).fill(0),
		...parsedTail,
		...embedded ?? []
	]);
};
/**
* Parses an IPv6 address with optional compression and trailing embedded IPv4.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipv6FromString = (input) => {
	return flatMap(parseIpv6Segments(input), (segments) => ipv6FromSegments(segments));
};
/**
* Parses a bare numeric IPv4 or IPv6 address.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipFromString = (input) => {
	return input.includes(":") ? ipv6FromString(input) : ipv4FromString(input);
};
/**
* Returns `true` when a value is a canonical scoped IPv6 literal.
*
* @stability experimental
* @category guards
* @since 4.0.0
*/
const isScopedIpv6Literal = (u) => {
	if (typeof u !== "string" || !u.includes("%")) return false;
	const result = scopedIpv6LiteralFromString(u);
	return isSuccess(result) && result.success === u;
};
/**
* Parses an IPv6 literal with a numeric or named zone, such as `fe80::1%eth0`.
*
* @stability experimental
* @category decoding
* @since 4.0.0
*/
const scopedIpv6LiteralFromString = (input) => {
	const separator = input.indexOf("%");
	if (separator === -1) return addressError(input, "expected an IPv6 zone");
	let zone = input.slice(separator + 1);
	if (zone.length === 0 || /[%[\]/\s\p{Cc}]/u.test(zone)) return addressError(input, "invalid IPv6 scope identifier");
	if (/^\d+$/.test(zone)) {
		const scopeId = Number(zone);
		if (scopeId > 0xffffffff) return addressError(input, "scope identifier must be an unsigned 32-bit integer");
		zone = String(scopeId);
	}
	return map(ipv6FromString(input.slice(0, separator)), (address) => `${formatIp(address)}%${zone}`);
};
/**
* Returns the four numeric octets of an IPv4 address in a fresh tuple.
*
* @stability unstable
* @category getters
* @since 4.0.0
*/
const ipv4ToOctets = (self) => wordToOctets(ipv4Value(self));
/**
* Returns the eight numeric segments of an IPv6 address in a fresh tuple.
*
* @stability unstable
* @category getters
* @since 4.0.0
*/
const ipv6ToSegments = (self) => {
	const { w0, w1, w2, w3 } = ipv6Words(self);
	return [
		w0 >>> 16,
		w0 & 65535,
		w1 >>> 16,
		w1 & 65535,
		w2 >>> 16,
		w2 & 65535,
		w3 >>> 16,
		w3 & 65535
	];
};
/**
* Returns the sixteen numeric octets of an IPv6 address in a fresh array.
*
* @stability unstable
* @category getters
* @since 4.0.0
*/
const ipv6ToOctets = (self) => {
	const { w0, w1, w2, w3 } = ipv6Words(self);
	return [
		...wordToOctets(w0),
		...wordToOctets(w1),
		...wordToOctets(w2),
		...wordToOctets(w3)
	];
};
/**
* Formats a MAC address as six lowercase hexadecimal octets separated by colons.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const formatMacAddress = (self) => Array.from(getMacBytes(self), (byte) => byte.toString(16).padStart(2, "0")).join(":");
/**
* Returns `true` when the MAC address is the all-ones broadcast address.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isMacBroadcast = (self) => getMacBytes(self).every((byte) => byte === 255);
/**
* Returns `true` when the MAC address has the IEEE group-address bit set.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isMacMulticast = (self) => (getMacBytes(self)[0] & 1) !== 0;
/**
* Returns `true` when the MAC address has the IEEE group-address bit clear.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isMacUnicast = (self) => (getMacBytes(self)[0] & 1) === 0;
/**
* Returns `true` when the MAC address has the IEEE local-administration bit set.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isMacLocallyAdministered = (self) => (getMacBytes(self)[0] & 2) !== 0;
/**
* Returns `true` when the MAC address has the IEEE local-administration bit clear.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isMacUniversallyAdministered = (self) => (getMacBytes(self)[0] & 2) === 0;
/**
* Formats an IP address in canonical numeric form.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const formatIp = (self) => {
	if (isIpv4Address(self)) return ipv4ToOctets(self).join(".");
	const segments = ipv6ToSegments(self);
	if (isIpv4Mapped(self)) return `::ffff:${segments[6] >> 8}.${segments[6] & 255}.${segments[7] >> 8}.${segments[7] & 255}`;
	let bestStart = -1;
	let bestLength = 0;
	let start = -1;
	for (let index = 0; index <= 8; index++) if (index < 8 && segments[index] === 0) {
		if (start === -1) start = index;
	} else if (start !== -1) {
		if (index - start > bestLength) {
			bestStart = start;
			bestLength = index - start;
		}
		start = -1;
	}
	if (bestLength < 2) return segments.map((segment) => segment.toString(16)).join(":");
	return `${segments.slice(0, bestStart).map((segment) => segment.toString(16)).join(":")}::${segments.slice(bestStart + bestLength).map((segment) => segment.toString(16)).join(":")}`;
};
/**
* Returns `true` for the all-zero address of either IP version.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isUnspecified = (self) => {
	if (isIpv4Address(self)) return ipv4Value(self) === 0;
	const { w0, w1, w2, w3 } = ipv6Words(self);
	return w0 === 0 && w1 === 0 && w2 === 0 && w3 === 0;
};
/**
* Returns `true` for IPv4 `127.0.0.0/8` or IPv6 `::1`.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isLoopback = (self) => {
	if (isIpv4Address(self)) return ipv4Value(self) >>> 24 === 127;
	const { w0, w1, w2, w3 } = ipv6Words(self);
	return w0 === 0 && w1 === 0 && w2 === 0 && w3 === 1;
};
/**
* Returns `true` for IPv4 `224.0.0.0/4`, IPv6 `ff00::/8`, or a MAC address with
* the IEEE group bit set, refining the value while preserving its address type.
*
* **Details**
*
* The MAC all-ones broadcast address has the group bit set and is multicast;
* the IPv4 limited broadcast address `255.255.255.255` is not. Use
* {@link isMacBroadcast} or {@link isBroadcast} to distinguish broadcast.
*
* **Example** (Classifying IP and MAC group addresses)
*
* ```ts import.meta.vitest
* import { assert } from "@effect/vitest"
* import { NetAddress } from "effect/net"
*
* const ip = NetAddress.ipFromStringUnsafe("239.255.0.1")
* const mac = NetAddress.macAddressFromStringUnsafe("ff:ff:ff:ff:ff:ff")
*
* assert.isTrue(NetAddress.isMulticast(ip))
* assert.isTrue(NetAddress.isMulticast(mac))
* assert.isTrue(NetAddress.isBroadcast(mac))
* assert.isFalse(NetAddress.isMulticast(NetAddress.ipv4Broadcast))
* ```
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isMulticast = (self) => {
	if (isMacAddress(self)) return isMacMulticast(self);
	if (isIpv4Address(self)) return ipv4Value(self) >>> 28 === 14;
	return ipv6Words(self).w0 >>> 24 === 255;
};
/**
* Returns `true` for the IPv4 limited broadcast address `255.255.255.255` or
* the MAC all-ones broadcast address.
*
* **Details**
*
* MAC broadcast is also multicast because its IEEE group bit is set. IPv4
* limited broadcast is not multicast. Directed IPv4 broadcast cannot be
* determined without a network prefix and is not classified here.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isBroadcast = (self) => isMacAddress(self) ? isMacBroadcast(self) : ipv4Value(self) === 0xffffffff;
/**
* Returns `true` when an address is syntactically unicast.
*
* **Details**
*
* IP addresses exclude multicast, unspecified, and IPv4 limited broadcast.
* This does not exclude reserved ranges, prefix-relative directed broadcast,
* or addresses that are unusable or unreachable in a particular deployment.
* MAC addresses are unicast when their IEEE individual/group bit is clear.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isUnicast = (self) => {
	if (isMacAddress(self)) return isMacUnicast(self);
	return !isMulticast(self) && !isUnspecified(self) && (!isIpv4Address(self) || !isBroadcast(self));
};
/**
* Returns `true` for IPv4 `169.254.0.0/16` or IPv6 `fe80::/10`.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isLinkLocal = (self) => {
	if (isIpv4Address(self)) return ipv4Value(self) >>> 16 === 43518;
	return (ipv6Words(self).w0 >>> 16 & 65472) === 65152;
};
/**
* Returns `true` for IPv4 private-use ranges defined by RFC 1918.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isPrivate = (self) => {
	const value = ipv4Value(self);
	return value >>> 24 === 10 || (value >>> 16 & 65520) === 44048 || value >>> 16 === 49320;
};
/**
* Returns `true` for IPv6 unique-local addresses in `fc00::/7`.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isUniqueLocal = (self) => (ipv6Words(self).w0 >>> 24 & 254) === 252;
/**
* Returns `true` when an IPv6 address is in the `::ffff:0:0/96` mapped range.
*
* @stability unstable
* @category predicates
* @since 4.0.0
*/
const isIpv4Mapped = (self) => {
	const { w0, w1, w2 } = ipv6Words(self);
	return w0 === 0 && w1 === 0 && w2 === 65535;
};
const InetV4Proto = {
	...BaseProto,
	_tag: "InetAddressV4",
	[TypeId]: TypeId,
	[symbol](that) {
		return isInetAddressV4(that) && this.port === that.port && equals(this.address, that.address);
	},
	[symbol$1]() {
		return combine(hash(this.address), number(this.port));
	},
	toString() {
		return formatInet(this);
	},
	toJSON() {
		return this.toString();
	}
};
const InetV6Proto = {
	...BaseProto,
	_tag: "InetAddressV6",
	[TypeId]: TypeId,
	[symbol](that) {
		return isInetAddressV6(that) && this.port === that.port && this.scopeId === that.scopeId && equals(this.address, that.address);
	},
	[symbol$1]() {
		return combine(combine(hash(this.address), number(this.port)), number(this.scopeId));
	},
	toString() {
		return formatInet(this);
	},
	toJSON() {
		return this.toString();
	}
};
const checkPort = (port) => Number.isInteger(port) && port >= 0 && port <= 65535;
/**
* Creates a checked IPv4 internet address.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const inetAddressV4 = (address, port) => {
	if (!checkPort(port)) return addressError(address, "port must be an integer from 0 through 65535");
	const self = Object.create(InetV4Proto);
	self.address = address;
	self.port = port;
	return succeed(Object.freeze(self));
};
/**
* Creates a checked IPv6 internet address with an optional scope identifier.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const inetAddressV6 = (address, port, options) => {
	if (!checkPort(port)) return addressError(address, "port must be an integer from 0 through 65535");
	const scopeId = options?.scopeId ?? 0;
	if (!Number.isInteger(scopeId) || scopeId < 0 || scopeId > 0xffffffff) return addressError(address, "scopeId must be an unsigned 32-bit integer");
	const self = Object.create(InetV6Proto);
	self.address = address;
	self.port = port;
	self.scopeId = scopeId;
	return succeed(Object.freeze(self));
};
/**
* Parses `IPv4:port` or `[IPv6]:port` without DNS resolution.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const inetAddressFromString = (input) => {
	let host;
	let portText;
	let scopeId = 0;
	const bracketed = input.startsWith("[");
	if (bracketed) {
		const end = input.indexOf("]");
		if (end < 0 || input[end + 1] !== ":" || input.indexOf("]", end + 1) !== -1) return addressError(input, "expected [IPv6]:port");
		host = input.slice(1, end);
		portText = input.slice(end + 2);
		const scopeSeparator = host.indexOf("%");
		if (scopeSeparator !== -1) {
			const scopeText = host.slice(scopeSeparator + 1);
			if (host.indexOf("%", scopeSeparator + 1) !== -1 || !/^\d+$/.test(scopeText)) return addressError(input, "scope identifier must be decimal");
			scopeId = Number(scopeText);
			if (!Number.isInteger(scopeId) || scopeId > 0xffffffff) return addressError(input, "scope identifier must be an unsigned 32-bit integer");
			host = host.slice(0, scopeSeparator);
		}
	} else {
		const separator = input.lastIndexOf(":");
		if (separator < 0) return addressError(input, "expected host:port or [IPv6]:port");
		if (input.indexOf(":") !== separator) return addressError(input, "IPv6 addresses must be bracketed");
		host = input.slice(0, separator);
		portText = input.slice(separator + 1);
	}
	if (!/^(0|[1-9]\d*)$/.test(portText)) return addressError(input, "port must be an unpadded decimal integer");
	return flatMap(ipFromString(host), (address) => {
		if (bracketed !== isIpv6Address(address)) return addressError(input, "only IPv6 addresses use brackets");
		return isIpv6Address(address) ? inetAddressV6(address, Number(portText), { scopeId }) : inetAddressV4(address, Number(portText));
	});
};
/**
* Formats the numeric host of an internet address without brackets or a port,
* preserving a nonzero IPv6 scope ID as a `%` suffix.
*
* **When to use**
*
* Use when the host and port are represented separately.
*
* @see {@link formatInet} for a complete socket address
* @see {@link formatUrlHost} for a bracketed URL authority host
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const formatHost = (self) => formatIp(self.address) + (isInetAddressV6(self) && self.scopeId !== 0 ? `%${self.scopeId}` : "");
/**
* Formats a resolved internet address, bracketing IPv6 around its port.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const formatInet = (self) => {
	const host = formatHost(self);
	return isInetAddressV4(self) ? `${host}:${self.port}` : `[${host}]:${self.port}`;
};
const UnixPathProto = {
	...BaseProto,
	_tag: "UnixPathAddress",
	[TypeId]: TypeId,
	[symbol](that) {
		return isUnixPathAddress(that) && this.path === that.path;
	},
	[symbol$1]() {
		return combine(string("UnixPathAddress"), string(this.path));
	},
	toString() {
		return this.path;
	},
	toJSON() {
		return this.toString();
	}
};
/**
* Creates a Unix-domain filesystem address without normalizing its opaque path.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const unixPathAddress = (path) => {
	const self = Object.create(UnixPathProto);
	self.path = path;
	return Object.freeze(self);
};
export { NetAddressError, formatHost, formatInet, formatIp, formatMacAddress, inetAddressFromString, inetAddressV4, inetAddressV6, ipFromString, ipv4FromOctets, ipv4FromString, ipv4ToOctets, ipv6FromSegments, ipv6FromString, ipv6ToOctets, ipv6ToSegments, isBroadcast, isInetAddress, isInetAddressV4, isInetAddressV6, isIpAddress, isIpv4Address, isIpv4Mapped, isIpv6Address, isLinkLocal, isLoopback, isMacAddress, isMacBroadcast, isMacLocallyAdministered, isMacMulticast, isMacUnicast, isMacUniversallyAdministered, isMulticast, isPrivate, isScopedIpv6Literal, isSocketAddress, isUnicast, isUniqueLocal, isUnixPathAddress, isUnspecified, macAddressFromString, scopedIpv6LiteralFromString, unixPathAddress, width };
