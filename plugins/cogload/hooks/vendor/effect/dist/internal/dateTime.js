import { IllegalArgumentError } from "../Cause.js";
import { equals, symbol } from "../Equal.js";
import { make as make$1 } from "../Equivalence.js";
import { combine, hash, number, string, symbol as symbol$1 } from "../Hash.js";
import { NodeInspectSymbol } from "../Inspectable.js";
import { isNone, liftThrowable, none, some } from "../Option.js";
import { pipeArguments } from "../Pipeable.js";
import { hasProperty } from "../Predicate.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/dateTime.js
/** @internal */
const TypeId = "~effect/DateTime";
/** @internal */
const TimeZoneTypeId = "~effect/DateTime/TimeZone";
const Proto = {
	[TypeId]: TypeId,
	pipe() {
		return pipeArguments(this, arguments);
	},
	[NodeInspectSymbol]() {
		return this.toString();
	},
	toJSON() {
		return toDateUtc(this).toJSON();
	}
};
const ProtoUtc = {
	...Proto,
	_tag: "Utc",
	[symbol$1]() {
		return number(this.epochMilliseconds);
	},
	[symbol](that) {
		return isDateTime(that) && that._tag === "Utc" && this.epochMilliseconds === that.epochMilliseconds;
	},
	toString() {
		return `DateTime.Utc(${toDateUtc(this).toJSON()})`;
	}
};
const ProtoZoned = {
	...Proto,
	_tag: "Zoned",
	[symbol$1]() {
		return combine(number(this.epochMilliseconds))(hash(this.zone));
	},
	[symbol](that) {
		return isDateTime(that) && that._tag === "Zoned" && this.epochMilliseconds === that.epochMilliseconds && equals(this.zone, that.zone);
	},
	toString() {
		return `DateTime.Zoned(${formatIsoZoned(this)})`;
	}
};
const ProtoTimeZone = {
	[TimeZoneTypeId]: TimeZoneTypeId,
	[NodeInspectSymbol]() {
		return this.toString();
	}
};
const ProtoTimeZoneNamed = {
	...ProtoTimeZone,
	_tag: "Named",
	[symbol$1]() {
		return string(`Named:${this.resolvedId}`);
	},
	[symbol](that) {
		return isTimeZone(that) && that._tag === "Named" && this.resolvedId === (that.resolvedId ?? that.id);
	},
	toString() {
		return `TimeZone.Named(${this.id})`;
	},
	toJSON() {
		return {
			_id: "TimeZone",
			_tag: "Named",
			id: this.id
		};
	}
};
const ProtoTimeZoneOffset = {
	...ProtoTimeZone,
	_tag: "Offset",
	[symbol$1]() {
		return string(`Offset:${this.offset}`);
	},
	[symbol](that) {
		return isTimeZone(that) && that._tag === "Offset" && this.offset === that.offset;
	},
	toString() {
		return `TimeZone.Offset(${offsetToString(this.offset)})`;
	},
	toJSON() {
		return {
			_id: "TimeZone",
			_tag: "Offset",
			offset: this.offset
		};
	}
};
const cacheSlot = {
	value: void 0,
	enumerable: false,
	writable: true
};
const sealedCaches = /*#__PURE__*/ new WeakMap();
const cacheAccessor = (key, slots) => ({
	get() {
		return Object.isExtensible(this) ? void 0 : sealedCaches.get(this)?.[key];
	},
	set(value) {
		if (Object.isExtensible(this)) {
			for (const slot of slots) Object.defineProperty(this, slot, cacheSlot);
			this[key] = value;
		} else {
			let caches = sealedCaches.get(this);
			if (caches === void 0) {
				caches = {};
				sealedCaches.set(this, caches);
			}
			caches[key] = value;
		}
	}
});
const zonedSlots = [
	"partsUtc",
	"adjustedEpochMilliseconds",
	"partsAdjusted"
];
Object.defineProperty(ProtoUtc, "partsUtc", cacheAccessor("partsUtc", ["partsUtc"]));
Object.defineProperties(ProtoZoned, {
	partsUtc: cacheAccessor("partsUtc", zonedSlots),
	adjustedEpochMilliseconds: cacheAccessor("adjustedEpochMilliseconds", zonedSlots),
	partsAdjusted: cacheAccessor("partsAdjusted", zonedSlots)
});
/** @internal */
const makeZonedProto = (epochMillis, zone, partsUtc) => {
	const self = Object.create(ProtoZoned);
	self.epochMilliseconds = epochMillis;
	self.zone = zone;
	if (partsUtc !== void 0) self.partsUtc = partsUtc;
	return self;
};
/** @internal */
const isDateTime = (u) => hasProperty(u, TypeId);
/** @internal */
const isTimeZone = (u) => hasProperty(u, TimeZoneTypeId);
/** @internal */
const isTimeZoneOffset = (u) => isTimeZone(u) && u._tag === "Offset";
/** @internal */
const isTimeZoneNamed = (u) => isTimeZone(u) && u._tag === "Named";
/** @internal */
const isUtc = (self) => self._tag === "Utc";
/** @internal */
const isZoned = (self) => self._tag === "Zoned";
/** @internal */
const Equivalence = /*#__PURE__*/ make$1((a, b) => a.epochMilliseconds === b.epochMilliseconds);
const makeUtc = (epochMillis) => {
	const self = Object.create(ProtoUtc);
	self.epochMilliseconds = epochMillis;
	return self;
};
/** @internal */
const fromDateUnsafe = (date) => {
	const epochMillis = date.getTime();
	if (Number.isNaN(epochMillis)) throw new IllegalArgumentError("Invalid date");
	return makeUtc(epochMillis);
};
/** @internal */
const makeUnsafe = (input) => {
	if (isDateTime(input)) return input;
	else if (input instanceof Date) return fromDateUnsafe(input);
	else if (typeof input === "object") {
		if ("epochMilliseconds" in input) return fromDateUnsafe(new Date(input.epochMilliseconds));
		const date = /* @__PURE__ */ new Date(0);
		setPartsDate(date, input);
		return fromDateUnsafe(date);
	} else if (typeof input === "string" && !hasZone(input) && !dateOnlyRegExp.test(input)) {
		const date = /* @__PURE__ */ new Date(input + "Z");
		const utc = isNaN(date.getTime()) ? /* @__PURE__ */ new Date(input + " UTC") : date;
		return fromDateUnsafe(utc);
	}
	return fromDateUnsafe(new Date(input));
};
const dateOnlyRegExp = /^(?:[+-]\d{6}|\d{4})(?:-\d{2}(?:-\d{2})?)?$/;
const withoutComments = (input) => {
	const first = input.indexOf("(");
	if (first === -1) return input;
	let result = input.slice(0, first) + " ";
	let depth = 1;
	for (let i = first + 1; i < input.length; i++) {
		const c = input[i];
		if (c === "(") {
			if (depth++ === 0) result += " ";
		} else if (depth === 0) result += c;
		else if (c === ")") depth--;
	}
	return result;
};
const offsetSignRegExp = /\+|(?<![a-z\d])-|[ap]m-|\d:\D*\d+(?:\.\d+)?-/i;
const hasZone = (input) => {
	const text = withoutComments(input).trimEnd();
	if (text.endsWith("]")) return true;
	const firstNumber = text.search(/\d/);
	if (firstNumber === -1) return false;
	const date = text.slice(firstNumber);
	return offsetSignRegExp.test(date) || /(?:^|[^a-z])(?:z|gmt|utc?|[ecmp][sd]t)(?![a-z])/i.test(date);
};
const minEpochMillis = -864e13 + 432e5;
const maxEpochMillis = 864e13 - 504e5;
/** @internal */
const makeZonedUnsafe = (input, options) => {
	let timeZoneOption = options?.timeZone;
	if (timeZoneOption === void 0 && isDateTime(input) && isZoned(input)) return input;
	const self = makeUnsafe(input);
	if (self.epochMilliseconds < minEpochMillis || self.epochMilliseconds > maxEpochMillis) throw new RangeError(`Epoch millis out of range: ${self.epochMilliseconds}`);
	if (timeZoneOption === void 0 && typeof input === "object" && "timeZoneId" in input) timeZoneOption = input.timeZoneId;
	let zone;
	if (timeZoneOption === void 0) {
		const offset = new Date(self.epochMilliseconds).getTimezoneOffset() * -60 * 1e3;
		zone = zoneMakeOffset(offset);
	} else if (isTimeZone(timeZoneOption)) zone = timeZoneOption;
	else if (typeof timeZoneOption === "number") zone = zoneMakeOffset(timeZoneOption);
	else {
		const parsedZone = zoneFromString(timeZoneOption);
		if (isNone(parsedZone)) throw new IllegalArgumentError(`Invalid time zone: ${timeZoneOption}`);
		zone = parsedZone.value;
	}
	if (options?.adjustForTimeZone !== true) return makeZonedProto(self.epochMilliseconds, zone, self.partsUtc);
	return makeZonedFromAdjusted(self.epochMilliseconds, zone, options?.disambiguation ?? "compatible");
};
/** @internal */
const makeZoned = (input, options) => {
	try {
		return some(makeZonedUnsafe(input, options));
	} catch {
		return none();
	}
};
/** @internal */
const make = /*#__PURE__*/ liftThrowable(makeUnsafe);
const zonedStringRegExp = /^(.{17,35})\[(.+)\]$/;
/** @internal */
const makeZonedFromString = (input) => {
	const match = zonedStringRegExp.exec(input);
	if (match === null) {
		const offset = parseOffset(input);
		return offset !== null ? makeZoned(input, { timeZone: offset }) : none();
	}
	const [, isoString, timeZone] = match;
	return makeZoned(isoString, { timeZone });
};
/** @internal */
const toUtc = (self) => makeUtc(self.epochMilliseconds);
const validZoneCache = /*#__PURE__*/ new Map();
const formatOptions = {
	day: "numeric",
	month: "numeric",
	year: "numeric",
	era: "short",
	hour: "numeric",
	minute: "numeric",
	second: "numeric",
	timeZoneName: "longOffset",
	fractionalSecondDigits: 3,
	hourCycle: "h23"
};
const zoneMakeIntl = (format, resolvedId, id = resolvedId) => {
	const cached = validZoneCache.get(id);
	if (cached !== void 0) return cached;
	const zone = Object.create(ProtoTimeZoneNamed);
	zone.id = id;
	zone.resolvedId = resolvedId;
	zone.format = format;
	validZoneCache.set(id, zone);
	return zone;
};
/** @internal */
const zoneMakeNamedUnsafe = (zoneId) => {
	const cached = validZoneCache.get(zoneId);
	if (cached !== void 0) return cached;
	try {
		const format = new Intl.DateTimeFormat("en-US", {
			...formatOptions,
			timeZone: zoneId
		});
		const resolvedId = format.resolvedOptions().timeZone;
		const zone = zoneMakeIntl(format, resolvedId, resolvedId.toLowerCase() === zoneId.toLowerCase() ? resolvedId : zoneId);
		validZoneCache.set(zoneId, zone);
		return zone;
	} catch {
		throw new IllegalArgumentError(`Invalid time zone: ${zoneId}`);
	}
};
/** @internal */
const zoneMakeOffset = (offset) => {
	const zone = Object.create(ProtoTimeZoneOffset);
	zone.offset = offset;
	return zone;
};
/** @internal */
const zoneMakeNamed = (zoneId) => {
	try {
		return some(zoneMakeNamedUnsafe(zoneId));
	} catch {
		return none();
	}
};
const offsetZoneRegExp = /^(?:GMT)?[+-]/;
const standaloneOffsetRegExp = /^(?:GMT)?([+-])([01]\d|2[0-3]):?([0-5]\d)$/;
/** @internal */
const zoneFromString = (zone) => {
	if (offsetZoneRegExp.test(zone)) {
		const offset = parseOffset(zone, standaloneOffsetRegExp);
		return offset === null ? none() : some(zoneMakeOffset(offset));
	}
	return zoneMakeNamed(zone);
};
/** @internal */
const zoneToString = (self) => {
	if (self._tag === "Offset") return offsetToString(self.offset);
	return self.id;
};
/** @internal */
const toDateUtc = (self) => new Date(self.epochMilliseconds);
/** @internal */
const toDate = (self) => {
	if (self._tag === "Utc") return new Date(self.epochMilliseconds);
	else if (self.zone._tag === "Offset") return new Date(self.epochMilliseconds + self.zone.offset);
	else if (self.adjustedEpochMilliseconds !== void 0) return new Date(self.adjustedEpochMilliseconds);
	let bc = false;
	const parts = self.zone.format.formatToParts(self.epochMilliseconds).filter((_) => {
		if (_.type === "era") {
			bc = _.value === "BC";
			return false;
		}
		return _.type !== "literal";
	});
	const year = Number(parts[2].value);
	const date = /* @__PURE__ */ new Date(0);
	date.setUTCFullYear(bc ? 1 - year : year, Number(parts[0].value) - 1, Number(parts[1].value));
	date.setUTCHours(Number(parts[3].value), Number(parts[4].value), Number(parts[5].value), parts[6]?.type === "fractionalSecond" ? Number(parts[6].value) : (self.epochMilliseconds % 1e3 + 1e3) % 1e3);
	self.adjustedEpochMilliseconds = date.getTime();
	return date;
};
/** @internal */
const zonedOffset = (self) => {
	return toDate(self).getTime() - toEpochMillis(self);
};
const offsetToString = (offset) => {
	const abs = Math.abs(offset);
	let hours = Math.floor(abs / 36e5);
	let minutes = Math.round(abs % 36e5 / 6e4);
	if (minutes === 60) {
		hours += 1;
		minutes = 0;
	}
	return `${offset < 0 ? "-" : "+"}${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};
/** @internal */
const zonedOffsetIso = (self) => offsetToString(zonedOffset(self));
/** @internal */
const toEpochMillis = (self) => self.epochMilliseconds;
const setPartsDate = (date, parts) => {
	if (parts.year !== void 0 || parts.month !== void 0 || parts.day !== void 0) date.setUTCFullYear(parts.year ?? date.getUTCFullYear(), parts.month !== void 0 ? parts.month - 1 : date.getUTCMonth(), parts.day ?? date.getUTCDate());
	if (parts.weekDay !== void 0) {
		const diff = parts.weekDay - date.getUTCDay();
		date.setUTCDate(date.getUTCDate() + diff);
	}
	if (parts.hour !== void 0) date.setUTCHours(parts.hour);
	if (parts.minute !== void 0) date.setUTCMinutes(parts.minute);
	if (parts.second !== void 0) date.setUTCSeconds(parts.second);
	if (parts.millisecond !== void 0) date.setUTCMilliseconds(parts.millisecond);
};
const constDayMillis = 864e5;
const clampBeforeGap = (adjustedMillis, lo, hi, zone) => {
	while (lo + 1 < hi) {
		const mid = lo + Math.floor((hi - lo) / 2);
		if (toDate(makeZonedProto(mid, zone)).getTime() <= adjustedMillis) lo = mid;
		else hi = mid;
	}
	return makeZonedProto(lo, zone);
};
const makeZonedFromAdjusted = (adjustedMillis, zone, disambiguation) => {
	if (zone._tag === "Offset") return makeZonedProto(adjustedMillis - zone.offset, zone);
	const beforeOffset = calculateNamedOffset(adjustedMillis - constDayMillis, zone);
	const afterOffset = calculateNamedOffset(adjustedMillis + constDayMillis, zone);
	if (beforeOffset === afterOffset) return makeZonedProto(adjustedMillis - beforeOffset, zone);
	const isForwards = beforeOffset < afterOffset;
	const transitionMillis = beforeOffset - afterOffset;
	if (isForwards) {
		if (calculateNamedOffset(adjustedMillis - afterOffset, zone) === afterOffset) return makeZonedProto(adjustedMillis - afterOffset, zone);
		const before = makeZonedProto(adjustedMillis - beforeOffset, zone);
		if (adjustedMillis !== toDate(before).getTime()) switch (disambiguation) {
			case "reject": {
				const formatted = new Date(adjustedMillis).toISOString();
				throw new RangeError(`Gap time: ${formatted} does not exist in time zone ${zone.id}`);
			}
			case "earlier": return makeZonedProto(adjustedMillis - afterOffset, zone);
			case "endOf": return clampBeforeGap(adjustedMillis, adjustedMillis - afterOffset, adjustedMillis - beforeOffset, zone);
			case "compatible":
			case "later": return before;
		}
		return before;
	}
	if (calculateNamedOffset(adjustedMillis - beforeOffset, zone) === beforeOffset) {
		if (disambiguation === "earlier" || disambiguation === "compatible") return makeZonedProto(adjustedMillis - beforeOffset, zone);
		if (calculateNamedOffset(adjustedMillis - beforeOffset + transitionMillis, zone) === beforeOffset) return makeZonedProto(adjustedMillis - beforeOffset, zone);
		if (disambiguation === "reject") {
			const formatted = new Date(adjustedMillis).toISOString();
			throw new RangeError(`Ambiguous time: ${formatted} occurs twice in time zone ${zone.id}`);
		}
	}
	return makeZonedProto(adjustedMillis - afterOffset, zone);
};
const offsetRegExp = /([+-])([01]\d|2[0-3]):?([0-5]\d)$/;
const parseOffset = (offset, regExp = offsetRegExp) => {
	const match = regExp.exec(offset);
	if (match === null) return null;
	const [, sign, hours, minutes] = match;
	return (sign === "+" ? 1 : -1) * (Number(hours) * 60 + Number(minutes)) * 60 * 1e3;
};
const calculateNamedOffset = (utcMillis, zone) => {
	const offset = zone.format.formatToParts(utcMillis).find((_) => _.type === "timeZoneName")?.value ?? "";
	if (offset === "GMT") return 0;
	const result = parseOffset(offset);
	if (result === null) return zonedOffset(makeZonedProto(utcMillis, zone));
	return result;
};
/** @internal */
const formatIso = (self) => toDateUtc(self).toISOString();
/** @internal */
const formatIsoOffset = (self) => {
	const date = toDate(self);
	return self._tag === "Utc" ? date.toISOString() : `${date.toISOString().slice(0, -1)}${zonedOffsetIso(self)}`;
};
/** @internal */
const formatIsoZoned = (self) => self.zone._tag === "Offset" ? formatIsoOffset(self) : `${formatIsoOffset(self)}[${self.zone.id}]`;
export { Equivalence, TimeZoneTypeId, TypeId, formatIso, formatIsoOffset, formatIsoZoned, fromDateUnsafe, isDateTime, isTimeZone, isTimeZoneNamed, isTimeZoneOffset, isUtc, isZoned, make, makeUnsafe, makeZoned, makeZonedFromString, makeZonedProto, makeZonedUnsafe, toDate, toDateUtc, toEpochMillis, toUtc, zoneFromString, zoneMakeNamed, zoneMakeNamedUnsafe, zoneMakeOffset, zoneToString, zonedOffset, zonedOffsetIso };
