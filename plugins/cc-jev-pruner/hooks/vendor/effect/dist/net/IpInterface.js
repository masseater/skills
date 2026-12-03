import { equals, symbol } from "../Equal.js";
import { combine, hash, number, symbol as symbol$1 } from "../Hash.js";
import { BaseProto } from "../Inspectable.js";
import { hasProperty } from "../Predicate.js";
import { fail, flatMap, succeed } from "../Result.js";
import { NetAddressError, formatIp, ipFromString, ipv4FromString as ipv4FromString$1, ipv6FromString as ipv6FromString$1, isIpv4Address, isIpv6Address, width } from "./NetAddress.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/net/IpInterface.js
/**
* IPv4 and IPv6 interface addresses that preserve host bits alongside a prefix length.
*
* @stability unstable
* @since 4.0.0
*/
const TypeId = "~effect/net/IpInterface";
/**
* Returns `true` when a value is an IPv4 interface address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpv4Interface = (u) => isIpInterface(u) && isIpv4Address(u.address);
/**
* Returns `true` when a value is an IPv6 interface address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpv6Interface = (u) => isIpInterface(u) && isIpv6Address(u.address);
/**
* Returns `true` when a value is an IP interface address.
*
* @stability unstable
* @category guards
* @since 4.0.0
*/
const isIpInterface = (u) => hasProperty(u, TypeId);
const IpInterfaceProto = {
	...BaseProto,
	_tag: "IpInterface",
	[TypeId]: TypeId,
	[symbol](that) {
		return isIpInterface(that) && this.prefixLength === that.prefixLength && equals(this.address, that.address);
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
const interfaceError = (input, message) => fail(new NetAddressError({
	input,
	message
}));
/**
* Creates an interface address while preserving all address bits.
*
* @stability unstable
* @category constructors
* @since 4.0.0
*/
const make = (address, prefixLength) => {
	const max = width(address);
	if (!Number.isInteger(prefixLength) || prefixLength < 0 || prefixLength > max) return interfaceError(address, `prefix length must be an integer from 0 through ${max}`);
	const self = Object.assign(Object.create(IpInterfaceProto), {
		address,
		prefixLength
	});
	return succeed(Object.freeze(self));
};
const parseAddressWithPrefix = (input, options) => {
	const slash = input.indexOf("/");
	if (slash === -1 && options?.prefix !== "required") return succeed({
		address: input,
		prefixLength: void 0
	});
	if (slash <= 0 || slash !== input.lastIndexOf("/") || slash === input.length - 1) return interfaceError(input, "expected an address and prefix length separated by one slash");
	const prefix = input.slice(slash + 1);
	if (!/^(0|[1-9][0-9]*)$/.test(prefix)) return interfaceError(input, "prefix length must be an unpadded ASCII decimal integer");
	return succeed({
		address: input.slice(0, slash),
		prefixLength: Number(prefix)
	});
};
/**
* Parses an IPv4 interface address while preserving host bits.
*
* **Details**
*
* A missing prefix defaults to 32. Use `prefix: "required"` to require one.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipv4FromString = (input, options) => flatMap(parseAddressWithPrefix(input, options), (parts) => flatMap(ipv4FromString$1(parts.address), (address) => make(address, parts.prefixLength ?? width(address))));
/**
* Parses an IPv6 interface address while preserving host bits.
*
* **Details**
*
* A missing prefix defaults to 128. Use `prefix: "required"` to require one.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const ipv6FromString = (input, options) => flatMap(parseAddressWithPrefix(input, options), (parts) => flatMap(ipv6FromString$1(parts.address), (address) => make(address, parts.prefixLength ?? width(address))));
/**
* Parses an IP interface address while preserving host bits.
*
* **Details**
*
* A missing prefix defaults to the address width. Use `prefix: "required"` to
* require one.
*
* @stability unstable
* @category decoding
* @since 4.0.0
*/
const fromString = (input, options) => flatMap(parseAddressWithPrefix(input, options), (parts) => flatMap(ipFromString(parts.address), (address) => make(address, parts.prefixLength ?? width(address))));
/**
* Formats an interface address using canonical address text and its decimal prefix length.
*
* @stability unstable
* @category encoding
* @since 4.0.0
*/
const format = (self) => `${formatIp(self.address)}/${self.prefixLength}`;
export { format, fromString, ipv4FromString, ipv6FromString, isIpInterface, isIpv4Interface, isIpv6Interface, make };
