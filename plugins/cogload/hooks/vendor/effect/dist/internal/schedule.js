import { dual, identity } from "../Function.js";
import { none, some } from "../Option.js";
import { catchDone, matchEffect } from "../Pull.js";
import { CurrentMetadata, forever, isSchedule, passthrough, toStepWithMetadata, while as while_ } from "../Schedule.js";
import { internalCall } from "../Utils.js";
import { isEffect } from "./core.js";
import { catchCauseFilter, fail, failCause, findRecoverableError, flatMap, map, provideService, succeed, suspend } from "./effect.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/schedule.js
/** @internal */
const repeatOrElse = /*#__PURE__*/ dual(3, (self, schedule, orElse) => flatMap(toStepWithMetadata(schedule), (step) => {
	let meta = CurrentMetadata.defaultValue();
	const loop = (input) => matchEffect(step(input), {
		onSuccess(meta_) {
			meta = meta_;
			return flatMap(provideService(self, CurrentMetadata, meta), loop);
		},
		onFailure: failCause,
		onDone: succeed
	});
	return catchCauseFilter(flatMap(provideService(self, CurrentMetadata, meta), loop), findRecoverableError, (error) => orElse(error, meta.attempt === 0 ? none() : some(meta)));
}));
/** @internal */
const retryOrElse = /*#__PURE__*/ dual(3, (self, policy, orElse) => flatMap(toStepWithMetadata(policy), (step) => {
	let meta = CurrentMetadata.defaultValue();
	let lastError;
	const loop = catchCauseFilter(suspend(() => provideService(self, CurrentMetadata, meta)), findRecoverableError, (error) => {
		lastError = error;
		return flatMap(step(error), (meta_) => {
			meta = meta_;
			return loop;
		});
	});
	return catchDone(loop, (out) => internalCall(() => orElse(lastError, out)));
}));
/** @internal */
const repeat = /*#__PURE__*/ dual(2, (self, options) => {
	const schedule = typeof options === "function" ? options(identity) : isSchedule(options) ? options : buildFromOptions(options);
	return repeatOrElse(self, schedule, fail);
});
/** @internal */
const retry = /*#__PURE__*/ dual(2, (self, options) => {
	const schedule = typeof options === "function" ? options(identity) : isSchedule(options) ? options : buildFromOptions(options);
	return retryOrElse(self, schedule, fail);
});
/** @internal */
const scheduleFrom = /*#__PURE__*/ dual(3, (self, initial, schedule) => flatMap(toStepWithMetadata(schedule), (step) => {
	const loop = (input) => matchEffect(step(input), {
		onSuccess: (meta) => flatMap(provideService(self, CurrentMetadata, meta), loop),
		onFailure: failCause,
		onDone: succeed
	});
	return loop(initial);
}));
const passthroughForever = /*#__PURE__*/ passthrough(forever);
/** @internal */
const buildFromOptions = (options) => {
	let schedule = options.schedule ? passthrough(options.schedule) : passthroughForever;
	if (options.while) schedule = while_(schedule, ({ input }) => {
		const applied = options.while(input);
		return isEffect(applied) ? applied : succeed(applied);
	});
	if (options.until) schedule = while_(schedule, ({ input }) => {
		const applied = options.until(input);
		return isEffect(applied) ? map(applied, (b) => !b) : succeed(!applied);
	});
	if (options.times !== void 0) schedule = while_(schedule, ({ attempt }) => succeed(attempt <= options.times));
	return schedule;
};
export { buildFromOptions, repeat, repeatOrElse, retry, retryOrElse, scheduleFrom };
