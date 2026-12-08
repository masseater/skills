import { isDuration, isFinite, toSeconds } from "../Duration.js";
import { encode } from "../encoding/Hex.js";
import { equals, symbol } from "../Equal.js";
import { structureKeys, symbol as symbol$1 } from "../Hash.js";
import { BaseProto } from "../Inspectable.js";
import { hasProperty } from "../Predicate.js";
import { fail, succeed } from "../Result.js";
import { isDomainName } from "./Host.js";
import { NetAddressError, formatIp, isIpv4Address, isIpv6Address } from "./NetAddress.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/net/Dns.js
const RecordTypeId = "~effect/net/Dns/DnsRecord";
const isUint8 = (u) => Number.isInteger(u) && u >= 0 && u <= 255;
const isUint16 = (u) => Number.isInteger(u) && u >= 0 && u <= 65535;
const isUint32 = (u) => Number.isInteger(u) && u >= 0 && u <= 0xffffffff;
const isString = (u) => typeof u === "string";
const isTimer = (u) => isDuration(u) && isFinite(u) && isUint32(toSeconds(u));
const recordFields = {
	A: { address: isIpv4Address },
	AAAA: { address: isIpv6Address },
	CAA: {
		critical: (u) => typeof u === "boolean",
		tag: (u) => isString(u) && /^[a-z0-9]+$/i.test(u),
		value: isString
	},
	CNAME: { target: isDomainName },
	MX: {
		exchange: isDomainName,
		priority: isUint16
	},
	NAPTR: {
		order: isUint16,
		preference: isUint16,
		flags: isString,
		service: isString,
		regexp: isString,
		replacement: isDomainName
	},
	NS: { host: isDomainName },
	PTR: { host: (u) => isString(u) && u.length > 0 },
	SOA: {
		primary: isDomainName,
		admin: (u) => isString(u) && u.length > 0,
		serial: isUint32,
		refresh: isTimer,
		retry: isTimer,
		expire: isTimer,
		minimum: isTimer
	},
	SRV: {
		target: isDomainName,
		port: isUint16,
		priority: isUint16,
		weight: isUint16
	},
	TLSA: {
		certUsage: isUint8,
		selector: isUint8,
		matchingType: isUint8,
		data: (u) => u instanceof Uint8Array && u.length > 0
	},
	TXT: { chunks: (u) => Array.isArray(u) && u.length > 0 && u.every(isString) }
};
/**
* Every supported record type.
*
* @stability experimental
* @category constants
* @since 4.0.0
*/
const recordTypes = /*#__PURE__*/ Object.keys(recordFields);
/**
* Returns `true` when a value is a supported record type.
*
* @stability experimental
* @category guards
* @since 4.0.0
*/
const isRecordType = (u) => recordTypes.includes(u);
/**
* Returns `true` when a value is a DNS record.
*
* @stability experimental
* @category guards
* @since 4.0.0
*/
const isDnsRecord = (u) => hasProperty(u, RecordTypeId);
const RecordPrototype = {
	...BaseProto,
	[RecordTypeId]: RecordTypeId,
	[symbol](that) {
		return isDnsRecord(that) && that._tag === this._tag && Object.keys(this).every((key) => equals(this[key], that[key]));
	},
	[symbol$1]() {
		return structureKeys(this, Object.keys(this));
	},
	toString() {
		return formatRecord(this);
	},
	toJSON() {
		return { ...this };
	}
};
/**
* Creates a checked DNS record of a record type from its fields.
*
* **Details**
*
* Every field is checked at runtime: addresses must belong to the record's
* address family, names must be normalized domain names, priorities, weights,
* and ports must be 16-bit unsigned integers, the SOA serial and timers must be
* 32-bit unsigned integers (the timers in whole seconds), the TLSA fields must
* be 8-bit unsigned integers with non-empty `data`, which is copied, TXT
* records need at least one chunk, and CAA property tags must be alphanumeric.
* Fields that do not belong to the record type are ignored.
*
* **Example** (Creating a service record)
*
* ```ts import.meta.vitest
* import { Result } from "effect"
* import { Dns, Host } from "effect/net"
*
* const record = Result.getOrThrow(Dns.makeRecord("SRV", {
*   target: Host.domainNameFromStringUnsafe("db.internal"),
*   port: 5432,
*   priority: 10,
*   weight: 5
* }))
* Dns.formatRecord(record) // => "SRV 10 5 5432 db.internal"
* ```
*
* @stability experimental
* @category constructors
* @since 4.0.0
*/
const makeRecord = (type, fields) => {
	if (!isRecordType(type)) return fail(new NetAddressError({
		input: type,
		message: "unknown DNS record type"
	}));
	const input = typeof fields === "object" && fields !== null ? fields : {};
	const self = Object.create(RecordPrototype);
	self._tag = type;
	for (const [key, check] of Object.entries(recordFields[type])) {
		const value = input[key];
		if (!check(value)) return fail(new NetAddressError({
			input: fields,
			message: `invalid ${type} record ${key}`
		}));
		self[key] = Array.isArray(value) ? Object.freeze([...value]) : value instanceof Uint8Array ? new Uint8Array(value) : value;
	}
	return succeed(Object.freeze(self));
};
const encoder = /*#__PURE__*/ new TextEncoder();
const decimalEscape = (byte) => `\\${byte.toString().padStart(3, "0")}`;
const quote = (value) => {
	let out = "\"";
	for (const byte of encoder.encode(value)) out += byte === 34 || byte === 92 ? `\\${String.fromCharCode(byte)}` : byte < 32 || byte > 126 ? decimalEscape(byte) : String.fromCharCode(byte);
	return out + "\"";
};
const nameSpecials = [
	34,
	36,
	40,
	41,
	59,
	64
];
const formatName = (text) => {
	const bytes = encoder.encode(text);
	let out = "";
	for (let i = 0; i < bytes.length; i++) {
		const byte = bytes[i];
		if (byte === 92) {
			const next = bytes[i + 1];
			if (next === 46 || next === 92) {
				out += `\\${String.fromCharCode(next)}`;
				i++;
			} else out += "\\\\";
		} else if (byte <= 32 || byte > 126) out += decimalEscape(byte);
		else out += nameSpecials.includes(byte) ? `\\${String.fromCharCode(byte)}` : String.fromCharCode(byte);
	}
	return out;
};
/**
* Formats a record in DNS presentation format, prefixed by its type.
*
* @stability experimental
* @category encoding
* @since 4.0.0
*/
const formatRecord = (self) => {
	switch (self._tag) {
		case "A":
		case "AAAA": return `${self._tag} ${formatIp(self.address)}`;
		case "CAA": return `CAA ${self.critical ? 128 : 0} ${self.tag} ${quote(self.value)}`;
		case "CNAME": return `CNAME ${self.target}`;
		case "MX": return `MX ${self.priority} ${self.exchange}`;
		case "NAPTR": return `NAPTR ${self.order} ${self.preference} ${quote(self.flags)} ${quote(self.service)} ${quote(self.regexp)} ${self.replacement}`;
		case "NS": return `NS ${self.host}`;
		case "PTR": return `PTR ${formatName(self.host)}`;
		case "SOA": return `SOA ${self.primary} ${formatName(self.admin)} ${self.serial} ${toSeconds(self.refresh)} ${toSeconds(self.retry)} ${toSeconds(self.expire)} ${toSeconds(self.minimum)}`;
		case "SRV": return `SRV ${self.priority} ${self.weight} ${self.port} ${self.target}`;
		case "TLSA": return `TLSA ${self.certUsage} ${self.selector} ${self.matchingType} ${encode(self.data).toUpperCase()}`;
		case "TXT": return `TXT ${self.chunks.map(quote).join(" ")}`;
	}
};
export { formatRecord, isDnsRecord, isRecordType, makeRecord, recordTypes };
