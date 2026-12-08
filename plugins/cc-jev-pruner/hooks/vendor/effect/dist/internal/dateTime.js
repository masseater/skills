import { IllegalArgumentError } from "../Cause.js";
import { currentTimeMillis } from "../Clock.js";
import { fromInputUnsafe, millis, toMillis } from "../Duration.js";
import { equals, symbol } from "../Equal.js";
import { make as make$1 } from "../Equivalence.js";
import { dual } from "../Function.js";
import { combine, hash, number, string, symbol as symbol$1 } from "../Hash.js";
import { NodeInspectSymbol } from "../Inspectable.js";
import { isNone, liftThrowable, map, none, some } from "../Option.js";
import { clamp as clamp$1, isBetween, isGreaterThan as isGreaterThan$1, isGreaterThanOrEqualTo as isGreaterThanOrEqualTo$1, isLessThan as isLessThan$1, isLessThanOrEqualTo as isLessThanOrEqualTo$1, make as make$2, max as max$1, min as min$1 } from "../Order.js";
import { pipeArguments } from "../Pipeable.js";
import { hasProperty } from "../Predicate.js";
import { map as map$1, try as try_ } from "./effect.js";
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
const isDateTimeArgs = (args) => isDateTime(args[0]);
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
/** @internal */
const Order = /*#__PURE__*/ make$2((self, that) => self.epochMilliseconds < that.epochMilliseconds ? -1 : self.epochMilliseconds > that.epochMilliseconds ? 1 : 0);
/** @internal */
const clamp = /*#__PURE__*/ clamp$1(Order);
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
const now = /*#__PURE__*/ map$1(currentTimeMillis, makeUtc);
/** @internal */
const nowAsDate = /*#__PURE__*/ map$1(currentTimeMillis, (millis) => new Date(millis));
/** @internal */
const nowUnsafe = () => makeUtc(Date.now());
/** @internal */
const toUtc = (self) => makeUtc(self.epochMilliseconds);
/** @internal */
const setZone = /*#__PURE__*/ dual(isDateTimeArgs, (self, zone, options) => options?.adjustForTimeZone === true ? makeZonedFromAdjusted(self.epochMilliseconds, zone, options?.disambiguation ?? "compatible") : makeZonedProto(self.epochMilliseconds, zone, self.partsUtc));
/** @internal */
const setZoneOffset = /*#__PURE__*/ dual(isDateTimeArgs, (self, offset, options) => setZone(self, zoneMakeOffset(offset), options));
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
/** @internal */
const zoneMakeNamedEffect = (zoneId) => try_({
	try: () => zoneMakeNamedUnsafe(zoneId),
	catch: (e) => e
});
/** @internal */
const zoneMakeLocal = () => {
	const format = new Intl.DateTimeFormat("en-US", formatOptions);
	return zoneMakeIntl(format, format.resolvedOptions().timeZone);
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
const setZoneNamed = /*#__PURE__*/ dual(isDateTimeArgs, (self, zoneId, options) => map(zoneMakeNamed(zoneId), (zone) => setZone(self, zone, options)));
/** @internal */
const setZoneNamedUnsafe = /*#__PURE__*/ dual(isDateTimeArgs, (self, zoneId, options) => setZone(self, zoneMakeNamedUnsafe(zoneId), options));
/** @internal */
const distance = /*#__PURE__*/ dual(2, (self, other) => millis(toEpochMillis(other) - toEpochMillis(self)));
/** @internal */
const min = /*#__PURE__*/ min$1(Order);
/** @internal */
const max = /*#__PURE__*/ max$1(Order);
/** @internal */
const isGreaterThan = /*#__PURE__*/ isGreaterThan$1(Order);
/** @internal */
const isGreaterThanOrEqualTo = /*#__PURE__*/ isGreaterThanOrEqualTo$1(Order);
/** @internal */
const isLessThan = /*#__PURE__*/ isLessThan$1(Order);
/** @internal */
const isLessThanOrEqualTo = /*#__PURE__*/ isLessThanOrEqualTo$1(Order);
/** @internal */
const between = /*#__PURE__*/ isBetween(Order);
/** @internal */
const isFuture = (self) => map$1(now, isLessThan(self));
/** @internal */
const isFutureUnsafe = (self) => isLessThan(nowUnsafe(), self);
/** @internal */
const isPast = (self) => map$1(now, isGreaterThan(self));
/** @internal */
const isPastUnsafe = (self) => isGreaterThan(nowUnsafe(), self);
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
/** @internal */
const toEpochSeconds = (self) => Math.floor(self.epochMilliseconds / 1e3);
/** @internal */
const fromEpochSeconds = (seconds) => makeUtc(seconds * 1e3);
/** @internal */
const removeTime = (self) => withDate(self, (date) => {
	date.setUTCHours(0, 0, 0, 0);
	return makeUtc(date.getTime());
});
const dateToParts = (date) => ({
	millisecond: date.getUTCMilliseconds(),
	second: date.getUTCSeconds(),
	minute: date.getUTCMinutes(),
	hour: date.getUTCHours(),
	day: date.getUTCDate(),
	weekDay: date.getUTCDay(),
	month: date.getUTCMonth() + 1,
	year: date.getUTCFullYear()
});
/** @internal */
const toParts = (self) => {
	if (self._tag === "Utc") return toPartsUtc(self);
	else if (self.partsAdjusted !== void 0) return self.partsAdjusted;
	const parts = withDate(self, dateToParts);
	self.partsAdjusted = parts;
	return parts;
};
/** @internal */
const toPartsUtc = (self) => {
	if (self.partsUtc !== void 0) return self.partsUtc;
	const parts = withDateUtc(self, dateToParts);
	self.partsUtc = parts;
	return parts;
};
/** @internal */
const getPartUtc = /*#__PURE__*/ dual(2, (self, part) => toPartsUtc(self)[part]);
/** @internal */
const getPart = /*#__PURE__*/ dual(2, (self, part) => toParts(self)[part]);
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
/** @internal */
const setParts = /*#__PURE__*/ dual(2, (self, parts) => mutateWithOffset(self, (date) => setPartsDate(date, parts)));
/** @internal */
const setPartsUtc = /*#__PURE__*/ dual(2, (self, parts) => mutateUtc(self, (date) => setPartsDate(date, parts)));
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
const mutateInternal = (self, f, disambiguation = "compatible") => {
	if (self._tag === "Utc") {
		const date = toDateUtc(self);
		f(date);
		return makeUtc(date.getTime());
	}
	const date = toDate(self);
	f(date);
	return makeZonedFromAdjusted(date.getTime(), self.zone, disambiguation);
};
/** @internal */
const mutate = /*#__PURE__*/ dual(isDateTimeArgs, (self, f, options) => mutateInternal(self, f, options?.disambiguation));
const mutateWithOffset = (self, f, disambiguation = "compatible") => {
	if (self._tag === "Utc" || self.zone._tag === "Offset") return mutateInternal(self, f, disambiguation);
	const date = toDate(self);
	const offset = date.getTime() - Math.trunc(self.epochMilliseconds);
	f(date);
	const adjustedMillis = date.getTime();
	const result = makeZonedProto(adjustedMillis - offset, self.zone);
	return zonedOffset(result) === offset ? result : makeZonedFromAdjusted(adjustedMillis, self.zone, disambiguation);
};
/** @internal */
const mutateUtc = /*#__PURE__*/ dual(2, (self, f) => mapEpochMillis(self, (millis) => {
	const date = new Date(millis);
	f(date);
	return date.getTime();
}));
/** @internal */
const mapEpochMillis = /*#__PURE__*/ dual(2, (self, f) => {
	const millis = f(toEpochMillis(self));
	return self._tag === "Utc" ? makeUtc(millis) : makeZonedProto(millis, self.zone);
});
/** @internal */
const withDate = /*#__PURE__*/ dual(2, (self, f) => f(toDate(self)));
/** @internal */
const withDateUtc = /*#__PURE__*/ dual(2, (self, f) => f(toDateUtc(self)));
/** @internal */
const match = /*#__PURE__*/ dual(2, (self, options) => self._tag === "Utc" ? options.onUtc(self) : options.onZoned(self));
/** @internal */
const addDuration = /*#__PURE__*/ dual(2, (self, duration) => mapEpochMillis(self, (millis) => millis + toMillis(fromInputUnsafe(duration))));
/** @internal */
const subtractDuration = /*#__PURE__*/ dual(2, (self, duration) => mapEpochMillis(self, (millis) => millis - toMillis(fromInputUnsafe(duration))));
/** @internal */
const add = /*#__PURE__*/ dual(2, (self, parts) => {
	const shifted = mutateUtc(self, (date) => {
		if (parts.milliseconds) date.setTime(date.getTime() + parts.milliseconds);
		if (parts.seconds) date.setTime(date.getTime() + parts.seconds * 1e3);
		if (parts.minutes) date.setTime(date.getTime() + parts.minutes * 60 * 1e3);
		if (parts.hours) date.setTime(date.getTime() + parts.hours * 60 * 60 * 1e3);
	});
	if (!parts.days && !parts.weeks && !parts.months && !parts.years) return shifted;
	return mutate(shifted, (date) => {
		if (parts.days) date.setUTCDate(date.getUTCDate() + parts.days);
		if (parts.weeks) date.setUTCDate(date.getUTCDate() + parts.weeks * 7);
		if (parts.months) {
			const day = date.getUTCDate();
			date.setUTCMonth(date.getUTCMonth() + parts.months + 1, 0);
			if (day < date.getUTCDate()) date.setUTCDate(day);
		}
		if (parts.years) {
			const day = date.getUTCDate();
			const month = date.getUTCMonth();
			date.setUTCFullYear(date.getUTCFullYear() + parts.years, month + 1, 0);
			if (day < date.getUTCDate()) date.setUTCDate(day);
		}
	});
});
/** @internal */
const subtract = /*#__PURE__*/ dual(2, (self, parts) => {
	const newParts = {};
	for (const key in parts) newParts[key] = -1 * parts[key];
	return add(self, newParts);
});
const mutateRounding = (self, part, f, disambiguation) => part === "day" || part === "week" || part === "month" || part === "year" ? mutateInternal(self, f, disambiguation) : mutateWithOffset(self, f, disambiguation);
const startOfDate = (date, part, options) => {
	switch (part) {
		case "second":
			date.setUTCMilliseconds(0);
			break;
		case "minute":
			date.setUTCSeconds(0, 0);
			break;
		case "hour":
			date.setUTCMinutes(0, 0, 0);
			break;
		case "day":
			date.setUTCHours(0, 0, 0, 0);
			break;
		case "week": {
			const weekStartsOn = options?.weekStartsOn ?? 0;
			const diff = (date.getUTCDay() - weekStartsOn + 7) % 7;
			date.setUTCDate(date.getUTCDate() - diff);
			date.setUTCHours(0, 0, 0, 0);
			break;
		}
		case "month":
			date.setUTCDate(1);
			date.setUTCHours(0, 0, 0, 0);
			break;
		case "year":
			date.setUTCMonth(0, 1);
			date.setUTCHours(0, 0, 0, 0);
	}
};
/** @internal */
const startOf = /*#__PURE__*/ dual(isDateTimeArgs, (self, part, options) => mutateRounding(self, part, (date) => startOfDate(date, part, options)));
const endOfDate = (date, part, options) => {
	switch (part) {
		case "second":
			date.setUTCMilliseconds(999);
			break;
		case "minute":
			date.setUTCSeconds(59, 999);
			break;
		case "hour":
			date.setUTCMinutes(59, 59, 999);
			break;
		case "day":
			date.setUTCHours(23, 59, 59, 999);
			break;
		case "week": {
			const weekStartsOn = options?.weekStartsOn ?? 0;
			const diff = (date.getUTCDay() - weekStartsOn + 7) % 7;
			date.setUTCDate(date.getUTCDate() - diff + 6);
			date.setUTCHours(23, 59, 59, 999);
			break;
		}
		case "month":
			date.setUTCMonth(date.getUTCMonth() + 1, 0);
			date.setUTCHours(23, 59, 59, 999);
			break;
		case "year":
			date.setUTCMonth(11, 31);
			date.setUTCHours(23, 59, 59, 999);
	}
};
/** @internal */
const endOf = /*#__PURE__*/ dual(isDateTimeArgs, (self, part, options) => mutateRounding(self, part, (date) => endOfDate(date, part, options), "endOf"));
/** @internal */
const nearest = /*#__PURE__*/ dual(isDateTimeArgs, (self, part, options) => mutateRounding(self, part, (date) => {
	if (part === "millisecond") return;
	const millis = date.getTime();
	const start = new Date(millis);
	startOfDate(start, part, options);
	const startMillis = start.getTime();
	const end = new Date(millis);
	endOfDate(end, part, options);
	const endMillis = end.getTime() + 1;
	if (millis - startMillis < endMillis - millis) date.setTime(startMillis);
	else date.setTime(endMillis);
}));
/** @internal */
const format = /*#__PURE__*/ dual(isDateTimeArgs, (self, options) => {
	const timeZone = options?.timeZone;
	try {
		return new Intl.DateTimeFormat(options?.locale, {
			...options,
			timeZone: timeZone !== void 0 ? timeZone : self._tag === "Utc" ? "UTC" : zoneToString(self.zone)
		}).format(self.epochMilliseconds);
	} catch {
		return new Intl.DateTimeFormat(options?.locale, {
			...options,
			timeZone: timeZone === void 0 ? "UTC" : timeZone
		}).format(toDate(self));
	}
});
/** @internal */
const formatLocal = /*#__PURE__*/ dual(isDateTimeArgs, (self, options) => new Intl.DateTimeFormat(options?.locale, options).format(self.epochMilliseconds));
/** @internal */
const formatUtc = /*#__PURE__*/ dual(isDateTimeArgs, (self, options) => new Intl.DateTimeFormat(options?.locale, {
	...options,
	timeZone: "UTC"
}).format(self.epochMilliseconds));
/** @internal */
const formatIntl = /*#__PURE__*/ dual(2, (self, format) => format.format(self.epochMilliseconds));
/** @internal */
const formatIso = (self) => toDateUtc(self).toISOString();
/** @internal */
const formatIsoDate = (self) => toDate(self).toISOString().split("T")[0];
/** @internal */
const formatIsoDateUtc = (self) => toDateUtc(self).toISOString().split("T")[0];
/** @internal */
const formatIsoOffset = (self) => {
	const date = toDate(self);
	return self._tag === "Utc" ? date.toISOString() : `${date.toISOString().slice(0, -1)}${zonedOffsetIso(self)}`;
};
/** @internal */
const formatIsoZoned = (self) => self.zone._tag === "Offset" ? formatIsoOffset(self) : `${formatIsoOffset(self)}[${self.zone.id}]`;
export { Equivalence, Order, TimeZoneTypeId, TypeId, add, addDuration, between, clamp, distance, endOf, format, formatIntl, formatIso, formatIsoDate, formatIsoDateUtc, formatIsoOffset, formatIsoZoned, formatLocal, formatUtc, fromDateUnsafe, fromEpochSeconds, getPart, getPartUtc, isDateTime, isFuture, isFutureUnsafe, isGreaterThan, isGreaterThanOrEqualTo, isLessThan, isLessThanOrEqualTo, isPast, isPastUnsafe, isTimeZone, isTimeZoneNamed, isTimeZoneOffset, isUtc, isZoned, make, makeUnsafe, makeZoned, makeZonedFromString, makeZonedProto, makeZonedUnsafe, mapEpochMillis, match, max, min, mutate, mutateUtc, nearest, now, nowAsDate, nowUnsafe, removeTime, setParts, setPartsUtc, setZone, setZoneNamed, setZoneNamedUnsafe, setZoneOffset, startOf, subtract, subtractDuration, toDate, toDateUtc, toEpochMillis, toEpochSeconds, toParts, toPartsUtc, toUtc, withDate, withDateUtc, zoneFromString, zoneMakeLocal, zoneMakeNamed, zoneMakeNamedEffect, zoneMakeNamedUnsafe, zoneMakeOffset, zoneToString, zonedOffset, zonedOffsetIso };
