import { nanos } from "../Duration.js";
import { CurrentMetadata } from "../ExecutionPlan.js";
import { dual, identity } from "../Function.js";
import { isFailure } from "../Result.js";
import { recurs } from "../Schedule.js";
import { isEffect } from "./core.js";
import { as, clockWith, flatMap, fromResult, ignoreCause, onExit, provideServiceEffect, result, suspend, sync, uninterruptibleMask, whileLoop } from "./effect.js";
import { provide } from "./layer.js";
import { buildFromOptions, retry } from "./schedule.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/executionPlan.js
/** @internal */
const makeEventEmitter = (onEvent, currentMetadata) => {
	let lastStepIndex = -1;
	let stepAttempt = 0;
	const emit = (event) => ignoreCause(onEvent(event));
	return {
		begin: clockWith((clock) => suspend(() => {
			const meta = currentMetadata();
			if (meta.stepIndex !== lastStepIndex) {
				lastStepIndex = meta.stepIndex;
				stepAttempt = 0;
			}
			stepAttempt++;
			const state = {
				attempt: meta.attempt,
				stepAttempt,
				stepIndex: meta.stepIndex,
				startNanos: clock.monotonicTimeNanosUnsafe()
			};
			return as(emit({
				_tag: "AttemptStart",
				attempt: state.attempt,
				stepAttempt: state.stepAttempt,
				stepIndex: state.stepIndex
			}), state);
		})),
		end: (state, exit) => clockWith((clock) => {
			const duration = nanos(clock.monotonicTimeNanosUnsafe() - state.startNanos);
			return emit(exit._tag === "Success" ? {
				_tag: "AttemptSuccess",
				attempt: state.attempt,
				stepAttempt: state.stepAttempt,
				stepIndex: state.stepIndex,
				duration
			} : {
				_tag: "AttemptFailure",
				attempt: state.attempt,
				stepAttempt: state.stepAttempt,
				stepIndex: state.stepIndex,
				duration,
				cause: exit.cause
			});
		})
	};
};
/** @internal */
const withExecutionPlan = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, plan, options) => suspend(() => {
	let i = 0;
	let meta = {
		attempt: 0,
		stepIndex: 0
	};
	const provideMeta = provideServiceEffect(CurrentMetadata, sync(() => {
		meta = {
			attempt: meta.attempt + 1,
			stepIndex: i
		};
		return meta;
	}));
	const emitter = options?.onEvent === void 0 ? void 0 : makeEventEmitter(options.onEvent, () => meta);
	const instrument = emitter === void 0 ? identity : (attempt) => uninterruptibleMask((restore) => flatMap(emitter.begin, (state) => onExit(restore(attempt), (exit) => emitter.end(state, exit))));
	let result$1;
	return flatMap(whileLoop({
		while: () => i < plan.steps.length && (result$1 === void 0 || isFailure(result$1)),
		body() {
			const step = plan.steps[i];
			let nextEffect = provideMeta(instrument(provide(self, step.provide)));
			if (result$1) {
				let attempted = false;
				const wrapped = nextEffect;
				nextEffect = suspend(() => {
					if (attempted) return wrapped;
					attempted = true;
					return fromResult(result$1);
				});
				nextEffect = retry(nextEffect, scheduleFromStep(step, false));
			} else {
				const schedule = scheduleFromStep(step, true);
				nextEffect = schedule ? retry(nextEffect, schedule) : nextEffect;
			}
			return result(nextEffect);
		},
		step(result_) {
			result$1 = result_;
			i++;
		}
	}), () => fromResult(result$1));
}));
/** @internal */
const scheduleFromStep = (step, first) => {
	if (!first) return buildFromOptions({
		schedule: step.schedule ? step.schedule : step.attempts ? void 0 : scheduleOnce,
		times: step.attempts,
		while: step.while
	});
	else if (step.attempts === 1 || !(step.schedule || step.attempts)) return;
	return buildFromOptions({
		schedule: step.schedule,
		while: step.while,
		times: step.attempts ? step.attempts - 1 : void 0
	});
};
const scheduleOnce = /*#__PURE__*/ recurs(1);
export { makeEventEmitter, scheduleFromStep, withExecutionPlan };
