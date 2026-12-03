import { equals, symbol } from "../Equal.js";
import { combine, hash, number, symbol as symbol$1 } from "../Hash.js";
import { BaseProto } from "../Inspectable.js";
import { hasProperty } from "../Predicate.js";
import { fail, flatMap, succeed } from "../Result.js";
import { fromString as fromString$1, ipv4FromString as ipv4FromString$1, ipv6FromString as ipv6FromString$1, make as make$1 } from "./IpInterface.js";
import { NetAddressError, formatIp, ipv4ToOctets, ipv6ToOctets, isIpv4Address, isIpv6Address } from "./NetAddress.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/net/IpNetwork.js
/**
* Pure, canonical IPv4 and IPv6 network prefixes using CIDR notation.
*
* @stability unstable
* @since 4.0.0
*/
const TypeId = "~effect/net/IpNetwork";
/**
* Returns `true` when a value is an IPv4 network prefix.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpv4Network = (u) => isIpNetwork(u) && isIpv4Address(u.address);
/**
* Returns `true` when a value is an IPv6 network prefix.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpv6Network = (u) => isIpNetwork(u) && isIpv6Address(u.address);
/**
* Returns `true` when a value is an IPv4 or IPv6 network prefix.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpNetwork = (u) => hasProperty(u, TypeId);
const IpNetworkProto = {
	...BaseProto,
	_tag: "IpNetwork",
	[TypeId]: TypeId,
	[symbol](that) {
		return isIpNetwork(that) && this.prefixLength === that.prefixLength && equals(this.address, that.address);
	},
	[symbol$1]() {
		return combine(hash(this.address), number(this.prefixLength));
	},
	toString() {
		return format(this);
	},
	toJSON() {
		return this.toString();
	}
};
const fromInterfaceValue = (value) => {
	const self = Object.assign(Object.create(IpNetworkProto), {
		address: value.address,
		prefixLength: value.prefixLength
	});
	return Object.freeze(self);
};
const toBytes = (address) => isIpv4Address(address) ? ipv4ToOctets(address) : ipv6ToOctets(address);
const maskBytes = (bytes, prefixLength) => {
	const wholeBytes = Math.floor(prefixLength / 8);
	const partialBits = prefixLength % 8;
	return bytes.map((byte, index) => {
		if (index < wholeBytes) return byte;
		if (index === wholeBytes && partialBits !== 0) return byte & (255 << 8 - partialBits & 255);
		return 0;
	});
};
/**
* Creates a network prefix when the address has no host bits set.
*
* **Gotchas**
*
* Use {@link fromAddress} when a host address should be truncated to its containing network.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const make = (address, prefixLength) => {
	return flatMap(make$1(address, prefixLength), (value) => {
		const bytes = toBytes(address);
		const masked = maskBytes(bytes, prefixLength);
		if (bytes.some((byte, index) => byte !== masked[index])) return fail(new NetAddressError({
			input: address,
			message: "address has non-zero host bits"
		}));
		return succeed(fromInterfaceValue(value));
	});
};
/**
* Parses a strict IPv4 network prefix in CIDR notation.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipv4FromString = (input) => {
	return flatMap(ipv4FromString$1(input, { prefix: "required" }), (value) => make(value.address, value.prefixLength));
};
/**
* Parses a strict IPv6 network prefix in CIDR notation.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipv6FromString = (input) => {
	return flatMap(ipv6FromString$1(input, { prefix: "required" }), (value) => make(value.address, value.prefixLength));
};
/**
* Parses a strict IPv4 or IPv6 network prefix in CIDR notation.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const fromString = (input) => {
	return flatMap(fromString$1(input, { prefix: "required" }), (value) => make(value.address, value.prefixLength));
};
/**
* Formats a network prefix using canonical address text and its decimal prefix length.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const format = (self) => `${formatIp(self.address)}/${self.prefixLength}`;
export { format, fromString, ipv4FromString, ipv6FromString, isIpNetwork, isIpv4Network, isIpv6Network, make };
