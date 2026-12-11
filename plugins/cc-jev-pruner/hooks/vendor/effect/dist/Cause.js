import { __exportAll } from "../../_virtual/effect/_rolldown/runtime.js";
import { Service } from "./Context.js";
import { CauseReasonTypeId, CauseTypeId, Die, Done as Done$1, DoneTypeId as DoneTypeId$1, Fail, NoSuchElementError as NoSuchElementError$1, NoSuchElementErrorTypeId as NoSuchElementErrorTypeId$1, causeAnnotate, causeCombine, causeDie, causeEmpty, causeFail, causeFromReasons, done as done$1, isCause as isCause$1, isCauseReason, isDieReason as isDieReason$1, isDone as isDone$1, isFailReason as isFailReason$1, isInterruptReason as isInterruptReason$1, isNoSuchElementError as isNoSuchElementError$1 } from "./internal/core.js";
import { AsyncFiberError as AsyncFiberError$1, AsyncFiberErrorTypeId as AsyncFiberErrorTypeId$1, ExceededCapacityError as ExceededCapacityError$1, ExceededCapacityErrorTypeId as ExceededCapacityErrorTypeId$1, IllegalArgumentError as IllegalArgumentError$1, IllegalArgumentErrorTypeId as IllegalArgumentErrorTypeId$1, TimeoutError as TimeoutError$1, TimeoutErrorTypeId as TimeoutErrorTypeId$1, UnknownError as UnknownError$1, UnknownErrorTypeId as UnknownErrorTypeId$1, causeAnnotations, causeFilterInterruptors, causeInterrupt, causeInterruptors, causeMap, causePretty, causePrettyErrors, causeSquash, findDefect as findDefect$1, findDie as findDie$1, findError as findError$1, findErrorOption as findErrorOption$1, findFail as findFail$1, findInterrupt as findInterrupt$1, hasDies as hasDies$1, hasFails as hasFails$1, hasInterrupts as hasInterrupts$1, hasInterruptsOnly as hasInterruptsOnly$1, isAsyncFiberError as isAsyncFiberError$1, isExceededCapacityError as isExceededCapacityError$1, isIllegalArgumentError as isIllegalArgumentError$1, isTimeoutError as isTimeoutError$1, isUnknownError as isUnknownError$1, makeInterruptReason as makeInterruptReason$1, reasonAnnotations as reasonAnnotations$1 } from "./internal/effect.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Cause.js
/**
* Records the full reason an `Effect` failed.
*
* A `Cause<E>` can contain typed failures, unexpected defects, interruptions,
* and annotations. Keeping those details together lets code inspect or format
* failures without first collapsing them to a single error value. This module
* includes the `Cause` and `Reason` data types, helpers for building and
* checking causes, and small error types used by several Effect APIs.
*
* @stability stable
* @since 2.0.0
*/
var Cause_exports = /* @__PURE__ */ __exportAll({
	AsyncFiberError: () => AsyncFiberError,
	AsyncFiberErrorTypeId: () => AsyncFiberErrorTypeId,
	Done: () => Done,
	DoneTypeId: () => DoneTypeId,
	ExceededCapacityError: () => ExceededCapacityError,
	ExceededCapacityErrorTypeId: () => ExceededCapacityErrorTypeId,
	IllegalArgumentError: () => IllegalArgumentError,
	IllegalArgumentErrorTypeId: () => IllegalArgumentErrorTypeId,
	InterruptorStackTrace: () => InterruptorStackTrace,
	NoSuchElementError: () => NoSuchElementError,
	NoSuchElementErrorTypeId: () => NoSuchElementErrorTypeId,
	ReasonTypeId: () => ReasonTypeId,
	StackTrace: () => StackTrace,
	TimeoutError: () => TimeoutError,
	TimeoutErrorTypeId: () => TimeoutErrorTypeId,
	TypeId: () => TypeId,
	UnknownError: () => UnknownError,
	UnknownErrorTypeId: () => UnknownErrorTypeId,
	annotate: () => annotate,
	annotations: () => annotations,
	combine: () => combine,
	die: () => die,
	done: () => done,
	empty: () => empty,
	fail: () => fail,
	filterInterruptors: () => filterInterruptors,
	findDefect: () => findDefect,
	findDie: () => findDie,
	findError: () => findError,
	findErrorOption: () => findErrorOption,
	findFail: () => findFail,
	findInterrupt: () => findInterrupt,
	fromReasons: () => fromReasons,
	hasDies: () => hasDies,
	hasFails: () => hasFails,
	hasInterrupts: () => hasInterrupts,
	hasInterruptsOnly: () => hasInterruptsOnly,
	interrupt: () => interrupt,
	interruptors: () => interruptors,
	isAsyncFiberError: () => isAsyncFiberError,
	isCause: () => isCause,
	isDieReason: () => isDieReason,
	isDone: () => isDone,
	isExceededCapacityError: () => isExceededCapacityError,
	isFailReason: () => isFailReason,
	isIllegalArgumentError: () => isIllegalArgumentError,
	isInterruptReason: () => isInterruptReason,
	isNoSuchElementError: () => isNoSuchElementError,
	isReason: () => isReason,
	isTimeoutError: () => isTimeoutError,
	isUnknownError: () => isUnknownError,
	makeDieReason: () => makeDieReason,
	makeFailReason: () => makeFailReason,
	makeInterruptReason: () => makeInterruptReason,
	map: () => map,
	pretty: () => pretty,
	prettyErrors: () => prettyErrors,
	reasonAnnotations: () => reasonAnnotations,
	squash: () => squash
});
/**
* Unique brand for `Cause` values, used for runtime type checks via {@link isCause}.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const TypeId = CauseTypeId;
/**
* Unique brand for `Reason` values, used for runtime type checks via {@link isReason}.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const ReasonTypeId = CauseReasonTypeId;
/**
* Checks whether an arbitrary value is a `Cause`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isCause(Cause.fail("error")) // => true
* Cause.isCause("not a cause") // => false
* ```
*
* @stability stable
* @category guards
* @since 2.0.0
*/
const isCause = isCause$1;
/**
* Checks whether an arbitrary value is a `Reason` (`Fail`, `Die`, or `Interrupt`).
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const reason = Cause.fail("error").reasons[0]
* Cause.isReason(reason) // => true
* Cause.isReason("not a reason") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isReason = isCauseReason;
/**
* Narrows a `Reason` to `Fail`.
*
* **When to use**
*
* Use as a predicate for `Array.filter` to pick out typed `Fail` reasons when
* iterating over `cause.reasons`.
*
* **Example** (Filtering fail reasons)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const cause = Cause.fail("error")
* const fails = cause.reasons.filter(Cause.isFailReason)
* fails[0].error // => "error"
* ```
*
* @see {@link isDieReason} — narrow to `Die`
* @see {@link isInterruptReason} — narrow to `Interrupt`
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isFailReason = isFailReason$1;
/**
* Narrows a `Reason` to `Die`.
*
* **When to use**
*
* Use as a predicate for `Array.filter` to pick out `Die` (defect) reasons when
* iterating over `cause.reasons`.
*
* **Example** (Filtering die reasons)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const cause = Cause.die("defect")
* const dies = cause.reasons.filter(Cause.isDieReason)
* dies[0].defect // => "defect"
* ```
*
* @see {@link isFailReason} — narrow to `Fail`
* @see {@link isInterruptReason} — narrow to `Interrupt`
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isDieReason = isDieReason$1;
/**
* Narrows a `Reason` to `Interrupt`.
*
* **When to use**
*
* Use as a predicate for `Array.filter` to pick out `Interrupt` reasons when
* iterating over `cause.reasons`.
*
* **Example** (Filtering interrupt reasons)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const cause = Cause.interrupt(123)
* const interrupts = cause.reasons.filter(Cause.isInterruptReason)
* interrupts[0].fiberId // => 123
* ```
*
* @see {@link isFailReason} — narrow to `Fail`
* @see {@link isDieReason} — narrow to `Die`
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isInterruptReason = isInterruptReason$1;
/**
* Creates a `Cause` from an array of `Reason` values.
*
* **When to use**
*
* Use when you already have individual reasons (e.g. from filtering or
* transforming another cause's `reasons` array) and need to wrap them back
* into a `Cause`.
*
* **Details**
*
* - Returns a new `Cause`.
* - An empty array produces a cause equivalent to `empty`.
*
* **Gotchas**
*
* The `reasons` array is stored as provided. Treat the array as immutable
* after passing it to this function.
*
* **Example** (Building a cause from reasons)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const reasons = [
*   Cause.makeFailReason("err1"),
*   Cause.makeFailReason("err2")
* ]
* Cause.fromReasons(reasons) // => Cause.combine(Cause.fail("err1"), Cause.fail("err2"))
* ```
*
* @see {@link combine} — merge two existing causes
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const fromReasons = causeFromReasons;
/**
* Represents a `Cause` with an empty `reasons` array.
*
* **When to use**
*
* Use to represent the absence of failure when constructing or combining
* causes.
*
* **Details**
*
* Represents the absence of failure. Combining any cause with `empty` via
* {@link combine} returns the original cause unchanged.
*
* **Example** (Combining with the empty cause)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.combine(Cause.empty, Cause.fail("boom")) // => Cause.fail("boom")
* ```
*
* @see {@link combine} for merging causes where `empty` acts as the identity
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const empty = causeEmpty;
/**
* Creates a `Cause` containing a single `Fail` reason with the
* given typed error.
*
* **When to use**
*
* Use to construct a cause from an expected typed error.
*
* **Example** (Creating a fail cause)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.fail("Something went wrong") // => Cause.fromReasons([Cause.makeFailReason("Something went wrong")])
* ```
*
* @see {@link die} — for untyped defects
* @see {@link interrupt} — for fiber interruptions
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const fail = causeFail;
/**
* Creates a `Cause` containing a single `Die` reason with the
* given defect.
*
* **When to use**
*
* Use to construct a cause from an untyped defect or unexpected thrown value.
*
* **Example** (Creating a die cause)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.die("Unexpected") // => Cause.fromReasons([Cause.makeDieReason("Unexpected")])
* ```
*
* @see {@link fail} — for typed errors
* @see {@link interrupt} — for fiber interruptions
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const die = causeDie;
/**
* Creates a `Cause` containing a single `Interrupt` reason,
* optionally carrying the interrupting fiber's ID.
*
* **Example** (Creating an interrupt cause)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.interrupt(123) // => Cause.fromReasons([Cause.makeInterruptReason(123)])
* ```
*
* @see {@link fail} — for typed errors
* @see {@link die} — for untyped defects
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const interrupt = causeInterrupt;
/**
* Creates a standalone `Fail` reason (not wrapped in a `Cause`).
*
* **When to use**
*
* Use when constructing a standalone typed failure reason for
* {@link fromReasons} or direct comparison.
*
* **Example** (Creating a Fail reason)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.makeFailReason("error") // => Cause.fail("error").reasons[0]
* ```
*
* @see {@link makeDieReason} — create a `Die` reason
* @see {@link makeInterruptReason} — create an `Interrupt` reason
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeFailReason = (error) => new Fail(error);
/**
* Creates a standalone `Die` reason (not wrapped in a `Cause`).
*
* **When to use**
*
* Use when constructing a standalone defect reason for {@link fromReasons} or
* direct comparison.
*
* **Example** (Creating a Die reason)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.makeDieReason("bug") // => Cause.die("bug").reasons[0]
* ```
*
* @see {@link makeFailReason} — create a `Fail` reason
* @see {@link makeInterruptReason} — create an `Interrupt` reason
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeDieReason = (defect) => new Die(defect);
/**
* Creates a standalone `Interrupt` reason (not wrapped in a `Cause`),
* optionally carrying the interrupting fiber's ID.
*
* **When to use**
*
* Use when constructing a standalone interrupt reason for {@link fromReasons}
* or direct comparison.
*
* **Example** (Creating an Interrupt reason)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.makeInterruptReason(42) // => Cause.interrupt(42).reasons[0]
* ```
*
* @see {@link makeFailReason} — create a `Fail` reason
* @see {@link makeDieReason} — create a `Die` reason
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const makeInterruptReason = makeInterruptReason$1;
/**
* Returns `true` if every reason in the cause is an `Interrupt` (and
* there is at least one reason).
*
* **When to use**
*
* Use when you need to detect failures caused only by interruption.
*
* **Example** (Checking interrupt-only causes)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.hasInterruptsOnly(Cause.interrupt(123)) // => true
* Cause.hasInterruptsOnly(Cause.fail("error")) // => false
* Cause.hasInterruptsOnly(Cause.empty) // => false
* ```
*
* @see {@link hasInterrupts} — `true` if the cause contains *any* interrupts
*
* @stability stable
* @category predicates
* @since 4.0.0
*/
const hasInterruptsOnly = hasInterruptsOnly$1;
/**
* Transforms the typed error values inside a `Cause` using the
* provided function. Only `Fail` reasons are affected; `Die` and `Interrupt`
* reasons pass through unchanged.
*
* **When to use**
*
* Use to transform expected typed failures while preserving defects and
* interruptions unchanged.
*
* **Details**
*
* If at least one `Fail` reason exists, this returns a new `Cause`
* containing the mapped failures. If the cause has no `Fail` reasons, the
* original cause is returned unchanged.
*
* **Example** (Mapping errors to uppercase)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const cause = Cause.fail("error")
* const mapped = Cause.map(cause, (e) => e.toUpperCase())
* const reason = mapped.reasons[0]
* if (Cause.isFailReason(reason)) {
*   reason.error // => "ERROR"
* }
* ```
*
* @stability stable
* @category mapping
* @since 2.0.0
*/
const map = causeMap;
/**
* Merges two causes into a single cause whose `reasons` array is the union
* of both inputs (de-duplicated by value equality).
*
* **When to use**
*
* Use to merge independent causes into one structured failure value.
*
* **Details**
*
* - Combining with `empty` returns the other cause unchanged.
* - If the result is structurally equal to `self`, `self` is returned
*   (referential shortcut).
*
* **Example** (Combining two causes)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const combined = Cause.combine(Cause.fail("error1"), Cause.fail("error2"))
* combined // => Cause.fromReasons([Cause.makeFailReason("error1"), Cause.makeFailReason("error2")])
* ```
*
* @see {@link fromReasons} — build a cause from an array of reasons
* @see {@link empty} for the identity cause used when combining
*
* @stability stable
* @category combining
* @since 4.0.0
*/
const combine = causeCombine;
/**
* Collapses a `Cause` into a single `unknown` value, picking the "most
* important" failure in this order:
*
* **When to use**
*
* Use to collapse a structured cause to the single value that synchronous and
* promise runners would throw.
*
* **Details**
*
* 1. First `Fail` error (the `E` value)
* 2. First `Die` defect
* 3. A generic `Error("All fibers interrupted without error")` for interrupt-only causes
* 4. A generic `Error("Empty cause")` for `empty`
*
* This is the function used by `Effect.runPromise` and `Effect.runSync` to
* decide what to throw.
*
* **Gotchas**
*
* This function is lossy. Use {@link prettyErrors} or iterate `cause.reasons`
* when you need all failures.
*
* **Example** (Squashing a cause)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.squash(Cause.fail("error")) // => "error"
* Cause.squash(Cause.die("defect")) // => "defect"
* ```
*
* @see {@link prettyErrors} — non-lossy conversion to `Array<Error>`
* @see {@link pretty} — human-readable string rendering
*
* @stability stable
* @category destructors
* @since 2.0.0
*/
const squash = causeSquash;
/**
* Returns `true` if the cause contains at least one `Fail` reason.
*
* **When to use**
*
* Use to check whether a cause includes typed failures before extracting,
* mapping, or rendering them.
*
* **Example** (Checking for typed errors)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.hasFails(Cause.fail("error")) // => true
* Cause.hasFails(Cause.die("defect")) // => false
* ```
*
* @see {@link hasDies} — check for defects
* @see {@link hasInterrupts} — check for interruptions
*
* @stability stable
* @category predicates
* @since 4.0.0
*/
const hasFails = hasFails$1;
/**
* Returns a `Result` whose success value is the first `Fail` reason in
* the cause, including its annotations. If the cause has no `Fail` reason, the
* failure value is the original cause narrowed to `Cause<never>`, because it
* contains no typed error reasons.
*
* **When to use**
*
* Use when you need the full `Fail` reason from a `Cause`, including
* annotations.
*
* **Example** (Extracting the first Fail reason)
*
* ```ts import.meta.vitest
* import { Cause, Result } from "effect"
*
* Cause.findFail(Cause.fail("error")) // => Result.succeed(Cause.makeFailReason("error"))
* ```
*
* @see {@link findError} — extract the unwrapped `E` value
* @see {@link findDie} — extract the first `Die` reason
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const findFail = findFail$1;
/**
* Returns a `Result` whose success value is the first typed error value `E`
* from a `Fail` reason in the cause. If the cause has no `Fail` reason,
* the failure value is the original cause narrowed to `Cause<never>`, because
* it contains no typed error reasons.
*
* **When to use**
*
* Use when you need the first typed error value from a `Cause` as a `Result`
* that preserves the original cause when no match is found.
*
* **Example** (Extracting the first error value)
*
* ```ts import.meta.vitest
* import { Cause, Result } from "effect"
*
* Cause.findError(Cause.fail("error")) // => Result.succeed("error")
* ```
*
* @see {@link findFail} — extract the full `Fail` reason
* @see {@link findErrorOption} — `Option`-based variant
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const findError = findError$1;
/**
* Returns the first typed error value `E` from a cause wrapped in
* `Option.some`, or `Option.none` if no `Fail` reason exists.
*
* **When to use**
*
* Use when you need the first typed error value from a `Cause` as an `Option`,
* discarding the original cause.
*
* **Example** (Extracting an error as Option)
*
* ```ts import.meta.vitest
* import { Cause, Option } from "effect"
*
* Cause.findErrorOption(Cause.fail("error")) // => Option.some("error")
* Cause.findErrorOption(Cause.die("defect")) // => Option.none()
* ```
*
* @see {@link findError} — `Result`-based variant
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const findErrorOption = findErrorOption$1;
/**
* Returns `true` if the cause contains at least one `Die` reason.
*
* **When to use**
*
* Use to check whether a cause includes defects before extracting or rendering
* them.
*
* **Example** (Checking for defects)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.hasDies(Cause.die("defect")) // => true
* Cause.hasDies(Cause.fail("error")) // => false
* ```
*
* @see {@link hasFails} — check for typed errors
* @see {@link hasInterrupts} — check for interruptions
*
* @stability stable
* @category predicates
* @since 4.0.0
*/
const hasDies = hasDies$1;
/**
* Returns a `Result` whose success value is the first `Die` reason in
* the cause, including its annotations. If the cause has no `Die` reason, the
* failure value is the original cause.
*
* **When to use**
*
* Use when you need the full `Die` reason from a `Cause`, including
* annotations.
*
* **Example** (Extracting the first Die reason)
*
* ```ts import.meta.vitest
* import { Cause, Result } from "effect"
*
* Cause.findDie(Cause.die("defect")) // => Result.succeed(Cause.makeDieReason("defect"))
* ```
*
* @see {@link findDefect} — extract the unwrapped defect value
* @see {@link findFail} — extract the first `Fail` reason
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const findDie = findDie$1;
/**
* Returns a `Result` whose success value is the first defect value from a
* `Die` reason in the cause. If the cause has no `Die` reason, the
* failure value is the original cause.
*
* **When to use**
*
* Use when you need the first defect value from a `Cause` as a `Result`,
* without the full `Die` reason.
*
* **Example** (Extracting the first defect)
*
* ```ts import.meta.vitest
* import { Cause, Result } from "effect"
*
* Cause.findDefect(Cause.die("defect")) // => Result.succeed("defect")
* ```
*
* @see {@link findDie} — extract the full `Die` reason
* @see {@link findError} — extract the first typed error
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const findDefect = findDefect$1;
/**
* Returns `true` if the cause contains at least one `Interrupt` reason.
*
* **Example** (Checking for interruptions)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.hasInterrupts(Cause.interrupt(123)) // => true
* Cause.hasInterrupts(Cause.fail("error")) // => false
* ```
*
* @see {@link hasInterruptsOnly} — `true` only when *all* reasons are interrupts
* @see {@link hasFails} — check for typed errors
* @see {@link hasDies} — check for defects
*
* @stability stable
* @category predicates
* @since 4.0.0
*/
const hasInterrupts = hasInterrupts$1;
/**
* Returns a `Result` whose success value is the first `Interrupt` reason
* in the cause, including its annotations. If the cause has no `Interrupt`
* reason, the failure value is the original cause.
*
* **When to use**
*
* Use when you need the first `Interrupt` reason from a `Cause`, including the
* fiber ID and annotations.
*
* **Example** (Extracting the first interrupt)
*
* ```ts import.meta.vitest
* import { Cause, Result } from "effect"
*
* Cause.findInterrupt(Cause.interrupt(42)) // => Result.succeed(Cause.makeInterruptReason(42))
* ```
*
* @see {@link interruptors} — collect all interrupting fiber IDs as a `Set`
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const findInterrupt = findInterrupt$1;
/**
* Collects the defined fiber IDs from all `Interrupt` reasons in the
* cause into a `ReadonlySet`. Interrupt reasons without a `fiberId` are
* ignored. Returns an empty set when the cause has no interrupting fiber IDs.
*
* **When to use**
*
* Use when you need interrupting fiber IDs as a set, with absence represented
* as an empty set.
*
* **Example** (Collecting interruptors)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* const cause = Cause.combine(
*   Cause.interrupt(1),
*   Cause.interrupt(2)
* )
*
* Cause.interruptors(cause) // => new Set([1, 2])
* ```
*
* @see {@link filterInterruptors} — `Result`-based variant
*
* @stability stable
* @category getters
* @since 2.0.0
*/
const interruptors = causeInterruptors;
/**
* Returns a `Result` whose success value is the set of defined fiber IDs from
* the cause's `Interrupt` reasons. If the cause has no `Interrupt`
* reason, the failure value is the original cause.
*
* **When to use**
*
* Use when you need absence of interrupt reasons to fail with the original
* cause.
*
* **Gotchas**
*
* Interrupt reasons without a `fiberId` still count as interrupts, so the
* function succeeds with an empty `Set` when every interrupt reason has an
* undefined fiber ID.
*
* **Example** (Extracting interruptors with Result)
*
* ```ts import.meta.vitest
* import { Cause, Result } from "effect"
*
* Cause.filterInterruptors(Cause.interrupt(1)) // => Result.succeed(new Set([1]))
* ```
*
* @see {@link interruptors} — always-succeeding variant
*
* @stability stable
* @category filtering
* @since 4.0.0
*/
const filterInterruptors = causeFilterInterruptors;
/**
* Converts a `Cause` into an `Array<Error>` suitable for logging or
* rethrowing.
*
* **When to use**
*
* Use to convert every renderable failure in a cause into individual `Error`
* values before logging or rethrowing.
*
* **Details**
*
* Each `Fail` and `Die` reason is converted into a standard
* `Error`:
*
* - **Objects / Error instances** — `message`, `name`, `stack`, and `cause`
*   are preserved. Extra enumerable properties are copied. Stack traces are
*   cleaned up and enriched with span annotations when available.
* - **Strings** — used directly as the `Error` message.
* - **Other primitives** (`null`, `undefined`, numbers, …) — wrapped in an
*   `Error` with message `"Unknown error: <value>"`.
*
* `Interrupt` reasons are collected separately. If the cause contains
* **only** interrupts (no `Fail` or `Die`), a single `InterruptError` is
* returned whose `cause` lists the interrupting fiber IDs.
*
* An empty cause returns an empty array.
*
* **Example** (Converting a cause to errors)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.prettyErrors(Cause.fail(new Error("boom")))[0].message // => "boom"
* ```
*
* @see {@link pretty} — renders the cause as a single string
* @see {@link squash} — lossy collapse to a single thrown value
*
* @stability stable
* @category formatting
* @since 3.2.0
*/
const prettyErrors = causePrettyErrors;
/**
* Formats a `Cause` as a human-readable string for logging or debugging.
*
* **When to use**
*
* Use to render a whole cause as one human-readable string for logs or
* diagnostics.
*
* **Details**
*
* Delegates to {@link prettyErrors} to convert each reason to an `Error`,
* then joins their stack traces with newlines. Nested `Error.cause` chains
* are rendered inline with indentation:
*
* ```text
* ErrorName: message
*     at ...
*     at ... {
*   [cause]: NestedError: message
*       at ...
* }
* ```
*
* Span annotations are appended to the relevant stack frames when available.
*
* **Gotchas**
*
* Rendering an empty cause produces an empty string because there are no
* errors to render.
*
* **Example** (Rendering a cause)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.pretty(Cause.fail("something went wrong")).includes("something went wrong") // => true
* ```
*
* @see {@link prettyErrors} — get the individual `Error` instances
*
* @stability stable
* @category formatting
* @since 2.0.0
*/
const pretty = causePretty;
/**
* Checks whether an arbitrary value is a `NoSuchElementError`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isNoSuchElementError(new Cause.NoSuchElementError()) // => true
* Cause.isNoSuchElementError("nope") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isNoSuchElementError = isNoSuchElementError$1;
/**
* Unique brand for `NoSuchElementError`.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const NoSuchElementErrorTypeId = NoSuchElementErrorTypeId$1;
/**
* Constructs a `NoSuchElementError` with an optional message.
*
* **When to use**
*
* Use to create the error value for APIs that intentionally fail when an
* expected element is absent.
*
* **Example** (Creating a NoSuchElementError)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* new Cause.NoSuchElementError("Element not found").message // => "Element not found"
* ```
*
* @see {@link isNoSuchElementError} for checking unknown values
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const NoSuchElementError = NoSuchElementError$1;
/**
* Checks whether an arbitrary value is a `Done` signal.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isDone(Cause.Done()) // => true
* Cause.isDone("not done") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isDone = isDone$1;
/**
* Unique brand for `Done` values.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const DoneTypeId = DoneTypeId$1;
/**
* Creates a `Done` signal with an optional value.
*
* **When to use**
*
* Use when you need to construct a low-level pull completion signal directly.
*
* @see {@link done} — create a failing `Effect` with `Done`
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const Done = Done$1;
/**
* Creates an Effect that fails with a `Done` error. Shorthand for
* `Effect.fail(Cause.Done(value))`.
*
* **When to use**
*
* Use when you model stream or queue completion through the error channel.
*
* **Example** (Failing with Done)
*
* ```ts import.meta.vitest
* import { Cause, Effect, Exit } from "effect"
*
* const program = Cause.done("finished")
*
* await Effect.runPromiseExit(program) // => Exit.fail(Cause.Done("finished"))
* ```
*
* @see {@link Done} — create the signal value without an Effect
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const done = done$1;
/**
* Unique brand for `TimeoutError`.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const TimeoutErrorTypeId = TimeoutErrorTypeId$1;
/**
* Checks whether an arbitrary value is a `TimeoutError`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isTimeoutError(new Cause.TimeoutError()) // => true
* Cause.isTimeoutError("nope") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isTimeoutError = isTimeoutError$1;
/**
* Constructs a `TimeoutError` with an optional message.
*
* **Example** (Creating a TimeoutError)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* new Cause.TimeoutError("Operation timed out").message // => "Operation timed out"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const TimeoutError = TimeoutError$1;
/**
* Unique brand for `IllegalArgumentError`.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const IllegalArgumentErrorTypeId = IllegalArgumentErrorTypeId$1;
/**
* Checks whether an arbitrary value is an `IllegalArgumentError`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isIllegalArgumentError(new Cause.IllegalArgumentError()) // => true
* Cause.isIllegalArgumentError("nope") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isIllegalArgumentError = isIllegalArgumentError$1;
/**
* Constructs an `IllegalArgumentError` with an optional message.
*
* **Example** (Creating an IllegalArgumentError)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* new Cause.IllegalArgumentError("Invalid argument").message // => "Invalid argument"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const IllegalArgumentError = IllegalArgumentError$1;
/**
* Checks whether an arbitrary value is an `ExceededCapacityError`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isExceededCapacityError(new Cause.ExceededCapacityError()) // => true
* Cause.isExceededCapacityError("nope") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isExceededCapacityError = isExceededCapacityError$1;
/**
* Unique brand for `ExceededCapacityError`.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const ExceededCapacityErrorTypeId = ExceededCapacityErrorTypeId$1;
/**
* Constructs an `ExceededCapacityError` with an optional message.
*
* **When to use**
*
* Use to create the error value for bounded-resource capacity failures.
*
* **Example** (Creating an ExceededCapacityError)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* new Cause.ExceededCapacityError("Queue full").message // => "Queue full"
* ```
*
* @see {@link isExceededCapacityError} for checking unknown values
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const ExceededCapacityError = ExceededCapacityError$1;
/**
* Unique brand present on `AsyncFiberError` values and used by
* `isAsyncFiberError` for runtime checks.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const AsyncFiberErrorTypeId = AsyncFiberErrorTypeId$1;
/**
* Checks whether an arbitrary value is an `AsyncFiberError`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause, Effect } from "effect"
*
* const fiber = Effect.runFork(Effect.void)
*
* const error = new Cause.AsyncFiberError(fiber)
* Cause.isAsyncFiberError(error) // => true
* Cause.isAsyncFiberError("nope") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isAsyncFiberError = isAsyncFiberError$1;
/**
* Constructs an `AsyncFiberError` for a fiber that could not be resolved
* synchronously.
*
* **When to use**
*
* Use to create the error value for a fiber that could not be completed by a
* synchronous runner.
*
* **Example** (Creating an AsyncFiberError)
*
* ```ts import.meta.vitest
* import { Cause, Effect } from "effect"
*
* const fiber = Effect.runFork(Effect.void)
*
* new Cause.AsyncFiberError(fiber).message // => "An asynchronous Effect was executed with Effect.runSync"
* ```
*
* @see {@link isAsyncFiberError} for checking unknown values
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const AsyncFiberError = AsyncFiberError$1;
/**
* Unique brand for `UnknownError`.
*
* @stability stable
* @category type IDs
* @since 4.0.0
*/
const UnknownErrorTypeId = UnknownErrorTypeId$1;
/**
* Checks whether an arbitrary value is an `UnknownError`.
*
* **Example** (Checking the runtime type)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* Cause.isUnknownError(new Cause.UnknownError("x")) // => true
* Cause.isUnknownError("nope") // => false
* ```
*
* @stability stable
* @category guards
* @since 4.0.0
*/
const isUnknownError = isUnknownError$1;
/**
* Constructs an `UnknownError`. The first argument is the original
* cause (stored in `Error.cause`); the second is an optional human-readable
* message.
*
* **Example** (Creating an UnknownError)
*
* ```ts import.meta.vitest
* import { Cause } from "effect"
*
* new Cause.UnknownError({ raw: true }, "Unexpected value").message // => "Unexpected value"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const UnknownError = UnknownError$1;
/**
* Attaches metadata to every reason in a `Cause`.
*
* **When to use**
*
* Use to attach diagnostic metadata to every reason in a cause.
*
* **Details**
*
* Annotations are stored as a `Context` on each reason and can be
* retrieved later via {@link reasonAnnotations} or {@link annotations}.
* The runtime attaches stack traces without overwriting existing annotations.
*
* - Returns a new `Cause`.
* - By default, existing keys are preserved. Pass `{ overwrite: true }` to
*   replace them.
*
* **Example** (Annotating a cause)
*
* ```ts import.meta.vitest
* import { Cause, Context } from "effect"
*
* class RequestId extends Context.Service<RequestId, string>()("RequestId") {}
*
* const annotated = Cause.annotate(Cause.fail("error"), Context.make(RequestId, "req-1"))
* Context.getOrUndefined(Cause.annotations(annotated), RequestId) // => "req-1"
* ```
*
* @see {@link annotations} for reading merged annotations from a cause
* @see {@link reasonAnnotations} for reading annotations from a single reason
*
* @stability stable
* @category annotations
* @since 4.0.0
*/
const annotate = causeAnnotate;
/**
* Reads the annotations from a single `Reason` as a `Context`.
*
* **When to use**
*
* Use when you need tracing metadata (e.g. `StackTrace`) from
* a specific reason rather than the whole cause.
*
* **Example** (Reading reason annotations)
*
* ```ts import.meta.vitest
* import { Cause, Context } from "effect"
*
* class RequestId extends Context.Service<RequestId, string>()("RequestId") {}
*
* const reason = Cause.makeFailReason("error")
* const annotated = reason.annotate(Context.make(RequestId, "req-1"))
*
* Context.getOrUndefined(Cause.reasonAnnotations(annotated), RequestId) // => "req-1"
* ```
*
* @see {@link annotations} — merged annotations from all reasons in a cause
*
* @stability stable
* @category annotations
* @since 4.0.0
*/
const reasonAnnotations = reasonAnnotations$1;
/**
* Reads the merged annotations from all reasons in a `Cause`.
*
* **When to use**
*
* Use to read diagnostic metadata merged from the whole cause.
*
* **Gotchas**
*
* When multiple reasons contain the same annotation key, the value from the
* later reason wins.
*
* **Example** (Reading merged annotations)
*
* ```ts import.meta.vitest
* import { Cause, Context } from "effect"
*
* class RequestId extends Context.Service<RequestId, string>()("RequestId") {}
*
* const cause = Cause.annotate(
*   Cause.fail("error"),
*   Context.make(RequestId, "req-1")
* )
*
* Context.getOrUndefined(Cause.annotations(cause), RequestId) // => "req-1"
* ```
*
* @see {@link reasonAnnotations} — annotations from a single reason
*
* @stability stable
* @category annotations
* @since 4.0.0
*/
const annotations = causeAnnotations;
/**
* Context annotation used to store the stack frame captured at the point of failure.
*
* **When to use**
*
* Use to read the failure stack-frame annotation from a `Reason` when building
* diagnostics, logging, or custom cause renderers.
*
* **Details**
*
* The runtime annotates every reason with this when a stack frame is
* available. Retrieve it via
* `Context.get(Cause.reasonAnnotations(reason), Cause.StackTrace)`.
*
* @see {@link reasonAnnotations} for reading annotations from a single reason
* @see {@link annotations} for reading merged annotations from a cause
* @see {@link InterruptorStackTrace} for the interrupt-specific stack-frame annotation
*
* @stability stable
* @category services
* @since 4.0.0
*/
var StackTrace = class extends (/*#__PURE__*/ Service()("effect/Cause/StackTrace")) {};
/**
* Context annotation used to store the stack frame captured at the point of
* interruption.
*
* **When to use**
*
* Use when you need the stack-frame annotation used by interrupt-only cause
* rendering.
*
* **Details**
*
* Similar to `StackTrace` but specific to `Interrupt` reasons.
*
* @see {@link StackTrace} for stack frames attached to failures
* @see {@link reasonAnnotations} for reading annotations from a single reason
* @see {@link annotate} for attaching annotations to a cause
*
* @stability stable
* @category services
* @since 4.0.0
*/
var InterruptorStackTrace = class extends (/*#__PURE__*/ Service()("effect/Cause/InterruptorStackTrace")) {};
export { AsyncFiberError, AsyncFiberErrorTypeId, Cause_exports, Done, DoneTypeId, ExceededCapacityError, ExceededCapacityErrorTypeId, IllegalArgumentError, IllegalArgumentErrorTypeId, InterruptorStackTrace, NoSuchElementError, NoSuchElementErrorTypeId, ReasonTypeId, StackTrace, TimeoutError, TimeoutErrorTypeId, TypeId, UnknownError, UnknownErrorTypeId, annotate, annotations, combine, die, done, empty, fail, filterInterruptors, findDefect, findDie, findError, findErrorOption, findFail, findInterrupt, fromReasons, hasDies, hasFails, hasInterrupts, hasInterruptsOnly, interrupt, interruptors, isAsyncFiberError, isCause, isDieReason, isDone, isExceededCapacityError, isFailReason, isIllegalArgumentError, isInterruptReason, isNoSuchElementError, isReason, isTimeoutError, isUnknownError, makeDieReason, makeFailReason, makeInterruptReason, map, pretty, prettyErrors, reasonAnnotations, squash };
