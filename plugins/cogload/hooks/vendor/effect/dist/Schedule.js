import { done } from "./Cause.js";
import { Reference } from "./Context.js";
import { fromInputUnsafe, zero } from "./Duration.js";
import { constant, dual, identity } from "./Function.js";
import { isEffect } from "./internal/core.js";
import { as, catchCause, clockWith, failCause, flatMap, map, sleep, succeed, suspend } from "./internal/effect.js";
import { pipeArguments } from "./Pipeable.js";
import { hasProperty } from "./Predicate.js";
import { matchEffect } from "./Pull.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Schedule.js
const TypeId = "~effect/Schedule";
/**
* Context reference containing metadata for the currently running schedule step.
*
* **Details**
*
* Repeat, retry, stream, and channel scheduling operations provide this service
* to effects run between schedule steps. The default value contains undefined
* input and output values, zero duration, and zeroed timing fields before any
* schedule step has produced metadata.
*
* @stability stable
* @category services
* @since 4.0.0
*/
const CurrentMetadata = /*#__PURE__*/ Reference("effect/Schedule/CurrentMetadata", { defaultValue: /*#__PURE__*/ constant({
	input: void 0,
	output: void 0,
	duration: zero,
	attempt: 0,
	start: 0,
	now: 0,
	elapsed: 0,
	elapsedSincePrevious: 0
}) });
const ScheduleProto = {
	[TypeId]: {
		_Out: identity,
		_In: identity,
		_Env: identity
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
/**
* Type guard that checks if a value is a Schedule.
*
* **Example** (Checking for schedules)
*
* ```ts import.meta.vitest
* import { Schedule } from "effect"
*
* const schedule = Schedule.exponential("100 millis")
* const notSchedule = { foo: "bar" }
*
* Schedule.isSchedule(schedule) // => true
* Schedule.isSchedule(notSchedule) // => false
* Schedule.isSchedule(null) // => false
* Schedule.isSchedule(undefined) // => false
* ```
*
* @stability stable
* @category guards
* @since 2.0.0
*/
const isSchedule = (u) => hasProperty(u, TypeId);
/**
* Creates a Schedule from a step function that returns a Pull.
*
* **Example** (Creating a custom schedule from a step function)
*
* ```ts import.meta.vitest
* import { Cause, Duration, Effect, Schedule } from "effect"
*
* const schedule = Schedule.fromStep(Effect.sync(() => {
*   let count = 0
*
*   return (_now: number, _input: string) => {
*     if (count >= 3) {
*       return Cause.done(count)
*     }
*     return Effect.succeed([count++, Duration.millis(100)] as [number, Duration.Duration])
*   }
* }))
*
* const program = Effect.gen(function*() {
*   const step = yield* Schedule.toStep(schedule)
*   const [output] = yield* step(0, "input")
*   return output
* })
*
* await Effect.runPromise(program) // => 0
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const fromStep = (step) => {
	const self = Object.create(ScheduleProto);
	self.step = step;
	return self;
};
const metadataFn = () => {
	let n = 0;
	let previous;
	let start;
	return (now, input) => {
		if (start === void 0) start = now;
		const elapsed = now - start;
		const elapsedSincePrevious = previous === void 0 ? 0 : now - previous;
		previous = now;
		return {
			input,
			attempt: ++n,
			start,
			now,
			elapsed,
			elapsedSincePrevious
		};
	};
};
/**
* Creates a Schedule from a step function that receives metadata about the schedule's execution.
*
* **Example** (Creating a metadata-aware schedule)
*
* ```ts import.meta.vitest
* import { Cause, Duration, Effect, Schedule } from "effect"
*
* const firstThreeInputs = Schedule.fromStepWithMetadata(Effect.succeed((metadata: Schedule.InputMetadata<string>) => {
*   if (metadata.attempt > 3) {
*     return Cause.done("finished")
*   }
*
*   return Effect.succeed([
*     `attempt ${metadata.attempt}: ${metadata.input}`,
*     Duration.millis(250)
*   ] as [string, Duration.Duration])
* }))
*
* const program = Effect.gen(function*() {
*   const step = yield* Schedule.toStep(firstThreeInputs)
*   const [output] = yield* step(0, "input")
*   return output
* })
*
* await Effect.runPromise(program) // => "attempt 1: input"
* ```
*
* @stability stable
* @category constructors
* @since 4.0.0
*/
const fromStepWithMetadata = (step) => fromStep(map(step, (f) => {
	const meta = metadataFn();
	return (now, input) => f(meta(now, input));
}));
/**
* Extracts the step function from a Schedule.
*
* **Example** (Extracting a schedule step function)
*
* ```ts import.meta.vitest
* import { Duration, Effect, Schedule } from "effect"
*
* // Extract step function from an existing schedule
* const schedule = Schedule.exponential("100 millis").pipe(Schedule.upTo({ times: 3 }))
*
* const program = Effect.gen(function*() {
*   const stepFn = yield* Schedule.toStep(schedule)
*
*   // Use the step function directly for custom logic. The timestamp is
*   // supplied by the caller, so tests can pass a deterministic value.
*   const now = 0
*   return yield* stepFn(now, "input")
* })
*
* await Effect.runPromise(program) // => [Duration.millis(100), Duration.millis(100)]
* ```
*
* @stability stable
* @category destructors
* @since 4.0.0
*/
const toStep = (schedule) => catchCause(schedule.step, (cause) => succeed(() => failCause(cause)));
/**
* Extracts a step function from a `Schedule` that sleeps for each computed
* delay and returns metadata for the completed step.
*
* **When to use**
*
* Use to drive a schedule manually while preserving the computed output,
* delay, input, attempt, and elapsed timing metadata for each step.
*
* **Details**
*
* The returned step reads the current time from `Clock` when invoked, calls the
* schedule step with that timestamp and input, sleeps for the returned
* duration, and then yields `Metadata`.
*
* @see {@link toStep} for manually supplying the timestamp and handling the returned delay yourself
* @see {@link toStepWithSleep} for the same automatic sleeping behavior when only the schedule output is needed
*
* @stability stable
* @category destructors
* @since 4.0.0
*/
const toStepWithMetadata = (schedule) => clockWith((clock) => map(toStep(schedule), (step) => {
	const metaFn = metadataFn();
	return (input) => suspend(() => {
		const now = clock.currentTimeMillisUnsafe();
		return flatMap(step(now, input), ([output, duration]) => {
			const meta = metaFn(now, input);
			meta.output = output;
			meta.duration = duration;
			return as(sleep(duration), meta);
		});
	});
}));
/**
* Returns a new `Schedule` that outputs the inputs of the specified schedule.
*
* **Example** (Passing inputs through as outputs)
*
* ```ts import.meta.vitest
* import { Effect, Schedule } from "effect"
*
* const inputSchedule = Schedule.passthrough(
*   Schedule.exponential("100 millis").pipe(Schedule.upTo({ times: 3 }))
* )
* const program = Effect.gen(function*() {
*   const step = yield* Schedule.toStep(inputSchedule)
*   const [output] = yield* step(0, "input")
*   return output
* })
*
* await Effect.runPromise(program) // => "input"
* ```
*
* @stability stable
* @category mapping
* @since 2.0.0
*/
const passthrough = (self) => fromStep(map(toStep(self), (step) => (now, input) => matchEffect(step(now, input), {
	onSuccess: (result) => succeed([input, result[1]]),
	onFailure: failCause,
	onDone: () => done(input)
})));
/**
* Returns a `Schedule` which can only be stepped the specified number of
* `times` before it terminates.
*
* **When to use**
*
* Use when you need a counter schedule with no additional delay.
*
* **Gotchas**
*
* `recurs(n)` counts schedule recurrences, not the first evaluation of the
* effect being repeated or retried. For retrying, this means one initial
* attempt plus at most `n` retries.
*
* **Example** (Limiting recurrences)
*
* ```ts import.meta.vitest
* import { Effect, Schedule } from "effect"
* import { TestClock } from "effect/testing"
*
* const executions: Array<number> = []
* const program = Effect.sync(() => executions.push(executions.length + 1)).pipe(
*   Effect.repeat(Schedule.recurs(3)),
*   Effect.as(executions)
* )
*
* await Effect.runPromise(Effect.provide(program, TestClock.layer())) // => [1, 2, 3, 4]
* ```
*
* @see {@link upTo} for limiting an existing schedule
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const recurs = (times) => while_(forever, ({ attempt }) => succeed(attempt <= times));
/**
* Returns a schedule that recurs continuously, each repetition spaced the
* specified duration from the last run.
*
* **When to use**
*
* Use when each delay should start after the previous action completes.
*
* **Example** (Repeating with fixed spacing)
*
* ```ts import.meta.vitest
* import { Duration, Effect, Schedule } from "effect"
*
* const program = Effect.gen(function*() {
*   const step = yield* Schedule.toStep(Schedule.spaced("2 seconds"))
*   return yield* step(0, undefined)
* })
*
* await Effect.runPromise(program) // => [0, Duration.seconds(2)]
* ```
*
* @see {@link fixed} for recurrence aligned to a regular cadence
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const spaced = (duration) => {
	const decoded = fromInputUnsafe(duration);
	return fromStepWithMetadata(succeed((meta) => succeed([meta.attempt - 1, decoded])));
};
const while_ = /*#__PURE__*/ dual(2, (self, predicate) => fromStep(map(toStep(self), (step) => {
	const meta = metadataFn();
	return (now, input) => flatMap(step(now, input), (result) => {
		const [output, duration] = result;
		const eff = predicate({
			...meta(now, input),
			output,
			duration
		});
		return flatMap(isEffect(eff) ? eff : succeed(eff), (check) => check ? succeed(result) : done(output));
	});
})));
/**
* Returns a new `Schedule` that will recur forever.
*
* **Details**
*
* The output of the schedule is the current count of its repetitions thus far
* (i.e. `0, 1, 2, ...`).
*
* **Example** (Repeating forever)
*
* ```ts import.meta.vitest
* import { Effect, Schedule } from "effect"
* import { TestClock } from "effect/testing"
*
* const executions: Array<number> = []
* const schedule = Schedule.forever.pipe(Schedule.upTo({ times: 2 }))
* const program = Effect.sync(() => executions.push(executions.length + 1)).pipe(
*   Effect.repeat(schedule),
*   Effect.as(executions)
* )
*
* await Effect.runPromise(Effect.provide(program, TestClock.layer())) // => [1, 2, 3]
* ```
*
* @stability stable
* @category constructors
* @since 2.0.0
*/
const forever = /*#__PURE__*/ spaced(zero);
export { CurrentMetadata, forever, fromStep, fromStepWithMetadata, isSchedule, passthrough, recurs, spaced, toStep, toStepWithMetadata, while_ as while };
