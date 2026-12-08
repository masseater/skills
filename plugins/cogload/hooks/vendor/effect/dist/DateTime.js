import { Equivalence as Equivalence$1, formatIso as formatIso$1, formatIsoZoned as formatIsoZoned$1, isDateTime as isDateTime$1, isTimeZone as isTimeZone$1, isTimeZoneNamed as isTimeZoneNamed$1, isTimeZoneOffset as isTimeZoneOffset$1, isUtc as isUtc$1, isZoned as isZoned$1, make as make$1, makeUnsafe as makeUnsafe$1, makeZonedFromString as makeZonedFromString$1, makeZonedUnsafe as makeZonedUnsafe$1, toDateUtc as toDateUtc$1, toEpochMillis as toEpochMillis$1, toUtc as toUtc$1, zoneFromString as zoneFromString$1, zoneMakeNamed as zoneMakeNamed$1, zoneMakeNamedUnsafe as zoneMakeNamedUnsafe$1, zoneMakeOffset as zoneMakeOffset$1, zoneToString as zoneToString$1 } from "./internal/dateTime.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/DateTime.js
/**
* Checks whether a value is a `DateTime`.
*
* **When to use**
*
* Use to narrow an unknown value before treating it as a `DateTime`.
*
* @see {@link isUtc} for narrowing a known `DateTime` to UTC
* @see {@link isZoned} for narrowing a known `DateTime` to zoned
*
* @stability stable
* @category guards
* @since 3.6.0
*/
const isDateTime = isDateTime$1;
/**
* Checks whether a value is a `TimeZone`.
*
* **When to use**
*
* Use to narrow unknown input to any `TimeZone` before passing it to APIs that
* accept either fixed-offset or named time zones.
*
* @see {@link isTimeZoneOffset} for narrowing to fixed-offset time zones
* @see {@link isTimeZoneNamed} for narrowing to named time zones
*
* @stability stable
* @category guards
* @since 3.6.0
*/
const isTimeZone = isTimeZone$1;
/**
* Checks whether a value is an offset-based `TimeZone`.
*
* **When to use**
*
* Use when you need to narrow an unknown or union `TimeZone` value to the
* fixed-offset variant before reading its offset in milliseconds.
*
* @see {@link isTimeZone} for checking either time zone variant
* @see {@link isTimeZoneNamed} for narrowing to named time zones
*
* @stability stable
* @category guards
* @since 3.6.0
*/
const isTimeZoneOffset = isTimeZoneOffset$1;
/**
* Checks whether a value is a named `TimeZone` (IANA time zone).
*
* **When to use**
*
* Use to narrow an unknown value to the `TimeZone.Named` variant before
* reading named-zone fields such as `id`.
*
* @see {@link isTimeZone} for checking either time zone variant
* @see {@link isTimeZoneOffset} for narrowing to fixed-offset time zones
*
* @stability stable
* @category guards
* @since 3.6.0
*/
const isTimeZoneNamed = isTimeZoneNamed$1;
/**
* Checks whether a `DateTime` is a UTC `DateTime` (no time zone information).
*
* **When to use**
*
* Use to narrow a `DateTime` before passing it to code that requires a UTC
* value without an associated time zone.
*
* @see {@link isZoned} for narrowing to zoned date-times
* @see {@link match} for handling both UTC and zoned cases
*
* @stability stable
* @category guards
* @since 3.6.0
*/
const isUtc = isUtc$1;
/**
* Checks whether a `DateTime` is a zoned `DateTime` (has time zone information).
*
* **When to use**
*
* Use to narrow a known `DateTime` before reading its zone or passing it to
* APIs that require `DateTime.Zoned`.
*
* @see {@link isUtc} for narrowing to UTC date-times
* @see {@link match} for handling both UTC and zoned cases
*
* @stability stable
* @category guards
* @since 3.6.0
*/
const isZoned = isZoned$1;
/**
* Provides an `Equivalence` for comparing two `DateTime` values for equality.
*
* **Details**
*
* Two `DateTime` values are considered equivalent if they represent the same
* point in time, regardless of their time zone.
*
* **Example** (Comparing DateTime values for equivalence)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* const utc = DateTime.makeUnsafe("2024-01-01T12:00:00Z")
* const zoned = DateTime.makeZonedUnsafe("2024-01-01T12:00:00Z", {
*   timeZone: "Europe/London"
* })
*
* DateTime.Equivalence(utc, zoned) // => true
* ```
*
* @stability stable
* @category instances
* @since 3.6.0
*/
const Equivalence = Equivalence$1;
/**
* Create a `DateTime` from supported input values.
*
* **When to use**
*
* Use when creating a `DateTime` from trusted input and construction failures
* should throw an `IllegalArgumentError` instead of returning `Option.none`.
*
* **Details**
*
* - A `DateTime`
* - A `Date` instance (invalid dates will throw an `IllegalArgumentError`)
* - The `number` of milliseconds since the Unix epoch
* - An object with the parts of a date
* - A `string` that can be parsed by `Date.parse`
*
* **Example** (Creating DateTime values unsafely)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* // from Date
* DateTime.makeUnsafe(new Date("2024-01-01T12:00:00Z")) // => DateTime.makeUnsafe("2024-01-01T12:00:00Z")
*
* // from parts
* DateTime.makeUnsafe({ year: 2024 }) // => DateTime.makeUnsafe("2024-01-01T00:00:00Z")
*
* // from string
* DateTime.makeUnsafe("2024-01-01") // => DateTime.makeUnsafe("2024-01-01T00:00:00Z")
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeUnsafe = makeUnsafe$1;
/**
* Create a `DateTime.Zoned` using `DateTime.makeUnsafe` and a time zone.
*
* **When to use**
*
* Use when the date/time input and zone options are trusted and invalid or
* rejected ambiguous times should throw instead of returning `Option.none`.
*
* **Details**
*
* The input is treated as UTC and then the time zone is attached, unless
* `adjustForTimeZone` is set to `true`. In that case, the input is treated as
* already in the time zone.
*
* When `adjustForTimeZone` is true and ambiguous times occur during DST transitions,
* the `disambiguation` option controls how to resolve the ambiguity:
* - `compatible` (default): Choose earlier time for repeated times, later for gaps
* - `earlier`: Always choose the earlier of two possible times
* - `later`: Always choose the later of two possible times
* - `reject`: Throw an error when ambiguous times are encountered
*
* **Example** (Creating zoned DateTime values unsafely)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* const zoned = DateTime.makeZonedUnsafe("2024-06-15T14:30:00Z", {
*   timeZone: "Europe/London"
* })
*
* DateTime.formatIsoZoned(zoned) // => "2024-06-15T15:30:00.000+01:00[Europe/London]"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeZonedUnsafe = makeZonedUnsafe$1;
/**
* Creates a `DateTime` safely from supported input values.
*
* **Details**
*
* - A `DateTime`
* - A JavaScript `Date`
* - The number of milliseconds since the Unix epoch
* - An object with date and time parts
* - A string that can be parsed as a date
*
* Returns `Some` with the constructed `DateTime` when the input is valid, or
* `None` when construction would fail, including invalid `Date` instances or
* unparseable strings.
*
* **Example** (Creating optional DateTime values)
*
* ```ts import.meta.vitest
* import { DateTime, Option } from "effect"
*
* // from Date
* DateTime.make(new Date("2024-01-01T12:00:00Z")) // => Option.some(DateTime.makeUnsafe("2024-01-01T12:00:00Z"))
*
* // from parts
* DateTime.make({ year: 2024 }) // => Option.some(DateTime.makeUnsafe("2024-01-01T00:00:00Z"))
*
* // from string
* DateTime.make("2024-01-01") // => Option.some(DateTime.makeUnsafe("2024-01-01T00:00:00Z"))
*
* DateTime.make("not a date") // => Option.none()
* ```
*
* @stability stable
* @category constructors
* @since 3.6.0
*/
const make = make$1;
/**
* Parses an ISO zoned date-time string into a `DateTime.Zoned` safely.
*
* **Details**
*
* Accepts named-zone strings such as
* `YYYY-MM-DDTHH:mm:ss.sss+HH:MM[Time/Zone]` and offset-only strings such as
* `YYYY-MM-DDTHH:mm:ss.sss+HH:MM`. Returns `None` when the input cannot be
* parsed.
*
* **Example** (Parsing zoned DateTime strings)
*
* ```ts import.meta.vitest
* import { DateTime, Option } from "effect"
*
* DateTime.makeZonedFromString(
*   "2024-01-01T12:00:00+02:00[Europe/Berlin]"
* ).pipe(Option.map(DateTime.formatIsoZoned)) // => Option.some("2024-01-01T11:00:00.000+01:00[Europe/Berlin]")
*
* DateTime.makeZonedFromString("2024-01-01T12:00:00Z") // => Option.none()
* DateTime.makeZonedFromString("invalid") // => Option.none()
* ```
*
* @stability stable
* @category constructors
* @since 3.6.0
*/
const makeZonedFromString = makeZonedFromString$1;
/**
* Converts a `DateTime` to a UTC `DateTime`.
*
* **When to use**
*
* Use to represent the same instant in UTC instead of its current time zone.
*
* **Details**
*
* The returned value keeps the same epoch milliseconds and changes only the
* `DateTime` representation to UTC.
*
* **Example** (Converting DateTime values to UTC)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* const now = DateTime.makeZonedUnsafe({ year: 2024 }, {
*   timeZone: "Europe/London"
* })
*
* // set as UTC
* const utc: DateTime.Utc = DateTime.toUtc(now)
* utc // => DateTime.makeUnsafe("2024-01-01T00:00:00Z")
* ```
*
* @stability stable
* @category converting
* @since 3.13.0
*/
const toUtc = toUtc$1;
/**
* Attempts to create a named time zone from an IANA time zone identifier.
*
* **When to use**
*
* Use when the IANA zone id is trusted and invalid zones should throw instead
* of returning `Option.none` or failing in `Effect`.
*
* **Details**
*
* If the time zone is invalid, an `IllegalArgumentError` will be thrown.
* Supplied aliases are preserved, with case-only normalization as described
* in {@link TimeZone.Named}.
*
* **Example** (Creating named time zones unsafely)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* DateTime.zoneToString(DateTime.zoneMakeNamedUnsafe("Europe/London")) // => "Europe/London"
* DateTime.zoneToString(DateTime.zoneMakeNamedUnsafe("Asia/Tokyo")) // => "Asia/Tokyo"
*
* // This would throw an IllegalArgumentError:
* // DateTime.zoneMakeNamedUnsafe("Invalid/Zone")
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const zoneMakeNamedUnsafe = zoneMakeNamedUnsafe$1;
/**
* Create a fixed offset time zone.
*
* **Details**
*
* The offset is specified in milliseconds from UTC. Positive values are
* ahead of UTC, negative values are behind UTC.
*
* **Example** (Creating fixed-offset time zones)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* // Create a time zone with +3 hours offset
* const zone = DateTime.zoneMakeOffset(3 * 60 * 60 * 1000)
*
* const dt = DateTime.makeZonedUnsafe("2024-01-01T12:00:00Z", {
*   timeZone: zone
* })
* DateTime.formatIsoZoned(dt) // => "2024-01-01T15:00:00.000+03:00"
* ```
*
* @stability stable
* @category constructors
* @since 3.6.0
*/
const zoneMakeOffset = zoneMakeOffset$1;
/**
* Creates a named time zone safely from an IANA time zone identifier.
*
* **Details**
*
* If the time zone is invalid, `None` will be returned.
* Supplied aliases are preserved, with case-only normalization as described
* in {@link TimeZone.Named}.
*
* **Example** (Creating optional named time zones)
*
* ```ts import.meta.vitest
* import { DateTime, Option } from "effect"
*
* DateTime.zoneMakeNamed("Europe/London").pipe(Option.map(DateTime.zoneToString)) // => Option.some("Europe/London")
* DateTime.zoneMakeNamed("Invalid/Zone") // => Option.none()
* ```
*
* @stability stable
* @category constructors
* @since 3.6.0
*/
const zoneMakeNamed = zoneMakeNamed$1;
/**
* Tries to parse a `TimeZone` from a string safely.
*
* **Details**
*
* Supports both IANA time zone identifiers and offset formats like "+03:00".
*
* **Example** (Parsing time zones)
*
* ```ts import.meta.vitest
* import { DateTime, Option } from "effect"
*
* DateTime.zoneFromString("Europe/London").pipe(Option.map(DateTime.zoneToString)) // => Option.some("Europe/London")
* DateTime.zoneFromString("+03:00").pipe(Option.map(DateTime.zoneToString)) // => Option.some("+03:00")
* DateTime.zoneFromString("invalid") // => Option.none()
* ```
*
* @stability stable
* @category decoding
* @since 3.6.0
*/
const zoneFromString = zoneFromString$1;
/**
* Formats a `TimeZone` as a string.
*
* **Details**
*
* Named zones return their `id`, preserving aliases as described in
* {@link TimeZone.Named}. Offset zones return a signed offset such as `+03:00`.
*
* **Example** (Formatting time zones)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* DateTime.zoneToString(DateTime.zoneMakeOffset(3 * 60 * 60 * 1000)) // => "+03:00"
* DateTime.zoneToString(DateTime.zoneMakeNamedUnsafe("Europe/London")) // => "Europe/London"
* ```
*
* @stability stable
* @category encoding
* @since 3.6.0
*/
const zoneToString = zoneToString$1;
/**
* Gets the UTC `Date` of a `DateTime`.
*
* **Details**
*
* This preserves the original instant, regardless of any time zone information.
*
* **Example** (Converting DateTime values to UTC Dates)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* const dt = DateTime.makeZonedUnsafe("2024-01-01T12:00:00Z", {
*   timeZone: "Europe/London"
* })
*
* DateTime.toDateUtc(dt).toISOString() // => "2024-01-01T12:00:00.000Z"
* ```
*
* @stability stable
* @category converting
* @since 3.6.0
*/
const toDateUtc = toDateUtc$1;
/**
* Gets the milliseconds since the Unix epoch of a `DateTime`.
*
* **Details**
*
* This returns the UTC timestamp regardless of any time zone information.
*
* **Example** (Reading epoch milliseconds)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* const dt = DateTime.makeUnsafe("2024-01-01T00:00:00Z")
* DateTime.toEpochMillis(dt) // => 1704067200000
* ```
*
* @stability stable
* @category converting
* @since 3.6.0
*/
const toEpochMillis = toEpochMillis$1;
/**
* Formats a `DateTime` as a UTC ISO string.
*
* **Details**
*
* Always returns the UTC representation in ISO 8601 format, ignoring any time zone.
*
* **Example** (Formatting DateTime values as ISO strings)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* DateTime.formatIso(DateTime.makeUnsafe("2024-01-01T12:30:45.123Z")) // => "2024-01-01T12:30:45.123Z"
*
* const zoned = DateTime.makeZonedUnsafe("2024-01-01T12:30:45.123Z", {
*   timeZone: "Europe/London"
* })
* DateTime.formatIso(zoned) // => "2024-01-01T12:30:45.123Z"
* ```
*
* @stability stable
* @category formatting
* @since 3.6.0
*/
const formatIso = formatIso$1;
/**
* Formats a `DateTime.Zoned` as a string.
*
* **Details**
*
* It uses the format: `YYYY-MM-DDTHH:mm:ss.sss+HH:MM[Time/Zone]`.
* Named zones use their `id` inside the brackets, preserving aliases as
* described in {@link TimeZone.Named}. Offset zones omit the bracketed name.
*
* **Example** (Formatting zoned DateTime values)
*
* ```ts import.meta.vitest
* import { DateTime } from "effect"
*
* const zoned = DateTime.makeZonedUnsafe("2024-06-15T14:30:45.123Z", {
*   timeZone: "Europe/London"
* })
*
* DateTime.formatIsoZoned(zoned) // => "2024-06-15T15:30:45.123+01:00[Europe/London]"
*
* const offsetZone = DateTime.makeZonedUnsafe("2024-06-15T14:30:45.123Z", {
*   timeZone: DateTime.zoneMakeOffset(3 * 60 * 60 * 1000)
* })
*
* DateTime.formatIsoZoned(offsetZone) // => "2024-06-15T17:30:45.123+03:00"
* ```
*
* @stability stable
* @category formatting
* @since 3.6.0
*/
const formatIsoZoned = formatIsoZoned$1;
export { Equivalence, formatIso, formatIsoZoned, isDateTime, isTimeZone, isTimeZoneNamed, isTimeZoneOffset, isUtc, isZoned, make, makeUnsafe, makeZonedFromString, makeZonedUnsafe, toDateUtc, toEpochMillis, toUtc, zoneFromString, zoneMakeNamed, zoneMakeNamedUnsafe, zoneMakeOffset, zoneToString };
