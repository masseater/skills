import { empty, fromIterable, getSomes, isArrayNonEmpty, partition as partition$1 } from "../Array.js";
import { Reference, Service, add, addUnsafe, empty as empty$1, get, getOption, getOrUndefinedUnsafe, getReferenceUnsafe, getUnsafe, hasSameCache, makeUnsafe, merge } from "../Context.js";
import { format, fromInputUnsafe, nanos, toMillis } from "../Duration.js";
import { symbol } from "../Equal.js";
import { toOption } from "../Filter.js";
import { formatJson } from "../Formatter.js";
import { constFalse, constTrue, constUndefined, constVoid, constant, dual, identity } from "../Function.js";
import { string, symbol as symbol$1 } from "../Hash.js";
import { toStringUnknown } from "../Inspectable.js";
import { filter as filter$1 } from "../Iterable.js";
import { getOrUndefined, isNone, isOption, isSome, none, some } from "../Option.js";
import { Number as Number$1, isGreaterThan, mapInput } from "../Order.js";
import { pipeArguments } from "../Pipeable.js";
import { isIterable, isString, isTagged } from "../Predicate.js";
import { currentFiberTypeId } from "../Redactable.js";
import { fail as fail$1, isFailure as isFailure$1, isSuccess as isSuccess$1, match as match$1, succeed as succeed$1 } from "../Result.js";
import { MixedScheduler, getDefaultScheduler } from "../Scheduler.js";
import { CurrentTraceLevel, DisablePropagation, MinimumTraceLevel, ParentSpan, Tracer, nativeTracer } from "../Tracer.js";
import { internalCall } from "../Utils.js";
import { CauseImpl, Die, ExitTypeId, Fail, InterruptorStackTrace, NoSuchElementError, ReasonBase, StackTraceKey, TaggedError, Yield, args, causeAddInterrupts, causeAnnotateMap, causeCombine, causeEmpty, causeFromReasons, constEmptyAnnotations, contA, contAll, contE, evaluate, exitDie, exitFail, exitFailCause, exitSucceed, isCause, isDieReason, isDone, isEffect, isFailReason, isInterruptReason, isNoSuchElementError, makePrimitive, makePrimitiveProto, withFiber, withFiberSucceed } from "./core.js";
import { bind as bind$1, bindTo as bindTo$1, let_ as let_$1 } from "./doNotation.js";
import { CurrentStackFrameKey, FiberRuntimeMetricsKey, ParentSpanKey, SchedulerKey, SupervisorKey, TracerKey } from "./fiberCachedKeys.js";
import { hasProperty } from "./predicate.js";
import { assignProperty, ownEnumerableKeys } from "./record.js";
import { CurrentErrorReporters, CurrentLogAnnotations, CurrentLogSpans, CurrentStackFrame, TracerEnabled, TracerSpanAnnotations, TracerSpanLinks, TracerTimingEnabled, UnhandledLogLevel } from "./references.js";
import { getStackTraceLimit, setStackTraceLimit } from "./stackTraceLimit.js";
import { addSpanStackTrace, makeStackCleaner } from "./tracer.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/effect.js
/** @internal */
var Interrupt = class extends ReasonBase {
	constructor(fiberId, annotations = constEmptyAnnotations) {
		super("Interrupt", annotations, "Interrupted");
		this.fiberId = fiberId;
	}
	toString() {
		return `Interrupt(${this.fiberId})`;
	}
	toJSON() {
		return {
			_tag: "Interrupt",
			fiberId: this.fiberId
		};
	}
	[symbol](that) {
		return isInterruptReason(that) && this.fiberId === that.fiberId && this.annotations === that.annotations;
	}
	[symbol$1]() {
		return string(`${this._tag}:${this.fiberId}`);
	}
};
/** @internal */
const makeInterruptReason = (fiberId) => new Interrupt(fiberId);
/** @internal */
const causeInterrupt = (fiberId) => new CauseImpl([new Interrupt(fiberId)]);
/** @internal */
const hasFails = (self) => self.reasons.some(isFailReason);
/** @internal */
const findFail = (self) => {
	const reason = self.reasons.find(isFailReason);
	return reason ? succeed$1(reason) : fail$1(self);
};
/** @internal */
const findError = (self) => {
	for (let i = 0; i < self.reasons.length; i++) {
		const reason = self.reasons[i];
		if (reason._tag === "Fail") return succeed$1(reason.error);
	}
	return fail$1(self);
};
/** @internal */
const findErrorOption = /*#__PURE__*/ toOption(findError);
/** @internal */
const hasDies = (self) => self.reasons.some(isDieReason);
/**
* Defects take precedence over typed failures when causes are combined: if
* the cause contains a `Die`, every `Fail` becomes a `Die`. `Done` signals
* stay typed so pulls still complete.
*
* @internal
*/
const causeElectDefects = (self) => hasDies(self) && hasFails(self) ? causeFromReasons(self.reasons.map((reason) => reason._tag === "Fail" && !isDone(reason.error) ? new Die(reason.error, reason.annotations) : reason)) : self;
/**
* Selects the first typed error unless a defect is present, in which case
* every `Fail` is elected to `Die`. Interrupts do not block typed recovery.
*
* @internal
*/
const findRecoverableError = (self) => hasDies(self) ? fail$1(causeElectDefects(self)) : findError(self);
/** @internal */
const findDie = (self) => {
	const reason = self.reasons.find(isDieReason);
	return reason ? succeed$1(reason) : fail$1(self);
};
/** @internal */
const findDefect = (self) => {
	const reason = self.reasons.find(isDieReason);
	return reason ? succeed$1(reason.defect) : fail$1(self);
};
/** @internal */
const hasInterrupts = (self) => self.reasons.some(isInterruptReason);
/** @internal */
const findInterrupt = (self) => {
	const reason = self.reasons.find(isInterruptReason);
	return reason ? succeed$1(reason) : fail$1(self);
};
/** @internal */
const causeFilterInterruptors = (self) => {
	let interruptors;
	for (let i = 0; i < self.reasons.length; i++) {
		const f = self.reasons[i];
		if (f._tag !== "Interrupt") continue;
		interruptors ??= /* @__PURE__ */ new Set();
		if (f.fiberId !== void 0) interruptors.add(f.fiberId);
	}
	return interruptors ? succeed$1(interruptors) : fail$1(self);
};
/** @internal */
const causeInterruptors = (self) => {
	const result = causeFilterInterruptors(self);
	return isFailure$1(result) ? emptySet : result.success;
};
const emptySet = /*#__PURE__*/ new Set();
/** @internal */
const hasInterruptsOnly = (self) => self.reasons.length > 0 && self.reasons.every(isInterruptReason);
/** @internal */
const reasonAnnotations = (self) => makeUnsafe(self.annotations);
/** @internal */
const causeAnnotations = (self) => {
	const map = /* @__PURE__ */ new Map();
	for (const f of self.reasons) if (f.annotations.size > 0) for (const [key, value] of f.annotations) map.set(key, value);
	return makeUnsafe(map);
};
/** @internal */
const causeMap = /*#__PURE__*/ dual(2, (self, f) => {
	let hasFail = false;
	const failures = self.reasons.map((failure) => {
		if (isFailReason(failure)) {
			hasFail = true;
			return new Fail(f(failure.error), failure.annotations);
		}
		return failure;
	});
	return hasFail ? causeFromReasons(failures) : self;
});
/** @internal */
const causeSquash = (self) => {
	let die;
	for (const reason of self.reasons) {
		if (reason._tag === "Fail") return reason.error;
		if (reason._tag === "Die") die ??= reason;
	}
	if (die !== void 0) return die.defect;
	if (self.reasons.length > 0) return new globalThis.Error("All fibers interrupted without error");
	return new globalThis.Error("Empty cause");
};
/** @internal */
const causePrettyErrors = (self, options) => {
	const errors = [];
	const interrupts = [];
	if (self.reasons.length === 0) return errors;
	const prevStackLimit = getStackTraceLimit();
	if (prevStackLimit !== 0) setStackTraceLimit(1);
	try {
		for (const failure of self.reasons) {
			if (failure._tag === "Interrupt") {
				interrupts.push(failure);
				continue;
			}
			errors.push(causePrettyError(failure._tag === "Die" ? failure.defect : failure.error, failure.annotations, options));
		}
		if (errors.length === 0) {
			const cause = /* @__PURE__ */ new Error("The fiber was interrupted by:");
			cause.name = "InterruptCause";
			cause.stack = interruptCauseStack(cause, interrupts);
			const error = new globalThis.Error("All fibers interrupted without error", { cause });
			error.name = "InterruptError";
			error.stack = `${error.name}: ${error.message}`;
			errors.push(causePrettyError(error, interrupts[0].annotations, options));
		}
	} finally {
		if (prevStackLimit !== 0) setStackTraceLimit(prevStackLimit);
	}
	return errors;
};
/** @internal */
const causePrettyError = (original, annotations, options, seen = /* @__PURE__ */ new Set()) => {
	const kind = typeof original;
	let error;
	if (original && kind === "object") {
		seen.add(original);
		const cause = original.cause;
		error = new globalThis.Error(causePrettyMessage(original), { cause: cause !== void 0 && !seen.has(cause) ? causePrettyError(cause, void 0, void 0, seen) : void 0 });
		if (typeof original.name === "string") error.name = original.name;
		if (typeof original.stack === "string") error.stack = cleanErrorStack(original.stack, error, annotations);
		else {
			const stack = `${error.name}: ${error.message}`;
			error.stack = annotations ? addStackAnnotations(stack, annotations) : stack;
		}
		if (options?.includeCauseInStack) error.stack = renderPrettyError(error);
		for (const key of Object.keys(original)) if (!(key in error)) error[key] = original[key];
	} else {
		error = new globalThis.Error(!original ? `Unknown error: ${original}` : kind === "string" ? original : formatJson(original));
		const stack = `${error.name}: ${error.message}`;
		error.stack = annotations ? addStackAnnotations(stack, annotations) : stack;
	}
	return error;
};
const causePrettyMessage = (u) => {
	if (typeof u.message === "string") return u.message;
	else if (typeof u.toString === "function" && u.toString !== Object.prototype.toString && u.toString !== Array.prototype.toString) try {
		return u.toString();
	} catch {}
	return formatJson(u);
};
const locationRegExp = /\((.*)\)/g;
const cleanErrorStack = (stack, error, annotations) => {
	const message = `${error.name}: ${error.message}`;
	const lines = (stack.startsWith(message) ? stack.slice(message.length) : stack).split("\n");
	const out = [message];
	for (let i = 1; i < lines.length; i++) {
		if (/Generator\.next|~effect\/(?:Effect|Utils)/.test(lines[i])) break;
		out.push(lines[i]);
	}
	return annotations ? addStackAnnotations(out.join("\n"), annotations) : out.join("\n");
};
const addStackAnnotations = (stack, annotations) => {
	const frame = annotations?.get(StackTraceKey);
	if (frame) stack = `${stack}\n${currentStackTrace(frame)}`;
	return stack;
};
const interruptCauseStack = (error, interrupts) => {
	const out = [`${error.name}: ${error.message}`];
	for (const current of interrupts) {
		const fiberId = current.fiberId !== void 0 ? `#${current.fiberId}` : "unknown";
		const frame = current.annotations.get(InterruptorStackTrace.key);
		out.push(`    at fiber (${fiberId})`);
		if (frame) out.push(currentStackTrace(frame));
	}
	return out.join("\n");
};
const currentStackTrace = (frame) => {
	const out = [];
	let current = frame;
	let i = 0;
	while (current && i < 10) {
		const stack = current.stack();
		if (stack) {
			const locationMatchAll = stack.matchAll(locationRegExp);
			let match = false;
			for (const [, location] of locationMatchAll) {
				match = true;
				out.push(`    at ${current.name} (${location})`);
			}
			if (!match) out.push(`    at ${current.name} (${stack.replace(/^at /, "")})`);
		} else out.push(`    at ${current.name}`);
		current = current.parent;
		i++;
	}
	return out.join("\n");
};
/** @internal */
const causePretty = (cause) => causePrettyErrors(cause).map(renderPrettyError).join("\n");
const renderPrettyError = (e) => e.cause ? `${e.stack} {\n${renderErrorCause(e.cause, "  ")}\n}` : e.stack;
const renderErrorCause = (cause, prefix) => {
	const lines = cause.stack.split("\n");
	let stack = `${prefix}[cause]: ${lines[0]}`;
	for (let i = 1, len = lines.length; i < len; i++) stack += `\n${prefix}${lines[i]}`;
	if (cause.cause) stack += ` {\n${renderErrorCause(cause.cause, `${prefix}  `)}\n${prefix}}`;
	return stack;
};
/** @internal */
const FiberTypeId = "~effect/Fiber";
const fiberVariance = {
	_A: identity,
	_E: identity
};
let nextFiberId = 0;
const AsyncResource = /*#__PURE__*/ (() => {
	try {
		return globalThis.process?.getBuiltinModule?.("node:async_hooks")?.AsyncResource;
	} catch {
		return;
	}
})();
const captureAsyncContext = () => AsyncResource === void 0 ? void 0 : new AsyncResource("effect/Fiber");
/** @internal */
const getCurrentFiber = () => globalThis[currentFiberTypeId];
/** @internal */
var FiberImpl = class {
	constructor(context, interruptible = true, parent) {
		this.setContext(context);
		this.id = ++nextFiberId;
		this.currentOpCount = 0;
		this.interruptible = interruptible;
		this._stack = [];
		this._observers = void 0;
		this._exit = void 0;
		this._children = void 0;
		this._interruptedCause = void 0;
		this._yielded = void 0;
		this._autoYielded = false;
		this._running = false;
		this._deferredInterrupt = false;
		this._parent = void 0;
		this._asyncContext = void 0;
		this.cache.runtimeMetrics?.recordFiberStart(this.context);
		this.supervisor = this.cache.supervisor;
		this.supervisor?.onStart(this, parent);
	}
	get [FiberTypeId]() {
		return fiberVariance;
	}
	get currentDispatcher() {
		return this._dispatcher ??= this.cache.scheduler.makeDispatcher();
	}
	getRef(ref) {
		return getReferenceUnsafe(this.context, ref);
	}
	addObserver(cb) {
		if (this._exit) {
			cb(this._exit);
			return constVoid;
		}
		(this._observers ??= []).push(cb);
		return () => this.removeObserver(cb);
	}
	removeObserver(cb) {
		if (this._exit || this._observers === void 0) return;
		const index = this._observers.indexOf(cb);
		if (index >= 0) this._observers.splice(index, 1);
	}
	interruptUnsafe(fiberId, annotations) {
		if (this._exit) return;
		let cause = causeInterrupt(fiberId);
		if (this.cache.stackFrame) cause = causeAnnotateMap(cause, /* @__PURE__ */ new Map([[StackTraceKey, this.cache.stackFrame]]));
		if (annotations) cause = causeAnnotateMap(cause, annotations.mapUnsafe);
		this._interruptedCause = this._interruptedCause ? causeAddInterrupts(this._interruptedCause, cause) : cause;
		if (this.interruptible) {
			if (this._running) this._deferredInterrupt = true;
			else this.evaluate(failCause(this._interruptedCause));
		}
	}
	pollUnsafe() {
		return this._exit;
	}
	evaluate(effect) {
		if (this._exit) return;
		else if (this._asyncContext !== void 0) {
			const asyncContext = this._asyncContext;
			this._asyncContext = void 0;
			let entered = false;
			try {
				return asyncContext.runInAsyncScope(() => {
					entered = true;
					return this.evaluate(effect);
				});
			} catch (error) {
				if (entered) throw error;
			} finally {
				asyncContext.emitDestroy();
			}
			return this.evaluate(effect);
		} else if (this._yielded !== void 0) {
			const yielded = this._yielded;
			this._yielded = void 0;
			yielded();
		}
		const exit = this.runLoop(effect);
		if (exit === Yield) {
			this._asyncContext = captureAsyncContext();
			return;
		}
		const interruptChildren = fiberMiddleware.interruptChildren && fiberMiddleware.interruptChildren(this, exit);
		if (interruptChildren !== void 0) {
			this.interruptible = false;
			return this.evaluate(interruptChildren);
		}
		this._exit = exit;
		this.cache.runtimeMetrics?.recordFiberEnd(this.context, exit);
		if (this._parent) {
			this._parent._children?.delete(this);
			this._parent = void 0;
		}
		this.supervisor?.onEnd(this, exit);
		if (this._observers !== void 0) {
			const observers = this._observers;
			this._observers = void 0;
			for (let i = 0; i < observers.length; i++) observers[i](exit);
		}
		this._children = void 0;
		this.context = empty$1();
		const cache = this.cache;
		if (cache.span !== void 0 || cache.stackFrame !== void 0) this.cache = {
			...cache,
			span: void 0,
			stackFrame: void 0
		};
	}
	runLoop(effect) {
		const prevFiber = globalThis[currentFiberTypeId];
		globalThis[currentFiberTypeId] = this;
		const prevRunning = this._running;
		this._running = true;
		let yielding = false;
		let resuming = this._autoYielded;
		this._autoYielded = false;
		let current = effect;
		this.currentOpCount = resuming ? 1 : 0;
		try {
			while (true) try {
				if (this._deferredInterrupt) {
					this._deferredInterrupt = false;
					current = failCause(this._interruptedCause);
				}
				this.currentOpCount++;
				const cache = this.cache;
				if (!resuming && !yielding && !cache.preventYield && cache.scheduler.shouldYield(this)) {
					yielding = true;
					current = this.yieldNow(current, 0, true);
				} else {
					resuming = false;
					current = cache.tracerContext ? cache.tracerContext(current, this) : current[evaluate](this);
				}
				if (current === Yield) {
					const yielded = this._yielded;
					if ("~effect/Exit" in yielded) {
						this._deferredInterrupt = false;
						this._yielded = void 0;
						return yielded;
					} else if (this._deferredInterrupt) {
						this._yielded = void 0;
						yielded();
						continue;
					}
					return Yield;
				}
			} catch (error) {
				if (!hasProperty(current, "~effect/Effect/evaluate")) {
					this._stack.length = 0;
					return exitDie(`Fiber.runLoop: Not a valid effect: ${String(current)}`);
				}
				current = exitDie(error);
			}
		} finally {
			this._running = prevRunning;
			globalThis[currentFiberTypeId] = prevFiber;
		}
	}
	getCont(symbol) {
		if (this._deferredInterrupt) {
			this._deferredInterrupt = false;
			return deferredInterruptCont;
		}
		while (true) {
			const op = this._stack.pop();
			if (!op) return void 0;
			const all = op[contAll];
			if (all !== void 0) {
				const cont = all.call(op, this);
				if (cont) {
					cont[symbol] = cont;
					return cont;
				}
			}
			if (op[symbol]) return op;
		}
	}
	succeedWith(value) {
		if ((++this.currentOpCount & maxInlineSteps - 1) === 0) return exitSucceed(value);
		const cont = this.getCont(contA);
		return cont ? cont[contA](value, this) : this.yieldWith(exitSucceed(value));
	}
	yieldWith(value) {
		this._yielded = value;
		return Yield;
	}
	yieldNow(effect, priority = 0, automatic = false, dispatcher = this.currentDispatcher) {
		let resumed = false;
		dispatcher.scheduleTask(() => {
			if (resumed) return;
			this._autoYielded = automatic;
			this.evaluate(effect);
		}, priority);
		return this.yieldWith(() => {
			resumed = true;
		});
	}
	children() {
		return this._children ??= /* @__PURE__ */ new Set();
	}
	pipe() {
		return pipeArguments(this, arguments);
	}
	setContext(context) {
		const previous = this.context;
		this.context = context;
		if (previous !== void 0 && hasSameCache(previous, context)) return;
		const root = context.cacheRoot;
		const cache = root._fiberCache ??= deriveFiberContextCache(previous, context) ?? makeFiberContextCache(context);
		if (this.cache?.scheduler !== cache.scheduler) this._dispatcher = void 0;
		this.cache = cache;
	}
	get currentSpanLocal() {
		const span = this.cache.span;
		return span?._tag === "Span" ? span : void 0;
	}
};
const deriveFiberContextCache = (previous, context) => {
	const overlay = context.overlay;
	const cache = previous?.cacheRoot._fiberCache;
	if (cache === void 0 || overlay === void 0 || overlay.parent !== previous.overlay || context.base !== previous.base) return;
	if (overlay.key === "effect/Tracer/ParentSpan") return {
		...cache,
		span: overlay.value
	};
	if (overlay.key === "effect/References/CurrentStackFrame") return {
		...cache,
		stackFrame: overlay.value
	};
};
const makeFiberContextCache = (context) => {
	const get = (key) => getOrUndefinedUnsafe(context, key);
	const currentTracer = get(TracerKey);
	return {
		scheduler: get("effect/Scheduler") ?? getDefaultScheduler(),
		tracer: currentTracer,
		tracerContext: currentTracer?.["context"],
		tracerEnabled: get("effect/References/TracerEnabled") ?? true,
		span: get(ParentSpanKey),
		logLevel: get("effect/References/CurrentLogLevel") ?? "Info",
		minimumLogLevel: get("effect/References/MinimumLogLevel") ?? "Info",
		stackFrame: get(CurrentStackFrameKey),
		runtimeMetrics: get(FiberRuntimeMetricsKey),
		supervisor: get(SupervisorKey),
		maxOpsBeforeYield: get("effect/Scheduler/MaxOpsBeforeYield") ?? 2048,
		preventYield: get("effect/Scheduler/PreventSchedulerYield") ?? false
	};
};
const deferredInterruptCont = {
	[contA](_value, fiber) {
		return failCause(fiber._interruptedCause);
	},
	[contE](_cause, fiber) {
		return failCause(fiber._interruptedCause);
	}
};
const maxInlineSteps = 32;
const fiberMiddleware = { interruptChildren: void 0 };
const fiberStackAnnotations = (fiber) => {
	if (!fiber.cache.stackFrame) return void 0;
	const annotations = /* @__PURE__ */ new Map();
	annotations.set(InterruptorStackTrace.key, fiber.cache.stackFrame);
	return makeUnsafe(annotations);
};
const fiberInterruptChildren = (fiber, exit) => {
	if (fiber._children === void 0 || fiber._children.size === 0) return;
	return flatMap(fiberInterruptAll(fiber._children), () => exit);
};
/** @internal */
const fiberAwait = (self) => {
	const impl = self;
	if (impl._exit) return succeed(impl._exit);
	return callbackNoSignal((resume) => {
		if (impl._exit) return resume(succeed(impl._exit));
		return sync(self.addObserver((exit) => resume(succeed(exit))));
	}, impl);
};
/** @internal */
const fiberAwaitAll = (self) => suspend(() => {
	const fibers = Array.from(self);
	return callbackNoSignal((resume) => {
		const exits = [];
		let cancel = void 0;
		function loop() {
			while (exits.length < fibers.length) {
				const fiber = fibers[exits.length];
				if (fiber._exit) {
					exits.push(fiber._exit);
					continue;
				}
				cancel = fiber.addObserver((exit) => {
					exits.push(exit);
					loop();
				});
				return;
			}
			resume(succeed(exits));
		}
		loop();
		return sync(() => cancel?.());
	}, fibers);
});
/** @internal */
const fiberJoin = (self) => {
	const impl = self;
	if (impl._exit) return impl._exit;
	return callbackNoSignal((resume) => {
		if (impl._exit) return resume(impl._exit);
		return sync(self.addObserver(resume));
	}, impl);
};
/** @internal */
const fiberJoinAll = (self) => suspend(() => {
	const fibers = Array.from(self);
	if (fibers.length === 0) return succeed(empty());
	return callbackNoSignal((resume) => {
		const out = new Array(fibers.length);
		const observers = empty();
		const removeObservers = () => {
			for (let i = 0; i < observers.length; i++) fibers[i].removeObserver(observers[i]);
		};
		let done = 0;
		let failed = false;
		for (let i = 0; i < fibers.length; i++) {
			if (failed) break;
			const observer = (exit) => {
				done++;
				if (exit._tag === "Failure") {
					failed = true;
					removeObservers();
					return resume(exit);
				}
				out[i] = exit.value;
				if (done === fibers.length) resume(succeed(out));
			};
			observers.push(observer);
			fibers[i].addObserver(observer);
		}
		return sync(() => {
			failed = true;
			removeObservers();
		});
	}, fibers);
});
/** @internal */
const fiberInterrupt = (self) => withFiber((fiber) => fiberInterruptAs(self, fiber.id));
/** @internal */
const fiberInterruptAs = /*#__PURE__*/ dual((args) => hasProperty(args[0], FiberTypeId), (self, fiberId, annotations) => withFiber((parent) => {
	let ann = fiberStackAnnotations(parent);
	ann = ann && annotations ? merge(ann, annotations) : ann ?? annotations;
	self.interruptUnsafe(fiberId, ann);
	return asVoid(fiberAwait(self));
}));
/** @internal */
const fiberInterruptAll = (fibers) => withFiber((parent) => {
	const annotations = fiberStackAnnotations(parent);
	let fiberArr = empty();
	for (const fiber of fibers) {
		fiber.interruptUnsafe(parent.id, annotations);
		fiberArr.push(fiber);
	}
	return asVoid(fiberAwaitAll(fiberArr));
});
/** @internal */
const fiberInterruptAllAs = /*#__PURE__*/ dual(2, (fibers, fiberId) => withFiber((parent) => {
	const annotations = fiberStackAnnotations(parent);
	const fiberArr = empty();
	for (const fiber of fibers) {
		fiber.interruptUnsafe(fiberId, annotations);
		fiberArr.push(fiber);
	}
	return asVoid(fiberAwaitAll(fiberArr));
}));
/** @internal */
const succeed = exitSucceed;
/** @internal */
const failCause = exitFailCause;
/** @internal */
const fail = exitFail;
/** @internal */
const sync = /*#__PURE__*/ makePrimitive({
	op: "Sync",
	[evaluate](fiber) {
		const value = (0, this[args])();
		const cont = fiber.getCont(contA);
		return cont ? cont[contA](value, fiber) : fiber.yieldWith(exitSucceed(value));
	}
});
/** @internal */
const suspend = /*#__PURE__*/ makePrimitive({
	op: "Suspend",
	[evaluate](_fiber) {
		return (0, this[args])();
	}
});
/** @internal */
const fromOption = /*#__PURE__*/ dual((args) => args.length >= 2 || isOption(args[0]), (option, onNone) => isNone(option) ? onNone ? failSync(onNone) : fail(new NoSuchElementError("Effect.fromOption: Option.none")) : succeed(option.value));
/** @internal */
const fromResult = /*#__PURE__*/ match$1({
	onFailure: fail,
	onSuccess: succeed
});
/** @internal */
const fromNullishOr = (value) => value == null ? fail(new NoSuchElementError()) : succeed(value);
/** @internal */
const yieldNowWith = /*#__PURE__*/ makePrimitive({
	op: "Yield",
	[evaluate](fiber) {
		return fiber.yieldNow(exitVoid, this["~effect/Effect/args"] ?? 0);
	}
});
/** @internal */
const yieldNow = /*#__PURE__*/ yieldNowWith(0);
/** @internal */
const succeedSome = (a) => succeed(some(a));
/** @internal */
const succeedNone = /*#__PURE__*/ succeed(/*#__PURE__*/ none());
/** @internal */
const transposeOption = (self) => isNone(self) ? succeedNone : map(self.value, some);
/** @internal */
const failCauseSync = (evaluate) => suspend(() => failCause(evaluate()));
/** @internal */
const die = (defect) => exitDie(defect);
/** @internal */
const failSync = (error) => suspend(() => fail(error()));
/** @internal */
const void_ = /*#__PURE__*/ succeed(void 0);
/** @internal */
const try_ = (options) => {
	const evaluate = typeof options === "function" ? options : options.try;
	const catcher = typeof options === "function" ? (cause) => new UnknownError(cause, "An error occurred in Effect.try") : options.catch;
	return suspend(() => {
		try {
			return succeed(evaluate());
		} catch (err) {
			return fail(catcher(err));
		}
	});
};
/** @internal */
const promise = (evaluate) => callbackOptions(function(resume, signal) {
	evaluate(signal).then((a) => resume(succeed(a)), (e) => resume(die(e)));
}, evaluate.length !== 0);
/** @internal */
const tryPromise = (options) => {
	const f = typeof options === "function" ? options : options.try;
	const catcher = typeof options === "function" ? (cause) => new UnknownError(cause, "An error occurred in Effect.tryPromise") : options.catch;
	return callbackOptions(function(resume, signal) {
		const failWithCatch = (cause) => suspend(() => {
			try {
				return fail(internalCall(() => catcher(cause)));
			} catch (err) {
				return die(err);
			}
		});
		try {
			f(signal).then((a) => resume(succeed(a)), (e) => resume(failWithCatch(e)));
		} catch (err) {
			resume(failWithCatch(err));
		}
	}, f.length !== 0);
};
/** @internal */
const withFiberId = (f) => withFiber((fiber) => f(fiber.id));
/** @internal */
const fiber = /*#__PURE__*/ withFiber(succeed);
/** @internal */
const fiberId = /*#__PURE__*/ withFiberId(succeed);
const callbackOptions = /*#__PURE__*/ function() {
	const Proto = /*#__PURE__*/ makePrimitiveProto({
		op: "Async",
		[evaluate](fiber) {
			let resumed = false;
			let yielded = false;
			const controller = this.withSignal ? new AbortController() : void 0;
			const onCancel = this.register.call(fiber.cache.scheduler, (effect) => {
				if (resumed) return;
				resumed = true;
				if (yielded) fiber.evaluate(effect);
				else yielded = effect;
			}, controller?.signal);
			if (yielded !== false) return yielded;
			yielded = true;
			fiber.supervisor?.onBlock(fiber, this.blockedOn);
			fiber.yieldWith(() => {
				resumed = true;
				fiber.supervisor?.onUnblock(fiber);
			});
			const cancel = controller === void 0 ? onCancel : suspend(() => {
				controller.abort();
				return onCancel ?? exitVoid;
			});
			if (cancel !== void 0) fiber._stack.push(asyncFinalizer(cancel));
			return Yield;
		}
	});
	const AsyncImpl = function(register, withSignal, blockedOn) {
		this.register = register;
		this.withSignal = withSignal;
		this.blockedOn = blockedOn;
	};
	AsyncImpl.prototype = Proto;
	return function(register, withSignal, blockedOn) {
		return new AsyncImpl(register, withSignal, blockedOn);
	};
}();
const asyncFinalizer = /*#__PURE__*/ makePrimitive({
	op: "AsyncFinalizer",
	[contAll](fiber) {
		if (fiber.interruptible) {
			fiber.interruptible = false;
			fiber._stack.push(setInterruptibleTrue);
		}
	},
	[contE](cause, _fiber) {
		return hasInterrupts(cause) ? new ContImpl(combineFinalizerCause(exitFailCause(cause), this[args]), returnPayload, failCause(cause)) : failCause(cause);
	}
});
/** @internal */
const callback = (register, options) => callbackOptions(register, register.length >= 2, options?.blockedOn);
/**
* `callback` for a register that never reads the AbortSignal. Internal waits
* use it because reading `length` from a fresh closure, as `callback` does to
* decide whether to create a signal, is slow in JavaScriptCore.
*
* @internal
*/
const callbackNoSignal = (register, blockedOn) => callbackOptions(register, false, blockedOn);
/** @internal */
const never = /*#__PURE__*/ (() => {
	const self = /*#__PURE__*/ callback(constVoid);
	self.blockedOn = self;
	return self;
})();
/** @internal */
const gen = (...args) => {
	if (args.length === 1) {
		const body = args[0];
		return suspend(() => fromIteratorUnsafe(body()));
	}
	const [options, body] = args;
	return suspend(() => fromIteratorUnsafe(body.call(options.self)));
};
const fnBody = (bodyOrOptions, pipeables) => typeof bodyOrOptions === "function" ? bodyOrOptions : pipeables.shift().bind(bodyOrOptions.self);
/** @internal */
const fnUntraced = (bodyOrOptions, ...pipeables) => {
	const body = fnBody(bodyOrOptions, pipeables);
	const fn = pipeables.length === 0 ? function() {
		return suspend(() => fromIteratorUnsafe(body.apply(this, arguments)));
	} : function(...args) {
		let effect = suspend(() => fromIteratorUnsafe(body.apply(this, args)));
		for (let i = 0; i < pipeables.length; i++) effect = pipeables[i](effect, ...args);
		return effect;
	};
	return defineFunctionLength(body.length, fn);
};
const defineFunctionLength = (length, fn) => Object.defineProperty(fn, "length", {
	value: length,
	configurable: true
});
const fnStackCleaner = /*#__PURE__*/ makeStackCleaner(2);
/** @internal */
const fn = function() {
	const nameFirst = typeof arguments[0] === "string";
	const curried = nameFirst || arguments.length === 1 && typeof arguments[0] === "object";
	const name = nameFirst ? arguments[0] : "Effect.fn";
	const options = nameFirst ? arguments[1] : curried ? arguments[0] : void 0;
	const prevLimit = getStackTraceLimit();
	let defError;
	if (prevLimit !== 0) {
		setStackTraceLimit(2);
		defError = new globalThis.Error();
		setStackTraceLimit(prevLimit);
	}
	if (curried) return (body, ...pipeables) => makeFn(name, body, defError, pipeables, nameFirst, options);
	return makeFn(name, arguments[0], defError, Array.prototype.slice.call(arguments, 1), nameFirst, options);
};
const makeFn = (name, bodyOrOptions, defError, pipeables, addSpan, options) => {
	const body = fnBody(bodyOrOptions, pipeables);
	const definitionName = `${name} (definition)`;
	const definitionStack = defError ? fnStackCleaner(() => defError.stack) : constUndefined;
	const definitionFrame = (prev) => ({
		name: definitionName,
		stack: definitionStack,
		parent: prev
	});
	const makeCallFrame = (callError) => (prev) => ({
		name,
		stack: callError ? fnStackCleaner(() => callError.stack) : constUndefined,
		parent: definitionFrame(prev)
	});
	const captureCallSite = options?.captureStackTrace !== false;
	return defineFunctionLength(body.length, function(...args) {
		let result = suspend(() => {
			const iter = body.apply(this, args);
			return isEffect(iter) ? iter : fromIteratorUnsafe(iter);
		});
		for (let i = 0; i < pipeables.length; i++) result = pipeables[i](result, ...args);
		if (!isEffect(result)) return result;
		let frame = definitionFrame;
		if (captureCallSite) {
			const prevLimit = getStackTraceLimit();
			let callError;
			if (prevLimit !== 0) {
				setStackTraceLimit(2);
				callError = new globalThis.Error();
				setStackTraceLimit(prevLimit);
			}
			frame = makeCallFrame(callError);
		}
		return addSpan ? withSpanAndFrame(result, name, options, frame) : updateService(result, CurrentStackFrame, frame);
	});
};
/** @internal */
const fnUntracedEager = (bodyOrOptions, ...pipeables) => {
	const body = fnBody(bodyOrOptions, pipeables);
	return defineFunctionLength(body.length, pipeables.length === 0 ? function() {
		return fromIteratorEagerUnsafe(() => body.apply(this, arguments));
	} : function(...args) {
		let effect = fromIteratorEagerUnsafe(() => body.apply(this, args));
		for (const pipeable of pipeables) effect = pipeable(effect, ...args);
		return effect;
	});
};
const fromIteratorEagerUnsafe = (evaluate) => {
	try {
		const iterator = evaluate();
		let value = void 0;
		while (true) {
			const state = iterator.next(value);
			if (state.done) return succeed(state.value);
			const primitive = state.value;
			if (primitive && primitive._tag === "Success") {
				value = primitive.value;
				continue;
			} else if (primitive && primitive._tag === "Failure") return state.value;
			else {
				let isFirstExecution = true;
				return suspend(() => {
					if (isFirstExecution) {
						isFirstExecution = false;
						return flatMap(state.value, (value) => fromIteratorUnsafe(iterator, value));
					} else return suspend(() => fromIteratorUnsafe(evaluate()));
				});
			}
		}
	} catch (error) {
		return die(error);
	}
};
const fromIteratorUnsafe = /*#__PURE__*/ function() {
	const Proto = /*#__PURE__*/ makePrimitiveProto({
		op: "Iterator",
		[contA](value, fiber) {
			const iter = this.iterator;
			while (true) {
				const state = iter.next(value);
				if (state.done) return fiber.succeedWith(state.value);
				if (!effectIsExit(state.value)) {
					fiber._stack.push(this);
					return state.value;
				} else if (state.value._tag === "Failure") return state.value;
				value = state.value.value;
			}
		},
		[evaluate](fiber) {
			return this[contA](this.initial, fiber);
		}
	});
	const IteratorImpl = function(iterator, initial) {
		this.iterator = iterator;
		this.initial = initial;
	};
	IteratorImpl.prototype = Proto;
	return function(iterator, initial) {
		return new IteratorImpl(iterator, initial);
	};
}();
/** @internal */
const as = /*#__PURE__*/ dual(2, (self, value) => new ContImpl(self, returnPayload, succeed(value)));
const evaluateCont = function(fiber) {
	fiber._stack.push(this);
	return this[args];
};
const OnSuccessProto = /*#__PURE__*/ makePrimitiveProto({
	op: "OnSuccess",
	[evaluate]: evaluateCont
});
const ContImpl = function(self, cont, payload) {
	this[args] = self;
	this[contA] = cont;
	this.payload = payload;
};
ContImpl.prototype = OnSuccessProto;
const returnPayload = function() {
	return this.payload;
};
const succeedPayload = function(_value, fiber) {
	return fiber.succeedWith(this.payload);
};
const continuationMarksStack = /*#__PURE__*/ (() => {
	const limit = /*#__PURE__*/ getStackTraceLimit();
	if (limit === 0) return false;
	const marker = "~effect/Effect/stackProbe";
	const probe = { [marker]: function stackProbe() {
		return /* @__PURE__ */ new Error();
	} };
	setStackTraceLimit(1);
	const error = /*#__PURE__*/ probe[marker]();
	setStackTraceLimit(limit);
	return error.stack?.includes("[as " + marker + "]") === true;
})();
const mapCont = function(value, fiber) {
	const f = this.payload;
	return fiber.succeedWith(continuationMarksStack ? f(value) : internalCall(() => f(value)));
};
const andThenCont = function(value) {
	return (0, this.payload)(value);
};
const tapCont = function(value) {
	const f = this.payload;
	return new ContImpl(f(value), succeedPayload, value);
};
const tapEffectCont = function(value) {
	return new ContImpl(this.payload, succeedPayload, value);
};
/** @internal */
const asSome = (self) => map(self, some);
/** @internal */
const flip = (self) => matchEffect(self, {
	onFailure: succeed,
	onSuccess: fail
});
/** @internal */
const andThen = /*#__PURE__*/ dual(2, (self, f) => new ContImpl(self, isEffect(f) ? returnPayload : andThenCont, f));
/** @internal */
const tap = /*#__PURE__*/ dual(2, (self, f) => new ContImpl(self, isEffect(f) ? tapEffectCont : tapCont, f));
/** @internal */
const asVoid = (self) => new ContImpl(self, returnPayload, exitVoid);
/** @internal */
const sandbox = (self) => catchCauseUnary(self, fail);
/** @internal */
const raceAll = (all, options) => withFiber((parent) => {
	const fibers = /* @__PURE__ */ new Set();
	onExitUnsafe(parent, () => fibers.size === 0 ? void 0 : fiberInterruptAll(fibers));
	return callbackNoSignal((resume) => {
		const effects = fromIterable(all);
		const len = effects.length;
		let doneCount = 0;
		let done = false;
		const failures = [];
		const onExit = (exit, fiber, i) => {
			doneCount++;
			if (exit._tag === "Failure") {
				failures.push(...exit.cause.reasons);
				if (doneCount >= len) resume(failCause(causeElectDefects(causeFromReasons(failures))));
				return;
			}
			const isWinner = !done;
			done = true;
			resume(exit);
			if (isWinner) {
				interruptRaceLosers(fibers, parent);
				options?.onWinner?.({
					fiber,
					index: i,
					parentFiber: parent
				});
			}
		};
		for (let i = 0; i < len; i++) {
			const fiber = new FiberImpl(parent.context);
			fibers.add(fiber);
			fiber.addObserver((exit) => {
				fibers.delete(fiber);
				onExit(exit, fiber, i);
			});
			if (done) fiber.interruptUnsafe(parent.id, fiberStackAnnotations(parent));
			else fiber.evaluate(effects[i]);
			if (done) break;
		}
	}, fibers);
});
/** @internal */
const raceAllFirst = (all, options) => withFiber((parent) => {
	const fibers = /* @__PURE__ */ new Set();
	onExitUnsafe(parent, () => fibers.size === 0 ? void 0 : fiberInterruptAll(fibers));
	return callbackNoSignal((resume) => {
		let done = false;
		let i = 0;
		for (const effect of all) {
			if (done) break;
			const index = i++;
			const fiber = new FiberImpl(parent.context);
			fibers.add(fiber);
			fiber.addObserver((exit) => {
				fibers.delete(fiber);
				const isWinner = !done;
				done = true;
				resume(exit);
				if (isWinner) {
					interruptRaceLosers(fibers, parent);
					options?.onWinner?.({
						fiber,
						index,
						parentFiber: parent
					});
				}
			});
			if (done) fiber.interruptUnsafe(parent.id, fiberStackAnnotations(parent));
			else fiber.evaluate(effect);
			if (done) break;
		}
	}, fibers);
});
const interruptRaceLosers = (fibers, parent) => {
	const annotations = fiberStackAnnotations(parent);
	for (const fiber of fibers) fiber.interruptUnsafe(parent.id, annotations);
};
/** @internal */
const race = /*#__PURE__*/ dual((args) => isEffect(args[1]), (self, that, options) => raceAll([self, that], options));
/** @internal */
const raceFirst = /*#__PURE__*/ dual((args) => isEffect(args[1]), (self, that, options) => raceAllFirst([self, that], options));
/** @internal */
const flatMap = /*#__PURE__*/ dual(2, (self, f) => new ContImpl(self, andThenCont, f));
/** @internal */
const matchCauseEffectEager = /*#__PURE__*/ dual(2, (self, options) => {
	if (effectIsExit(self)) return self._tag === "Success" ? options.onSuccess(self.value) : options.onFailure(self.cause);
	return matchCauseEffect(self, options);
});
/** @internal */
const effectIsExit = (effect) => effect[ExitTypeId] !== void 0;
/** @internal */
const flatMapEager = /*#__PURE__*/ dual(2, (self, f) => {
	if (effectIsExit(self)) return self._tag === "Success" ? f(self.value) : self;
	return flatMap(self, f);
});
/** @internal */
const flatten = (self) => flatMap(self, identity);
/** @internal */
const map = /*#__PURE__*/ dual(2, (self, f) => new ContImpl(self, mapCont, f));
/** @internal */
const mapEager = /*#__PURE__*/ dual(2, (self, f) => effectIsExit(self) ? exitMap(self, f) : map(self, f));
/** @internal */
const mapErrorEager = /*#__PURE__*/ dual(2, (self, f) => effectIsExit(self) ? exitMapError(self, f) : mapError(self, f));
/** @internal */
const mapBothEager = /*#__PURE__*/ dual(2, (self, options) => effectIsExit(self) ? exitMapBoth(self, options) : mapBoth(self, options));
/** @internal */
const catchEager = /*#__PURE__*/ dual(2, (self, f) => {
	if (effectIsExit(self)) {
		if (self._tag === "Success") return self;
		const error = findRecoverableError(self.cause);
		if (isFailure$1(error)) return exitFailCause(error.failure);
		return f(error.success);
	}
	return catch_(self, f);
});
/** @internal */
const exitInterrupt = (fiberId) => exitFailCause(causeInterrupt(fiberId));
/** @internal */
const exitIsSuccess = (self) => self._tag === "Success";
/** @internal */
const exitIsFailure = (self) => self._tag === "Failure";
/** @internal */
const exitFilterCause = (self) => self._tag === "Failure" ? succeed$1(self.cause) : fail$1(self);
/** @internal */
const exitHasInterrupts = (self) => self._tag === "Failure" && hasInterrupts(self.cause);
/** @internal */
const exitVoid = /*#__PURE__*/ exitSucceed(void 0);
/** @internal */
const exitMap = /*#__PURE__*/ dual(2, (self, f) => self._tag === "Success" ? exitSucceed(f(self.value)) : self);
/** @internal */
const exitMapError = /*#__PURE__*/ dual(2, (self, f) => {
	if (self._tag === "Success") return self;
	return exitFailCause(causeMap(self.cause, f));
});
/** @internal */
const exitMapBoth = /*#__PURE__*/ dual(2, (self, options) => {
	if (self._tag === "Success") return exitSucceed(options.onSuccess(self.value));
	return exitFailCause(causeMap(self.cause, options.onFailure));
});
/** @internal */
const exitAsVoidAll = (exits) => {
	const failures = [];
	for (const exit of exits) if (exit._tag === "Failure") failures.push(...exit.cause.reasons);
	return failures.length === 0 ? exitVoid : exitFailCause(causeFromReasons(failures));
};
/** @internal */
const service = (service) => service;
/** @internal */
const serviceOption = (service) => withFiber((fiber) => succeed(getOption(fiber.context, service)));
/** @internal */
const serviceOptional = (service) => withFiber((fiber) => fromOption(getOption(fiber.context, service)));
/** @internal */
const updateContext = /*#__PURE__*/ dual(2, (self, f) => withFiber((fiber) => {
	const prevContext = fiber.context;
	const nextContext = f(prevContext);
	if (prevContext === nextContext) return self;
	fiber.setContext(nextContext);
	onExitUnsafe(fiber, () => {
		fiber.setContext(prevContext);
	});
	return self;
}));
/** @internal */
const updateService = /*#__PURE__*/ dual(3, (self, service, f) => updateContext(self, (s) => {
	const prev = getUnsafe(s, service);
	const next = f(prev);
	if (prev === next) return s;
	return add(s, service, next);
}));
/** @internal */
const updateServiceScoped = (service, update, options) => uninterruptible(withFiber((fiber) => {
	const original = getUnsafe(fiber.context, service);
	const updated = update(original);
	fiber.setContext(add(fiber.context, service, updated));
	return scopeAddFinalizerExit(getUnsafe(fiber.context, scopeTag), (_) => {
		const currentOption = getOption(fiber.context, service);
		if (isNone(currentOption)) return void_;
		const current = currentOption.value;
		let next;
		if (options?.reset === void 0) {
			if (current !== updated) return void_;
			next = original;
		} else next = options.reset(original, updated, current);
		fiber.setContext(add(fiber.context, service, next));
		return void_;
	});
}));
/** @internal */
const context = () => getContext;
const getContext = /*#__PURE__*/ withFiber((fiber) => succeed(fiber.context));
/** @internal */
const contextWith = (f) => withFiber((fiber) => f(fiber.context));
/** @internal */
const setContext = /*#__PURE__*/ dual(2, (self, context) => updateContext(self, constant(context)));
/** @internal */
const provideContext = /*#__PURE__*/ dual(2, (self, context) => {
	if (effectIsExit(self)) return self;
	return updateContext(self, merge(context));
});
/** @internal */
const provideService = function(first, second, third) {
	switch (arguments.length) {
		case 1: return dual(2, (self, implementation) => provideServiceImpl(self, first, implementation));
		case 2: return (self) => provideServiceImpl(self, first, second);
	}
	return provideServiceImpl(first, second, third);
};
const provideServiceImpl = (self, service, implementation) => updateContext(self, add(service, implementation));
/** @internal */
const provideServiceEffect = /*#__PURE__*/ dual(3, (self, service, acquire) => flatMap(acquire, (implementation) => provideServiceImpl(self, service, implementation)));
/** @internal */
const zip = /*#__PURE__*/ dual((args) => isEffect(args[1]), (self, that, options) => zipWith(self, that, (a, a2) => [a, a2], options));
/** @internal */
const zipWith = /*#__PURE__*/ dual((args) => isEffect(args[1]), (self, that, f, options) => options?.concurrent ? map(all([self, that], { concurrency: 2 }), ([a, a2]) => f(a, a2)) : flatMap(self, (a) => map(that, (a2) => f(a, a2))));
/** @internal */
const filterOrFail = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, predicate, orFailWith) => filterOrElse(self, predicate, orFailWith ? (a) => fail(orFailWith(a)) : () => fail(new NoSuchElementError())));
/** @internal */
const when = /*#__PURE__*/ dual(2, (self, condition) => flatMap(condition, (pass) => pass ? asSome(self) : succeedNone));
/** @internal */
const replicate = /*#__PURE__*/ dual(2, (self, n) => Array.from({ length: n }, () => self));
/** @internal */
const replicateEffect = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, n, options) => all(replicate(self, n), options));
/** @internal */
const forever = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => whileLoop({
	while: constTrue,
	body: constant(options?.disableYield ? self : flatMap(self, (_) => yieldNow)),
	step: constVoid
}));
/** @internal */
const catchCause = /*#__PURE__*/ dual(2, (self, f) => catchCauseUnary(self, f.length !== 1 ? (cause) => f(cause) : f));
const catchCauseUnary = (self, f) => new OnFailureImpl(self, f);
const OnFailureProto = /*#__PURE__*/ makePrimitiveProto({
	op: "OnFailure",
	[evaluate]: evaluateCont
});
const OnFailureImpl = function(self, f) {
	this[args] = self;
	this[contE] = f;
};
OnFailureImpl.prototype = OnFailureProto;
/** @internal */
const catchCauseIf = /*#__PURE__*/ dual(3, (self, predicate, f) => catchCauseUnary(self, (cause) => {
	if (!predicate(cause)) return failCause(cause);
	return f(cause);
}));
/** @internal */
const catchCauseFilter = /*#__PURE__*/ dual(3, (self, filter, f) => catchCauseUnary(self, (cause) => {
	const eb = filter(cause);
	return isFailure$1(eb) ? failCause(eb.failure) : f(eb.success, cause);
}));
/** @internal */
const catch_ = /*#__PURE__*/ dual(2, (self, f) => catchCauseFilter(self, findRecoverableError, (e) => f(e)));
/** @internal */
const catchNoSuchElement = (self) => matchEffect(self, {
	onFailure: (error) => isNoSuchElementError(error) ? succeedNone : fail(error),
	onSuccess: succeedSome
});
/** @internal */
const catchDefect = /*#__PURE__*/ dual(2, (self, f) => catchCauseFilter(self, findDefect, f));
/** @internal */
const tapCause = /*#__PURE__*/ dual(2, (self, f) => catchCauseUnary(self, (cause) => andThen(f(cause), failCause(cause))));
/** @internal */
const tapCauseIf = /*#__PURE__*/ dual(3, (self, predicate, f) => catchCauseIf(self, predicate, (cause) => andThen(f(cause), failCause(cause))));
/** @internal */
const tapCauseFilter = /*#__PURE__*/ dual(3, (self, filter, f) => catchCauseUnary(self, (cause) => {
	const result = filter(cause);
	if (isFailure$1(result)) return failCause(cause);
	return andThen(f(result.success, cause), failCause(cause));
}));
/** @internal */
const tapError = /*#__PURE__*/ dual(2, (self, f) => tapCauseFilter(self, findError, (e) => f(e)));
/** @internal */
const tapErrorTag = /*#__PURE__*/ dual(3, (self, k, f) => {
	const predicate = Array.isArray(k) ? (e) => hasProperty(e, "_tag") && k.includes(e._tag) : isTagged(k);
	return tapError(self, (error) => predicate(error) ? f(error) : void_);
});
/** @internal */
const tapDefect = /*#__PURE__*/ dual(2, (self, f) => tapCauseFilter(self, findDefect, (_) => f(_)));
/** @internal */
const catchIf = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, predicate, f, orElse) => catchCauseUnary(self, (cause) => {
	const error = findRecoverableError(cause);
	if (isFailure$1(error)) return failCause(error.failure);
	if (!predicate(error.success)) return orElse ? orElse(error.success) : failCause(cause);
	return f(error.success);
}));
/** @internal */
const catchFilter = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, filter, f, orElse) => catchCauseUnary(self, (cause) => {
	const error = findRecoverableError(cause);
	if (isFailure$1(error)) return failCause(error.failure);
	const result = filter(error.success);
	if (isFailure$1(result)) return orElse ? orElse(result.failure) : failCause(cause);
	return f(result.success);
}));
/** @internal */
const catchTag = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, k, f, orElse) => {
	const pred = Array.isArray(k) ? (e) => hasProperty(e, "_tag") && k.includes(e._tag) : isTagged(k);
	return catchIf(self, pred, f, orElse);
});
/** @internal */
const catchTags = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, cases, orElse) => {
	let keys;
	return catchFilter(self, (e) => {
		keys ??= Object.keys(cases);
		return hasProperty(e, "_tag") && isString(e["_tag"]) && keys.includes(e["_tag"]) ? succeed$1(e) : fail$1(e);
	}, (e) => cases[e["_tag"]](e), orElse);
});
/** @internal */
const catchReason = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, errorTag, reasonTag, f, orElse) => catchIf(self, (e) => isTagged(e, errorTag) && hasProperty(e, "reason") && (orElse !== void 0 || isTagged(e.reason, reasonTag)), (e) => {
	const reason = e.reason;
	if (isTagged(reason, reasonTag)) return f(reason, e);
	return orElse ? orElse(reason, e) : fail(e);
}));
/** @internal */
const catchReasons = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, errorTag, cases, orElse) => {
	let keys;
	return catchIf(self, (e) => isTagged(e, errorTag) && hasProperty(e, "reason") && hasProperty(e.reason, "_tag") && isString(e.reason._tag) && (orElse !== void 0 || (keys ??= Object.keys(cases)).includes(e.reason._tag)), (e) => {
		const reason = e.reason;
		keys ??= Object.keys(cases);
		if (keys.includes(reason._tag)) return cases[reason._tag](reason, e);
		return orElse ? orElse(reason, e) : fail(e);
	});
});
/** @internal */
const unwrapReason = /*#__PURE__*/ dual(2, (self, errorTag) => catchFilter(self, (e) => {
	if (isTagged(e, errorTag) && hasProperty(e, "reason")) return succeed$1(e.reason);
	return fail$1(e);
}, fail));
/** @internal */
const mapError = /*#__PURE__*/ dual(2, (self, f) => catchCauseUnary(self, (cause) => failCause(causeMap(cause, f))));
/** @internal */
const mapBoth = /*#__PURE__*/ dual(2, (self, options) => matchCauseEffect(self, {
	onFailure: (cause) => failCause(causeMap(cause, options.onFailure)),
	onSuccess: (a) => sync(() => options.onSuccess(a))
}));
/** @internal */
const orDie = (self) => catch_(self, die);
/** @internal */
const orElseSucceed = /*#__PURE__*/ dual(2, (self, f) => catch_(self, (error) => sync(() => f(error))));
/** @internal */
const firstSuccessOf = (effects) => suspend(() => {
	const iterator = effects[Symbol.iterator]();
	let state = iterator.next();
	if (state.done) return die(/* @__PURE__ */ new Error("Received an empty collection of effects"));
	function loop(current) {
		const next = iterator.next();
		if (next.done) return current.value;
		return catch_(current.value, (_) => loop(next));
	}
	return loop(state);
});
/** @internal */
const eventually = (self) => catch_(self, (_) => flatMap(yieldNow, () => eventually(self)));
/** @internal */
const ignoreCauseLogger = (log) => log === "Unhandled" ? (...message) => withFiber((fiber) => {
	const level = fiber.getRef(UnhandledLogLevel);
	return level === void 0 ? void_ : logWithLevel(level)(...message);
}) : logWithLevel(log === true ? void 0 : log);
/** @internal */
const ignore = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => {
	if (!options?.log) return matchEffect(self, {
		onFailure: (_) => void_,
		onSuccess: (_) => void_
	});
	const logEffect = ignoreCauseLogger(options.log);
	return matchCauseEffect(self, {
		onFailure(cause) {
			const error = findRecoverableError(cause);
			return isFailure$1(error) ? failCause(error.failure) : options.message === void 0 ? logEffect(cause) : logEffect(options.message, cause);
		},
		onSuccess: (_) => void_
	});
});
/** @internal */
const ignoreCause = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => {
	if (!options?.log) return matchCauseEffect(self, {
		onFailure: (_) => void_,
		onSuccess: (_) => void_
	});
	const logEffect = ignoreCauseLogger(options.log);
	return matchCauseEffect(self, {
		onFailure: (cause) => options.message === void 0 ? logEffect(cause) : logEffect(options.message, cause),
		onSuccess: (_) => void_
	});
});
/** @internal */
const option = (self) => match(self, {
	onFailure: none,
	onSuccess: some
});
/** @internal */
const result = (self) => matchEager(self, {
	onFailure: fail$1,
	onSuccess: succeed$1
});
/** @internal */
const matchCauseEffect = /*#__PURE__*/ dual(2, (self, options) => new OnSuccessAndFailureImpl(self, options.onSuccess.length !== 1 ? (a) => options.onSuccess(a) : options.onSuccess, options.onFailure.length !== 1 ? (cause) => options.onFailure(cause) : options.onFailure));
const OnSuccessAndFailureProto = /*#__PURE__*/ makePrimitiveProto({
	op: "OnSuccessAndFailure",
	[evaluate]: evaluateCont
});
const OnSuccessAndFailureImpl = function(self, onSuccess, onFailure) {
	this[args] = self;
	this[contA] = onSuccess;
	this[contE] = onFailure;
};
OnSuccessAndFailureImpl.prototype = OnSuccessAndFailureProto;
const matchSuccess = function(value, fiber) {
	const handlers = this.payload;
	return fiber.succeedWith(continuationMarksStack ? handlers.onSuccess(value) : internalCall(() => handlers.onSuccess(value)));
};
const makeMatch = (op, onFailure) => {
	const Proto = makePrimitiveProto({
		op,
		[evaluate]: evaluateCont,
		[contA]: matchSuccess,
		[contE]: onFailure
	});
	const MatchImpl = function(self, handlers) {
		this[args] = self;
		this.payload = handlers;
	};
	MatchImpl.prototype = Proto;
	return MatchImpl;
};
const MatchImpl = /*#__PURE__*/ makeMatch("Match", function(cause, fiber) {
	const error = findRecoverableError(cause);
	if (isFailure$1(error)) return failCause(error.failure);
	const handlers = this.payload;
	return fiber.succeedWith(continuationMarksStack ? handlers.onFailure(error.success) : internalCall(() => handlers.onFailure(error.success)));
});
const MatchCauseImpl = /*#__PURE__*/ makeMatch("MatchCause", function(cause, fiber) {
	const handlers = this.payload;
	return fiber.succeedWith(continuationMarksStack ? handlers.onFailure(cause) : internalCall(() => handlers.onFailure(cause)));
});
/** @internal */
const matchCause = /*#__PURE__*/ dual(2, (self, options) => new MatchCauseImpl(self, options));
/** @internal */
const matchEffect = /*#__PURE__*/ dual(2, (self, options) => matchCauseEffect(self, {
	onFailure: (cause) => {
		const error = findRecoverableError(cause);
		return isFailure$1(error) ? failCause(error.failure) : options.onFailure(error.success);
	},
	onSuccess: options.onSuccess
}));
/** @internal */
const match = /*#__PURE__*/ dual(2, (self, options) => new MatchImpl(self, options));
/** @internal */
const matchEager = /*#__PURE__*/ dual(2, (self, options) => {
	if (effectIsExit(self)) {
		if (self._tag === "Success") return exitSucceed(options.onSuccess(self.value));
		const error = findRecoverableError(self.cause);
		if (isFailure$1(error)) return exitFailCause(error.failure);
		return exitSucceed(options.onFailure(error.success));
	}
	return match(self, options);
});
/** @internal */
const matchCauseEager = /*#__PURE__*/ dual(2, (self, options) => {
	if (effectIsExit(self)) {
		if (self._tag === "Success") return exitSucceed(options.onSuccess(self.value));
		return exitSucceed(options.onFailure(self.cause));
	}
	return matchCause(self, options);
});
/** @internal */
const exit = (self) => effectIsExit(self) ? exitSucceed(self) : exitPrimitive(self);
const exitPrimitive = /*#__PURE__*/ makePrimitive({
	op: "Exit",
	[evaluate](fiber) {
		fiber._stack.push(this);
		return this[args];
	},
	[contA](value, fiber, exit) {
		return fiber.succeedWith(exit ?? exitSucceed(value));
	},
	[contE](cause, fiber, exit) {
		return fiber.succeedWith(exit ?? exitFailCause(cause));
	}
});
/** @internal */
const isFailure = /*#__PURE__*/ matchEager({
	onFailure: () => true,
	onSuccess: () => false
});
/** @internal */
const isSuccess = /*#__PURE__*/ matchEager({
	onFailure: () => false,
	onSuccess: () => true
});
/** @internal */
const delay = /*#__PURE__*/ dual(2, (self, duration) => andThen(sleep(duration), self));
/** @internal */
const timeoutOrElse = /*#__PURE__*/ dual(2, (self, options) => flatMap(timeoutOption(self, options.duration), (option) => isNone(option) ? options.orElse() : succeed(option.value)));
/** @internal */
const timeoutErrorFromDuration = (duration) => new TimeoutError(`Operation timed out after '${format(duration)}'`);
/** @internal */
const timeout = /*#__PURE__*/ dual(2, (self, duration) => {
	const decoded = fromInputUnsafe(duration);
	return timeoutOrElse(self, {
		duration: decoded,
		orElse: () => fail(timeoutErrorFromDuration(decoded))
	});
});
/** @internal */
const timeoutOption = /*#__PURE__*/ dual(2, (self, duration) => raceFirst(asSome(self), as(sleep(duration), none())));
/** @internal */
const timed = (self) => clockWith((clock) => {
	const start = clock.monotonicTimeNanosUnsafe();
	return map(self, (a) => [nanos(clock.monotonicTimeNanosUnsafe() - start), a]);
});
/** @internal */
const ScopeTypeId = "~effect/Scope";
/** @internal */
const ScopeCloseableTypeId = "~effect/Scope/Closeable";
/** @internal */
const scopeTag = /*#__PURE__*/ Service("effect/Scope");
/** @internal */
const scopeClose = (self, exit_) => withFiber((fiber) => {
	fiberEnterUninterruptibleUnsafe(fiber);
	return scopeCloseUnsafe(self, exit_) ?? void_;
});
/** @internal */
const scopeCloseUnsafe = (self, exit_) => {
	const state = self.state;
	if (state._tag === "Closed") return;
	self.state = {
		_tag: "Closed",
		exit: exit_
	};
	if (self.parent !== void 0) scopeRemoveFinalizerUnsafe(self.parent, self);
	if (state._tag === "Empty") return;
	if (state.finalizer !== void 0) return runFinalizer(state.finalizer, exit_);
	const finalizers = state.finalizers;
	if (finalizers.size === 1) return runFinalizer(finalizers.values().next().value, exit_);
	return scopeCloseFinalizers(self, finalizers, exit_);
};
const runFinalizer = (finalizer, exit_) => {
	try {
		return finalizer(exit_);
	} catch (defect) {
		return exitDie(defect);
	}
};
const combineFinalizerCause = (exit_, finalizer) => exitIsSuccess(exit_) ? finalizer : catchCauseUnary(finalizer, (cause) => failCause(causeElectDefects(causeCombine(exit_.cause, cause))));
const scopeCloseFinalizers = /*#__PURE__*/ fnUntraced(function* (self, finalizers, exit_) {
	let exits = [];
	const fibers = [];
	const arr = Array.from(finalizers);
	const parent = getCurrentFiber();
	for (let i = arr.length - 1; i >= 0; i--) {
		const [key, finalizer] = arr[i];
		if (self.strategy === "sequential") exits.push(yield* exit(runFinalizer(finalizer, exit_)));
		else if (key !== parent) fibers.push(forkUnsafe(parent, runFinalizer(finalizer, exit_), true, true, "inherit"));
	}
	if (fibers.length > 0) exits = yield* fiberAwaitAll(fibers);
	return yield* exitAsVoidAll(exits);
});
/** @internal */
const scopeForkUnsafe = (scope, finalizerStrategy) => {
	const child = makeScope(finalizerStrategy, scope);
	if (scope.state._tag === "Closed") {
		child.state = scope.state;
		return child;
	}
	scopeAddFinalizerUnsafe(scope, child, (exit) => scopeClose(child, exit));
	return child;
};
/** @internal */
const scopeAddFinalizerExit = (scope, finalizer) => {
	return suspend(() => {
		if (scope.state._tag === "Closed") return finalizer(scope.state.exit);
		scopeAddFinalizerUnsafe(scope, {}, finalizer);
		return void_;
	});
};
/** @internal */
const scopeAddFinalizerUnsafe = (scope, key, finalizer) => {
	if (scope.state._tag === "Empty") scope.state = {
		_tag: "Open",
		finalizerKey: key,
		finalizer,
		finalizers: void 0
	};
	else if (scope.state._tag === "Open") {
		const state = scope.state;
		if (state.finalizer !== void 0) {
			state.finalizers = /* @__PURE__ */ new Map([[state.finalizerKey, state.finalizer]]);
			state.finalizerKey = void 0;
			state.finalizer = void 0;
			state.finalizers.set(key, finalizer);
		} else state.finalizers.set(key, finalizer);
	}
};
/** @internal */
const scopeRemoveFinalizerUnsafe = (scope, key) => {
	if (scope.state._tag !== "Open") return;
	const state = scope.state;
	if (state.finalizerKey === key) scope.state = constScopeEmpty;
	else if (state.finalizers !== void 0) {
		state.finalizers.delete(key);
		if (state.finalizers.size === 0) scope.state = constScopeEmpty;
	}
};
/** @internal */
const scopeMakeUnsafe = (finalizerStrategy) => makeScope(finalizerStrategy, void 0);
const makeScope = (finalizerStrategy = "sequential", parent) => ({
	[ScopeCloseableTypeId]: ScopeCloseableTypeId,
	[ScopeTypeId]: ScopeTypeId,
	strategy: finalizerStrategy,
	parent,
	state: constScopeEmpty
});
const constScopeEmpty = { _tag: "Empty" };
/** @internal */
const scope = scopeTag;
/** @internal */
const provideScope = /*#__PURE__*/ provideService(scopeTag);
/** @internal */
const scoped = (self) => withFiber((fiber) => {
	const prev = fiber.context;
	const scope = scopeMakeUnsafe();
	fiber.setContext(add(fiber.context, scopeTag, scope));
	onExitUnsafe(fiber, (exit) => {
		fiber.setContext(prev);
		return scopeCloseUnsafe(scope, exit);
	});
	return self;
});
/** @internal */
const scopedWith = (f) => suspend(() => {
	const scope = scopeMakeUnsafe();
	return onExit(f(scope), (exit) => suspend(() => scopeCloseUnsafe(scope, exit) ?? void_));
});
/** @internal */
const acquireRelease = (acquire, release, options) => contextWith((context) => uninterruptibleMask((restore) => flatMap(scope, (scope) => tap(options?.interruptible ? restore(acquire) : acquire, (a) => scopeAddFinalizerExit(scope, (exit) => provideContext(release(a, exit), context))))));
/** @internal */
const addFinalizer = (finalizer) => flatMap(scope, (scope) => contextWith((context) => scopeAddFinalizerExit(scope, (exit) => provideContext(finalizer(exit), context))));
const OnExitImpl = /*#__PURE__*/ function() {
	const Proto = /*#__PURE__*/ makePrimitiveProto({
		op: "OnExit",
		[evaluate](fiber) {
			fiber._stack.push(this);
			return this.effect;
		},
		[contAll](fiber) {
			if (fiber.interruptible && this.interruptible !== true) {
				fiber._stack.push(setInterruptibleTrue);
				fiber.interruptible = false;
			}
		},
		[contA](value, _, exit) {
			exit ??= exitSucceed(value);
			let eff;
			try {
				eff = this.onExit(exit);
			} catch (defect) {
				eff = exitDie(defect);
			}
			return eff ? new ContImpl(eff, returnPayload, exit) : exit;
		},
		[contE](cause, _, exit) {
			exit ??= exitFailCause(cause);
			let eff;
			try {
				eff = this.onExit(exit);
			} catch (defect) {
				eff = exitDie(defect);
			}
			return eff ? new ContImpl(combineFinalizerCause(exit, eff), returnPayload, exit) : exit;
		}
	});
	const OnExitImpl = function(effect, onExit, interruptible) {
		this.effect = effect;
		this.onExit = onExit;
		this.interruptible = interruptible;
	};
	OnExitImpl.prototype = Proto;
	return OnExitImpl;
}();
/** @internal */
const onExitPrimitive = (effect, onExit, interruptible) => new OnExitImpl(effect, onExit, interruptible);
/**
* Pushes an exit finalizer for the current `withFiber` evaluation. Only call inside `withFiber`.
* @internal
*/
const onExitUnsafe = (fiber, f) => {
	fiber._stack.push(new OnExitImpl(void 0, f, void 0));
};
/** @internal */
const onExit = /*#__PURE__*/ dual(2, onExitPrimitive);
/** @internal */
const ensuring = /*#__PURE__*/ dual(2, (self, finalizer) => onExit(self, (_) => finalizer));
/** @internal */
const onExitIf = /*#__PURE__*/ dual(3, (self, predicate, f) => onExit(self, (exit) => {
	if (!predicate(exit)) return void_;
	return f(exit);
}));
/** @internal */
const onExitFilter = /*#__PURE__*/ dual(3, (self, filter, f) => onExit(self, (exit) => {
	const b = filter(exit);
	return isFailure$1(b) ? void_ : f(b.success, exit);
}));
/** @internal */
const onError = /*#__PURE__*/ dual(2, (self, f) => onExitFilter(self, exitFilterCause, f));
/** @internal */
const onErrorIf = /*#__PURE__*/ dual(3, (self, predicate, f) => onExitIf(self, (exit) => {
	if (exit._tag !== "Failure") return false;
	return predicate(exit.cause);
}, (exit) => f(exit.cause)));
/** @internal */
const onErrorFilter = /*#__PURE__*/ dual(3, (self, filter, f) => onExit(self, (exit) => {
	if (exit._tag !== "Failure") return void_;
	const result = filter(exit.cause);
	return isFailure$1(result) ? void_ : f(result.success, exit.cause);
}));
/** @internal */
const onInterrupt = /*#__PURE__*/ dual(2, (self, finalizer) => onErrorFilter(causeFilterInterruptors, finalizer)(self));
/** @internal */
const acquireUseRelease = (acquire, use, release) => uninterruptibleMask((restore) => flatMap(acquire, (a) => onExitPrimitive(suspend(() => restore(use(a))), (exit) => release(a, exit), true)));
/** @internal */
const acquireDisposable = (acquire) => acquireRelease(acquire, (resource) => hasProperty(resource, Symbol.asyncDispose) ? promise(() => resource[Symbol.asyncDispose]()) : sync(() => resource[Symbol.dispose]()));
/** @internal */
const cachedInvalidateWithTTL = /*#__PURE__*/ dual(2, (self, ttl) => sync(() => makeCachedUnsafe(self, typeof ttl === "function" ? (exit) => toMillis(fromInputUnsafe(ttl(exit))) : constant(toMillis(fromInputUnsafe(ttl))))));
const infiniteTTL = /*#__PURE__*/ constant(1e400);
const makeCachedUnsafe = (self, ttlMillis) => {
	let expiresAt = 0;
	let exit;
	let current;
	const join = (fiber, run) => {
		run.awaiters++;
		onExitUnsafe(fiber, () => {
			if (--run.awaiters > 0 || run.done) return;
			if (current === run) current = void 0;
			return fiberInterrupt(run.fiber);
		});
		return fiberJoin(run.fiber);
	};
	return [withFiber((fiber) => {
		if (current !== void 0) return fiber === current.fiber ? fiberJoin(current.fiber) : join(fiber, current);
		if (exit !== void 0 && (expiresAt === 1e400 || fiber.getRef(ClockRef).currentTimeMillisUnsafe() < expiresAt)) return exit;
		exit = void 0;
		const clock = fiber.getRef(ClockRef);
		const run = {
			fiber: new FiberImpl(fiber.context, true, fiber),
			awaiters: 0,
			done: false
		};
		current = run;
		const joined = join(fiber, run);
		run.fiber.evaluate(onExitPrimitive(self, (exit_) => {
			run.done = true;
			if (current !== run) return;
			current = void 0;
			if (exitHasInterrupts(exit_)) return;
			const duration = ttlMillis(exit_);
			expiresAt = duration === 1e400 ? 1e400 : clock.currentTimeMillisUnsafe() + duration;
			exit = exit_;
		}));
		return run.fiber._exit ?? joined;
	}), sync(() => {
		current = void 0;
		exit = void 0;
	})];
};
/** @internal */
const cachedWithTTL = /*#__PURE__*/ dual(2, (self, timeToLive) => map(cachedInvalidateWithTTL(self, timeToLive), (tuple) => tuple[0]));
/** @internal */
const cached = (self) => sync(() => makeCachedUnsafe(self, infiniteTTL)[0]);
/** @internal */
const interrupt = /*#__PURE__*/ withFiber((fiber) => failCause(causeInterrupt(fiber.id)));
/** @internal */
const uninterruptible = (self) => withFiber((fiber) => {
	if (!fiber.interruptible) return self;
	fiber.interruptible = false;
	fiber._stack.push(setInterruptibleTrue);
	return self;
});
const setInterruptible = /*#__PURE__*/ makePrimitive({
	op: "SetInterruptible",
	[contAll](fiber) {
		fiber.interruptible = this[args];
		if (fiber._interruptedCause && fiber.interruptible) return () => failCause(fiber._interruptedCause);
	}
});
const setInterruptibleTrue = /*#__PURE__*/ setInterruptible(true);
const setInterruptibleFalse = /*#__PURE__*/ setInterruptible(false);
const setFiberInterruptible = (fiber) => {
	fiber.interruptible = true;
	fiber._stack.push(setInterruptibleFalse);
	if (fiber._interruptedCause) return failCause(fiber._interruptedCause);
};
/**
* Makes the current fiber uninterruptible for the returned effect without an
* extra primitive. Call only within `withFiber`.
*
* @internal
*/
const fiberEnterUninterruptibleUnsafe = (fiber) => {
	const impl = fiber;
	if (!impl.interruptible) return;
	impl.interruptible = false;
	impl._stack.push(setInterruptibleTrue);
};
/** @internal */
const interruptible = (self) => withFiber((fiber) => {
	if (fiber.interruptible) return self;
	return setFiberInterruptible(fiber) ?? self;
});
/** @internal */
const uninterruptibleMask = (f) => withFiber((fiber) => {
	if (!fiber.interruptible) return f(identity);
	fiber.interruptible = false;
	fiber._stack.push(setInterruptibleTrue);
	return f(interruptible);
});
/** @internal */
const interruptibleMask = (f) => withFiber((fiber) => {
	if (fiber.interruptible) return f(identity);
	const interrupted = setFiberInterruptible(fiber);
	const effect = f(uninterruptible);
	return interrupted ?? effect;
});
/** @internal */
const abortSignal = /*#__PURE__*/ map(/*#__PURE__*/ acquireRelease(/*#__PURE__*/ sync(() => new AbortController()), (controller) => sync(() => controller.abort())), (_) => _.signal);
/** @internal */
const all = (arg, options) => {
	if (isIterable(arg)) return forEach(arg, options?.mode === "result" ? result : identity, options);
	const fields = arg;
	if (options?.discard) {
		const effects = ownEnumerableKeys(fields).map((key) => fields[key]);
		return forEach(effects, options.mode === "result" ? result : identity, options);
	}
	const f = (effect) => options?.mode === "result" ? result(effect) : effect;
	return suspend(() => {
		const keys = ownEnumerableKeys(fields);
		return map(forEach(keys.map((key) => fields[key]), f, { concurrency: options?.concurrency }), (values) => {
			const out = {};
			for (let i = 0; i < keys.length; i++) {
				const key = keys[i];
				if (key in out) Object.defineProperty(out, key, {
					value: values[i],
					writable: true,
					enumerable: true,
					configurable: true
				});
				else out[key] = values[i];
			}
			return out;
		});
	});
};
/** @internal */
const partition = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, f, options) => map(forEach(elements, (a, i) => result(f(a, i)), options), (results) => partition$1(results, identity)));
/** @internal */
const reduce = /*#__PURE__*/ dual(3, (elements, zero, f) => {
	const arr = fromIterable(elements);
	if (arr.length === 0) return sync(zero);
	return suspend(() => {
		let index = 0;
		let state = zero();
		return map(whileLoop({
			while: () => index < arr.length,
			body: () => f(state, arr[index], index),
			step(next) {
				state = next;
				index++;
			}
		}), () => state);
	});
});
/** @internal */
const validate = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, f, options) => flatMap(partition(elements, f, { concurrency: options?.concurrency }), ([passes, fails]) => {
	if (isArrayNonEmpty(fails)) return fail(fails);
	return options?.discard ? void_ : succeed(passes);
}));
/** @internal */
const findFirst = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, predicate) => suspend(() => {
	const iterator = elements[Symbol.iterator]();
	const next = iterator.next();
	if (!next.done) return findFirstLoop(iterator, 0, predicate, next.value);
	return succeed(none());
}));
const findFirstLoop = (iterator, index, predicate, value) => flatMap(predicate(value, index), (keep) => {
	if (keep) return succeed(some(value));
	const next = iterator.next();
	if (!next.done) return findFirstLoop(iterator, index + 1, predicate, next.value);
	return succeed(none());
});
/** @internal */
const findFirstFilter = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, filter) => suspend(() => {
	const iterator = elements[Symbol.iterator]();
	const next = iterator.next();
	if (!next.done) return findFirstFilterLoop(iterator, 0, filter, next.value);
	return succeed(none());
}));
const findFirstFilterLoop = (iterator, index, filter, value) => flatMap(filter(value, index), (result) => {
	if (isSuccess$1(result)) return succeed(some(result.success));
	const next = iterator.next();
	if (!next.done) return findFirstFilterLoop(iterator, index + 1, filter, next.value);
	return succeed(none());
});
/** @internal */
const whileLoop = /*#__PURE__*/ makePrimitive({
	op: "While",
	[contA](value, fiber) {
		this[args].step(value);
		if (this["~effect/Effect/args"].while()) {
			fiber._stack.push(this);
			return this[args].body();
		}
		return exitVoid;
	},
	[evaluate](fiber) {
		if (this["~effect/Effect/args"].while()) {
			fiber._stack.push(this);
			return this[args].body();
		}
		return exitVoid;
	}
});
/** @internal */
const forEach = /*#__PURE__*/ dual((args) => typeof args[1] === "function", (iterable, f, options) => suspend(() => {
	const concurrency = resolveConcurrency(options?.concurrency);
	if (concurrency === 1) return forEachSequential(iterable, f, options);
	const items = fromIterable(iterable);
	let length = items.length;
	if (length === 0) return options?.discard ? void_ : succeed([]);
	const out = options?.discard ? void 0 : new Array(length);
	const eff = forEachConcurrent({
		f,
		out
	}, items, { concurrency });
	return eff ? as(eff, out) : succeed(out);
}));
/** @internal */
const head = (self) => flatMap(self, (elements) => {
	const result = elements[Symbol.iterator]().next();
	return result.done ? fail(new NoSuchElementError()) : succeed(result.value);
});
const arrayValues = Array.prototype[Symbol.iterator];
const noArgs = [];
const forEachSequential = (iterable, f, options) => {
	const out = options?.discard ? void 0 : [];
	const iterate = iterable[Symbol.iterator];
	let index = 0;
	let loop;
	if (iterate === arrayValues && Array.isArray(iterable)) {
		const items = iterable;
		let length = Math.trunc(items.length);
		if (!(length > 0)) return out ? succeed(out) : void_;
		loop = whileLoop({
			while: () => index < length,
			body: () => f(items[index], index++),
			step: (b) => {
				if (out) out.push(b);
				length = Math.trunc(items.length);
			}
		});
	} else {
		const iterator = Reflect.apply(iterate, iterable, noArgs);
		let state = iterator.next();
		loop = whileLoop({
			while: () => !state.done,
			body: () => f(state.value, index++),
			step: (b) => {
				if (out) out.push(b);
				state = iterator.next();
			}
		});
	}
	return out ? as(loop, out) : loop;
};
/** @internal */
const resolveConcurrency = (concurrency) => concurrency === "unbounded" ? Number.POSITIVE_INFINITY : Math.max(1, concurrency ?? 1);
/** @internal */
const iterateEager = () => (options) => {
	const onItem = options.onItem;
	const step = options.step;
	const resumeSequential = (state, items, index, end, effect) => flatMap(exit(effect), (itemExit) => step(state, items[index], itemExit, index) ?? runSequential(state, items, index + 1, end) ?? void_);
	const runSequential = (state, items, index = 0, end = items.length) => {
		for (; index < end; index++) {
			const item = items[index];
			const effect = onItem(state, item, index);
			if (!effectIsExit(effect)) return resumeSequential(state, items, index, end, effect);
			const terminal = step(state, item, effect, index);
			if (terminal) return terminal._tag === "Failure" ? terminal : void 0;
		}
	};
	return runSequential;
};
const iterateConcurrentImpl = (options) => {
	const onItem = options.onItem;
	const step = options.step;
	return (state, items, opts) => {
		let index = 0;
		const end = opts.end ?? items.length;
		const concurrency = opts.concurrency;
		let done = false;
		let parentFiber;
		let fibers;
		let resume;
		let terminal;
		let effect;
		const failDefect = (error) => {
			const defect = exitDie(error);
			terminal = defect;
			done = true;
			return fibers && fibers.size > 0 ? flatMap(uninterruptible(fiberInterruptAll(Array.from(fibers))), () => terminal ?? defect) : defect;
		};
		const go = () => {
			let paused = false;
			for (; !terminal && index < end; index++) {
				const item = items[index];
				const eff = effect ?? onItem(state, item, index);
				if (effectIsExit(eff)) {
					terminal = step(state, item, eff, index);
					if (terminal) break;
				} else if (!parentFiber) {
					fibers = /* @__PURE__ */ new Set();
					return callbackNoSignal((cb) => {
						parentFiber = getCurrentFiber();
						effect = eff;
						resume = cb;
						let result;
						try {
							result = go();
						} catch (error) {
							return cb(failDefect(error));
						}
						if (result) return cb(result);
						return suspend(() => {
							terminal ??= exitVoid;
							return flatMap(fibers ? fiberInterruptAll(fibers) : void_, () => terminal?._tag === "Failure" ? terminal : void_);
						});
					}, fibers);
				} else {
					effect = void 0;
					const fiber = forkUnsafe(parentFiber, eff, true, true, "inherit");
					if (fiber._exit) {
						terminal = step(state, item, fiber._exit, index);
						if (terminal) break;
						continue;
					}
					fibers.add(fiber);
					const currentIndex = index;
					fiber.addObserver((exit) => {
						fibers.delete(fiber);
						try {
							if (terminal) {
								if (exit._tag === "Failure") {
									const reasons = exit.cause.reasons.filter((reason) => reason._tag !== "Interrupt");
									if (reasons.length > 0) {
										const cause = causeFromReasons(reasons);
										terminal = exitFailCause(terminal._tag === "Failure" ? causeElectDefects(causeCombine(terminal.cause, cause)) : cause);
									}
								}
							} else {
								const result = step(state, item, exit, currentIndex);
								if (result) {
									terminal = result;
									go();
								}
							}
							if (paused) {
								const eff = go();
								if (eff) resume(eff);
							} else if (done && fibers.size === 0) resume(terminal ?? void_);
						} catch (error) {
							resume(failDefect(error));
						}
					});
					if (fibers.size < concurrency) continue;
					paused = true;
					index++;
					return;
				}
			}
			done = true;
			if (terminal) {
				if (fibers && fibers.size > 0) {
					const annotations = fiberStackAnnotations(parentFiber);
					fibers.forEach((f) => f.interruptUnsafe(parentFiber.id, annotations));
					return;
				}
				if (resume || terminal._tag === "Failure") return terminal;
			} else if (resume) {
				if (!fibers) return exitVoid;
				else if (fibers.size === 0) resume(void_);
			}
		};
		return go();
	};
};
/** @internal */
const iterateConcurrent = () => (options) => iterateConcurrentImpl(options);
const forEachConcurrent = /*#__PURE__*/ iterateConcurrentImpl({
	onItem(state, item, index) {
		return state.f(item, index);
	},
	step(state, _, exit, index) {
		if (exit._tag === "Failure") return exit;
		else if (state.out) state.out[index] = exit.value;
	}
});
/** @internal */
const filterOrElse = /*#__PURE__*/ dual(3, (self, predicate, orElse) => flatMap(self, (a) => predicate(a) ? succeed(a) : orElse(a)));
/** @internal */
const filterMapOrElse = /*#__PURE__*/ dual(3, (self, filter, orElse) => flatMap(self, (a) => {
	const result = filter(a);
	return isFailure$1(result) ? orElse(result.failure) : succeed(result.success);
}));
/** @internal */
const filterMapOrFail = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, filter, orFailWith) => filterMapOrElse(self, filter, orFailWith ? (x) => fail(orFailWith(x)) : () => fail(new NoSuchElementError())));
/** @internal */
const filter = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, predicate, options) => map(forEach(elements, (a, i) => {
	const result = predicate(a, i);
	if (typeof result === "boolean") return succeed(result ? some(a) : none());
	return map(result, (keep) => keep ? some(a) : none());
}, options), getSomes));
/** @internal */
const filterMap = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, filter) => suspend(() => {
	const out = [];
	for (const a of elements) {
		const result = filter(a);
		if (isSuccess$1(result)) out.push(result.success);
	}
	return succeed(out);
}));
/** @internal */
const filterMapEffect = /*#__PURE__*/ dual((args) => isIterable(args[0]) && !isEffect(args[0]), (elements, filter, options) => suspend(() => {
	const out = [];
	return as(forEach(elements, (a) => map(filter(a), (result) => {
		if (isSuccess$1(result)) out.push(result.success);
	}), {
		discard: true,
		concurrency: options?.concurrency
	}), out);
}));
/** @internal */
const Do = /*#__PURE__*/ succeed({});
/** @internal */
const bindTo = /*#__PURE__*/ bindTo$1(map);
/** @internal */
const bind = /*#__PURE__*/ bind$1(map, flatMap);
/** @internal */
const let_ = /*#__PURE__*/ let_$1(map);
/** @internal */
const forkChild = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => withFiberSucceed((fiber) => {
	interruptChildrenPatch();
	return forkUnsafe(fiber, self, options?.startImmediately, false, options?.uninterruptible ?? false);
}));
/** @internal */
const forkUnsafe = (parent, effect, immediate = false, daemon = false, uninterruptible = false) => {
	const parentRuntime = parent;
	const interruptible = uninterruptible === "inherit" ? parentRuntime.interruptible : !uninterruptible;
	const child = new FiberImpl(parentRuntime.context, interruptible, parentRuntime);
	if (!daemon) {
		parentRuntime.children().add(child);
		child._parent = parentRuntime;
	}
	if (immediate) child.evaluate(effect);
	else {
		child._asyncContext = captureAsyncContext();
		child.yieldNow(effect, 0, false, parentRuntime.currentDispatcher);
	}
	return child;
};
/** @internal */
const forkDetach = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => withFiberSucceed((fiber) => forkUnsafe(fiber, self, options?.startImmediately, true, options?.uninterruptible)));
/** @internal */
const awaitAllChildren = (self) => withFiber((fiber) => {
	const initialChildren = fiber._children && new Set(fiber._children);
	const isInterruptible = fiber.interruptible;
	return onExitPrimitive(self, (_) => {
		let children = fiber._children;
		if (children === void 0 || children.size === 0) return void_;
		else if (initialChildren) children = filter$1(children, (child) => !initialChildren.has(child));
		const awaitChildren = asVoid(fiberAwaitAll(children));
		return isInterruptible ? interruptible(awaitChildren) : awaitChildren;
	});
});
const fiberScopeFinalizer = (fiber) => () => withFiber((current) => current === fiber ? void_ : fiberInterrupt(fiber));
/** @internal */
const forkIn = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, scope, options) => withFiber((parent) => {
	const fiber = scope.state._tag === "Closed" ? new FiberImpl(parent.context, true, parent) : forkUnsafe(parent, self, options?.startImmediately, true, options?.uninterruptible);
	if (!fiber._exit) {
		if (scope.state._tag !== "Closed") {
			scopeAddFinalizerUnsafe(scope, fiber, fiberScopeFinalizer(fiber));
			fiber.addObserver(() => scopeRemoveFinalizerUnsafe(scope, fiber));
		} else fiber.interruptUnsafe(parent.id, fiberStackAnnotations(parent));
	}
	return succeed(fiber);
}));
/** @internal */
const forkScoped = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => flatMap(scope, (scope) => forkIn(self, scope, options)));
const runFiber = (context, effect, options) => {
	const fiber = new FiberImpl(context, options?.uninterruptible !== true);
	fiber.evaluate(effect);
	if (!fiber._exit) {
		const signal = options?.signal;
		if (signal) {
			if (signal.aborted) fiber.interruptUnsafe();
			else {
				const abort = () => fiber.interruptUnsafe();
				signal.addEventListener("abort", abort, { once: true });
				fiber.addObserver(() => signal.removeEventListener("abort", abort));
			}
		}
		options?.onFiberStart?.(fiber);
	}
	return fiber;
};
/** @internal */
const runForkWith = (context) => (effect, options) => runFiber(options?.scheduler ? addUnsafe(context, SchedulerKey, options.scheduler) : context, effect, options);
/** @internal */
const fiberRunIn = /*#__PURE__*/ dual(2, (self, scope) => {
	if (self._exit) return self;
	else if (scope.state._tag === "Closed") {
		self.interruptUnsafe(self.id);
		return self;
	}
	scopeRemoveFinalizerUnsafe(scope, self);
	scopeAddFinalizerUnsafe(scope, self, fiberScopeFinalizer(self));
	self.addObserver(() => scopeRemoveFinalizerUnsafe(scope, self));
	return self;
});
/** @internal */
const runFork = (effect, options) => runFiber(options?.scheduler ? makeUnsafe(/* @__PURE__ */ new Map([[SchedulerKey, options.scheduler]])) : empty$1(), effect, options);
/** @internal */
const runCallbackWith = (context) => {
	const runFork = runForkWith(context);
	return (effect, options) => {
		const fiber = runFork(effect, options);
		if (options?.onExit) fiber.addObserver(options.onExit);
		return (interruptor) => {
			return fiber.interruptUnsafe(interruptor);
		};
	};
};
/** @internal */
const runCallback = /*#__PURE__*/ runCallbackWith(/*#__PURE__*/ empty$1());
/** @internal */
const runPromiseExitWith = (context) => {
	const runFork = runForkWith(context);
	return (effect, options) => {
		const fiber = runFork(effect, options);
		return new Promise((resolve) => {
			fiber.addObserver((exit) => resolve(exit));
		});
	};
};
/** @internal */
const runPromiseExit = /*#__PURE__*/ runPromiseExitWith(/*#__PURE__*/ empty$1());
/** @internal */
const runPromiseWith = (context) => {
	const runPromiseExit = runPromiseExitWith(context);
	return (effect, options) => runPromiseExit(effect, options).then((exit) => {
		if (exit._tag === "Failure") throw causeSquash(exit.cause);
		return exit.value;
	});
};
/** @internal */
const runPromise = /*#__PURE__*/ runPromiseWith(/*#__PURE__*/ empty$1());
/** @internal */
const runSyncExitWith = (context) => {
	const runFork = runForkWith(context);
	return (effect) => {
		if (effectIsExit(effect)) return effect;
		const scheduler = new MixedScheduler("sync");
		const fiber = runFork(effect, { scheduler });
		fiber._dispatcher?.flush();
		return fiber._exit ?? exitDie(new AsyncFiberError(fiber));
	};
};
/** @internal */
const runSyncExit = /*#__PURE__*/ runSyncExitWith(/*#__PURE__*/ empty$1());
/** @internal */
const runSyncWith = (context) => {
	const runSyncExit = runSyncExitWith(context);
	return (effect) => {
		const exit = runSyncExit(effect);
		if (exit._tag === "Failure") throw causeSquash(exit.cause);
		return exit.value;
	};
};
/** @internal */
const runSync = /*#__PURE__*/ runSyncWith(/*#__PURE__*/ empty$1());
/** @internal */
const tracer = /*#__PURE__*/ withFiber((fiber) => succeed(fiber.getRef(Tracer)));
/** @internal */
const withTracer = /*#__PURE__*/ dual(2, (effect, tracer) => provideService(effect, Tracer, tracer));
/** @internal */
const withTracerEnabled = /*#__PURE__*/ provideService(TracerEnabled);
/** @internal */
const withTracerTiming = /*#__PURE__*/ provideService(TracerTimingEnabled);
const bigint0 = /*#__PURE__*/ BigInt(0);
const NoopSpanProto = {
	_tag: "Span",
	spanId: "noop",
	traceId: "noop",
	sampled: false,
	status: {
		_tag: "Ended",
		startTime: bigint0,
		endTime: bigint0,
		exit: exitVoid
	},
	attributes: /*#__PURE__*/ new Map(),
	links: [],
	kind: "internal",
	attribute() {},
	event() {},
	end() {},
	addLinks() {}
};
/** @internal */
const noopSpan = (options) => Object.assign(Object.create(NoopSpanProto), options);
/** @internal */
const filterDisablePropagation = (span) => {
	if (!span) return none();
	return get(span.annotations, DisablePropagation) ? span._tag === "Span" ? filterDisablePropagation(getOrUndefined(span.parent)) : none() : some(span);
};
/** @internal */
const makeSpanUnsafe = (fiber, name, options) => {
	const disablePropagation = !fiber.cache.tracerEnabled || options?.annotations && get(options.annotations, DisablePropagation);
	const parent = options?.parent !== void 0 ? some(options.parent) : options?.root ? none() : filterDisablePropagation(fiber.cache.span);
	let span;
	if (disablePropagation) span = noopSpan({
		name,
		parent,
		annotations: add(options?.annotations ?? empty$1(), DisablePropagation, true)
	});
	else {
		const tracer = fiber.cache.tracer ?? nativeTracer;
		const clock = fiber.getRef(ClockRef);
		const timingEnabled = fiber.getRef(TracerTimingEnabled);
		const annotationsFromEnv = fiber.getRef(TracerSpanAnnotations);
		const linksFromEnv = fiber.getRef(TracerSpanLinks);
		const level = options?.level ?? fiber.getRef(CurrentTraceLevel);
		const links = options?.links !== void 0 ? [...linksFromEnv, ...options.links] : linksFromEnv.length === 0 ? [] : linksFromEnv.slice();
		span = tracer.span({
			name,
			parent,
			annotations: options?.annotations ?? empty$1(),
			links,
			startTime: timingEnabled ? clock.currentTimeNanosUnsafe() : bigint0,
			kind: options?.kind ?? "internal",
			root: options?.root ?? false,
			sampled: options?.sampled ?? (isSome(parent) && parent.value.sampled === false ? false : !isLogLevelGreaterThan(fiber.getRef(MinimumTraceLevel), level))
		});
		for (const key in annotationsFromEnv) span.attribute(key, annotationsFromEnv[key]);
		if (options?.attributes !== void 0) for (const key in options.attributes) span.attribute(key, options.attributes[key]);
	}
	return span;
};
/** @internal */
const makeSpan = (name, options) => withFiber((fiber) => succeed(makeSpanUnsafe(fiber, name, options)));
/** @internal */
const makeSpanScoped = (name, options) => uninterruptible(withFiber((fiber) => {
	const scope = getUnsafe(fiber.context, scopeTag);
	const span = makeSpanUnsafe(fiber, name, options ?? {});
	const clock = fiber.getRef(ClockRef);
	const timingEnabled = fiber.getRef(TracerTimingEnabled);
	return as(scopeAddFinalizerExit(scope, (exit) => endSpan(span, exit, clock, timingEnabled)), span);
}));
/** @internal */
const withSpanScoped = function() {
	const dataFirst = typeof arguments[0] !== "string";
	const name = dataFirst ? arguments[1] : arguments[0];
	const options = addSpanStackTrace(dataFirst ? arguments[2] : arguments[1]);
	if (dataFirst) {
		const self = arguments[0];
		return flatMap(makeSpanScoped(name, options), (span) => withParentSpan(self, span, options));
	}
	return (self) => flatMap(makeSpanScoped(name, options), (span) => withParentSpan(self, span, options));
};
const provideSpanStackFrame = (name, stack) => {
	stack = typeof stack === "function" ? stack : constUndefined;
	return updateService(CurrentStackFrame, (parent) => ({
		name,
		stack,
		parent
	}));
};
/** @internal */
const spanAnnotations = TracerSpanAnnotations;
/** @internal */
const spanLinks = TracerSpanLinks;
/** @internal */
const linkSpans = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, span, attributes = {}) => {
	const links = (Array.isArray(span) ? span : [span]).map((span) => ({
		span,
		attributes
	}));
	return updateService(self, TracerSpanLinks, (current) => [...current, ...links]);
});
/** @internal */
const endSpanUnsafe = (span, exit, clock, timingEnabled) => {
	if (span.status._tag === "Ended") return;
	span.end(timingEnabled ? clock.currentTimeNanosUnsafe() : bigint0, exit);
};
/** @internal */
const endSpan = (span, exit, clock, timingEnabled) => sync(() => endSpanUnsafe(span, exit, clock, timingEnabled));
/** @internal */
const useSpan = (name, ...args) => {
	const options = args.length === 1 ? void 0 : args[0];
	const evaluate = args[args.length - 1];
	return withFiber((fiber) => {
		const span = makeSpanUnsafe(fiber, name, options);
		const clock = fiber.getRef(ClockRef);
		const timingEnabled = fiber.getRef(TracerTimingEnabled);
		onExitUnsafe(fiber, (exit) => endSpan(span, exit, clock, timingEnabled));
		return evaluate(span);
	});
};
const provideParentSpan = /*#__PURE__*/ provideService(ParentSpan);
/** @internal */
const withParentSpan = function() {
	const dataFirst = isEffect(arguments[0]);
	const span = dataFirst ? arguments[1] : arguments[0];
	let options = dataFirst ? arguments[2] : arguments[1];
	let provideStackFrame = identity;
	if (span._tag === "Span") {
		options = addSpanStackTrace(options);
		provideStackFrame = provideSpanStackFrame(span.name, options?.captureStackTrace);
	}
	if (dataFirst) return provideParentSpan(provideStackFrame(arguments[0]), span);
	return (self) => provideParentSpan(provideStackFrame(self), span);
};
/** @internal */
const withSpan = function() {
	const dataFirst = typeof arguments[0] !== "string";
	const name = dataFirst ? arguments[1] : arguments[0];
	const captured = addSpanStackTrace(arguments[2]).captureStackTrace;
	const stack = typeof captured === "function" ? captured : constUndefined;
	const frame = (parent, span) => ({
		name: span.name,
		stack,
		parent
	});
	if (dataFirst) return withSpanAndFrame(arguments[0], name, arguments[2], frame);
	const fnArg = typeof arguments[1] === "function" ? arguments[1] : void 0;
	const options = fnArg ? void 0 : arguments[1];
	return (self, ...args) => withSpanAndFrame(self, name, fnArg ? fnArg(...args) : options, frame);
};
const withSpanAndFrame = (self, name, options, frame) => withFiber((fiber) => {
	const span = makeSpanUnsafe(fiber, name, options);
	const clock = fiber.getRef(ClockRef);
	const timingEnabled = fiber.getRef(TracerTimingEnabled);
	const context = fiber.context;
	onExitUnsafe(fiber, (exit) => {
		fiber.setContext(context);
		if (fiber.cache.tracerContext) return endSpan(span, exit, clock, timingEnabled);
		endSpanUnsafe(span, exit, clock, timingEnabled);
	});
	fiber.setContext(add(add(context, ParentSpan, span), CurrentStackFrame, frame(fiber.cache.stackFrame, span)));
	return self;
});
/** @internal */
const annotateSpans = /*#__PURE__*/ dual((args) => isEffect(args[0]), (effect, ...args) => updateService(effect, TracerSpanAnnotations, (annotations) => {
	const newAnnotations = args.length === 1 ? {
		...annotations,
		...args[0]
	} : { ...annotations };
	if (args.length === 1) return newAnnotations;
	else assignProperty(newAnnotations, args[0], args[1]);
	return newAnnotations;
}));
/** @internal */
const annotateCurrentSpan = (...args) => withFiber((fiber) => {
	const span = fiber.currentSpanLocal;
	if (span && span.status._tag !== "Ended") {
		if (args.length === 1) for (const [key, value] of Object.entries(args[0])) span.attribute(key, value);
		else span.attribute(args[0], args[1]);
	}
	return void_;
});
/** @internal */
const currentSpan = /*#__PURE__*/ withFiber((fiber) => {
	const span = fiber.currentSpanLocal;
	return span ? succeed(span) : fail(new NoSuchElementError());
});
/** @internal */
const currentParentSpan = /*#__PURE__*/ serviceOptional(ParentSpan);
/** @internal */
const ClockRef = /*#__PURE__*/ Reference("effect/Clock", { defaultValue: () => new ClockImpl() });
const MAX_TIMER_MILLIS = 2 ** 31 - 1;
var ClockImpl = class {
	currentTimeMillisUnsafe() {
		return Date.now();
	}
	currentTimeMillis = /*#__PURE__*/ sync(() => this.currentTimeMillisUnsafe());
	currentTimeNanosUnsafe() {
		return wallTimeNanos();
	}
	currentTimeNanos = /*#__PURE__*/ sync(() => this.currentTimeNanosUnsafe());
	monotonicTimeNanosUnsafe() {
		return monotonicNowNanos();
	}
	monotonicTimeNanos = /*#__PURE__*/ sync(() => this.monotonicTimeNanosUnsafe());
	sleep(duration) {
		return this.sleepMillis(toMillis(duration));
	}
	sleepMillis(millis) {
		if (millis <= 0) return yieldNow;
		else if (!Number.isFinite(millis)) return never;
		return callbackNoSignal((resume) => {
			const continuation = millis > MAX_TIMER_MILLIS ? this.sleepMillis(millis - MAX_TIMER_MILLIS) : void_;
			const handle = setTimeout(() => resume(continuation), Math.min(millis, MAX_TIMER_MILLIS));
			return sync(() => clearTimeout(handle));
		});
	}
};
const nanosPerMilli = /*#__PURE__*/ BigInt(1e6);
/** @internal */
const monotonicNowNanos = /*#__PURE__*/ function() {
	const processHrtime = globalThis.process?.hrtime;
	if (typeof processHrtime?.bigint === "function") return () => processHrtime.bigint();
	if (typeof performance !== "undefined" && typeof performance.now === "function") return () => BigInt(Math.round(performance.now() * 1e6));
	let previous = /*#__PURE__*/ BigInt(0);
	return () => {
		const current = BigInt(Date.now()) * nanosPerMilli;
		if (current > previous) previous = current;
		return previous;
	};
}();
const wallTimeNanos = /*#__PURE__*/ function() {
	const reanchorThresholdNanos = /*#__PURE__*/ BigInt(1e9);
	let origin;
	return () => {
		const monotonic = monotonicNowNanos();
		const wall = BigInt(Date.now()) * nanosPerMilli;
		if (origin === void 0) origin = wall - monotonic;
		else {
			const projected = origin + monotonic;
			if ((wall > projected ? wall - projected : projected - wall) > reanchorThresholdNanos) origin = wall - monotonic;
		}
		return origin + monotonic;
	};
}();
/** @internal */
const clockWith = (f) => withFiber((fiber) => f(fiber.getRef(ClockRef)));
/** @internal */
const sleep = (duration) => clockWith((clock) => clock.sleep(fromInputUnsafe(duration)));
/** @internal */
const currentTimeMillis = /*#__PURE__*/ clockWith((clock) => clock.currentTimeMillis);
/** @internal */
const TimeoutErrorTypeId = "~effect/Cause/TimeoutError";
/** @internal */
const isTimeoutError = (u) => hasProperty(u, TimeoutErrorTypeId);
/** @internal */
var TimeoutError = class extends (/*#__PURE__*/ TaggedError("TimeoutError")) {
	[TimeoutErrorTypeId] = TimeoutErrorTypeId;
	constructor(message) {
		super({ message });
	}
};
/** @internal */
const IllegalArgumentErrorTypeId = "~effect/Cause/IllegalArgumentError";
/** @internal */
const isIllegalArgumentError = (u) => hasProperty(u, IllegalArgumentErrorTypeId);
/** @internal */
var IllegalArgumentError = class extends (/*#__PURE__*/ TaggedError("IllegalArgumentError")) {
	[IllegalArgumentErrorTypeId] = IllegalArgumentErrorTypeId;
	constructor(message) {
		super({ message });
	}
};
/** @internal */
const ExceededCapacityErrorTypeId = "~effect/Cause/ExceededCapacityError";
/** @internal */
const isExceededCapacityError = (u) => hasProperty(u, ExceededCapacityErrorTypeId);
/** @internal */
var ExceededCapacityError = class extends (/*#__PURE__*/ TaggedError("ExceededCapacityError")) {
	[ExceededCapacityErrorTypeId] = ExceededCapacityErrorTypeId;
	constructor(message) {
		super({ message });
	}
};
/** @internal */
const AsyncFiberErrorTypeId = "~effect/Cause/AsyncFiberError";
/** @internal */
const isAsyncFiberError = (u) => hasProperty(u, AsyncFiberErrorTypeId);
/** @internal */
var AsyncFiberError = class extends (/*#__PURE__*/ TaggedError("AsyncFiberError")) {
	[AsyncFiberErrorTypeId] = AsyncFiberErrorTypeId;
	constructor(fiber) {
		super({
			message: "An asynchronous Effect was executed with Effect.runSync",
			fiber
		});
	}
};
/** @internal */
const UnknownErrorTypeId = "~effect/Cause/UnknownError";
/** @internal */
const isUnknownError = (u) => hasProperty(u, UnknownErrorTypeId);
/** @internal */
var UnknownError = class extends (/*#__PURE__*/ TaggedError("UnknownError")) {
	[UnknownErrorTypeId] = UnknownErrorTypeId;
	constructor(cause, message) {
		super({
			message,
			cause
		});
	}
};
/** @internal */
const ConsoleRef = /*#__PURE__*/ Reference("effect/Console", { defaultValue: () => globalThis.console });
/** @internal */
const logLevelToOrder = (level) => {
	switch (level) {
		case "All": return Number.MIN_SAFE_INTEGER;
		case "Fatal": return 5e4;
		case "Error": return 4e4;
		case "Warn": return 3e4;
		case "Info": return 2e4;
		case "Debug": return 1e4;
		case "Trace": return 0;
		case "None": return Number.MAX_SAFE_INTEGER;
	}
};
/** @internal */
const LogLevelOrder = /*#__PURE__*/ mapInput(Number$1, logLevelToOrder);
/** @internal */
const isLogLevelGreaterThan = /*#__PURE__*/ isGreaterThan(LogLevelOrder);
/** @internal */
const CurrentLoggers = /*#__PURE__*/ Reference("effect/Logger/CurrentLoggers", { defaultValue: () => /* @__PURE__ */ new Set([defaultLogger, tracerLogger]) });
/** @internal */
const LogToStderr = /*#__PURE__*/ Reference("effect/Logger/LogToStderr", { defaultValue: constFalse });
/** @internal */
const annotateLogsScoped = function() {
	const entries = typeof arguments[0] === "string" ? [[arguments[0], arguments[1]]] : Object.entries(arguments[0]);
	return uninterruptible(withFiber((fiber) => {
		const prev = fiber.getRef(CurrentLogAnnotations);
		const next = { ...prev };
		for (let i = 0; i < entries.length; i++) {
			const [key, value] = entries[i];
			assignProperty(next, key, value);
		}
		fiber.setContext(add(fiber.context, CurrentLogAnnotations, next));
		return scopeAddFinalizerExit(getUnsafe(fiber.context, scopeTag), (_) => {
			const current = fiber.getRef(CurrentLogAnnotations);
			const next = { ...current };
			for (let i = 0; i < entries.length; i++) {
				const [key, value] = entries[i];
				if (current[key] !== value && !Object.is(current[key], value)) continue;
				if (Object.hasOwn(prev, key)) assignProperty(next, key, prev[key]);
				else delete next[key];
			}
			fiber.setContext(add(fiber.context, CurrentLogAnnotations, next));
			return void_;
		});
	}));
};
/** @internal */
const LoggerTypeId = "~effect/Logger";
const LoggerProto = {
	[LoggerTypeId]: {
		_Message: identity,
		_Output: identity
	},
	pipe() {
		return pipeArguments(this, arguments);
	}
};
/** @internal */
const loggerMake = (log) => {
	const self = Object.create(LoggerProto);
	self.log = log;
	return self;
};
/**
* Sanitize a given string by replacing spaces, equal signs, and double quotes
* with underscores.
*
* @internal
*/
const formatLabel = (key) => key.replace(/[\s="]/g, "_");
/**
* Formats a log span into a `<label>=<value>ms` string.
*
* @internal
*/
const formatLogSpan = (self, now) => {
	return `${formatLabel(self[0])}=${now - self[1]}ms`;
};
/** @internal */
const logWithLevel = (level) => (...message) => {
	let cause = void 0;
	for (let i = 0, len = message.length; i < len; i++) {
		const msg = message[i];
		if (isCause(msg)) {
			if (cause) message.splice(i, 1);
			else message = message.slice(0, i).concat(message.slice(i + 1));
			cause = cause ? causeFromReasons(cause.reasons.concat(msg.reasons)) : msg;
			i--;
		}
	}
	if (cause === void 0) cause = causeEmpty;
	return withFiber((fiber) => {
		const logLevel = level ?? fiber.cache.logLevel;
		if (isLogLevelGreaterThan(fiber.cache.minimumLogLevel, logLevel)) return void_;
		const clock = fiber.getRef(ClockRef);
		const loggers = fiber.getRef(CurrentLoggers);
		if (loggers.size > 0) {
			const date = new Date(clock.currentTimeMillisUnsafe());
			for (const logger of loggers) logger.log({
				cause,
				fiber,
				date,
				logLevel,
				message
			});
		}
		return void_;
	});
};
const colors = {
	bold: "1",
	red: "31",
	green: "32",
	yellow: "33",
	blue: "34",
	cyan: "36",
	white: "37",
	gray: "90",
	black: "30",
	bgBrightRed: "101"
};
colors.gray, colors.blue, colors.green, colors.yellow, colors.red, colors.bgBrightRed, colors.black;
const defaultDateFormat = (date) => `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}:${date.getSeconds().toString().padStart(2, "0")}.${date.getMilliseconds().toString().padStart(3, "0")}`;
/** @internal */
const defaultLogger = /*#__PURE__*/ loggerMake(({ cause, date, fiber, logLevel, message }) => {
	const message_ = Array.isArray(message) ? message.slice() : [message];
	if (cause.reasons.length > 0) message_.push(causePretty(cause));
	const now = date.getTime();
	const spans = fiber.getRef(CurrentLogSpans);
	let spanString = "";
	for (const span of spans) spanString += ` ${formatLogSpan(span, now)}`;
	const annotations = fiber.getRef(CurrentLogAnnotations);
	if (Object.keys(annotations).length > 0) message_.push(annotations);
	const console = fiber.getRef(ConsoleRef);
	(fiber.getRef(LogToStderr) ? console.error : console.log)(`[${defaultDateFormat(date)}] ${logLevel.toUpperCase()} (#${fiber.id})${spanString}:`, ...message_);
});
/** @internal */
const tracerLogger = /*#__PURE__*/ loggerMake(({ cause, fiber, logLevel, message }) => {
	const clock = fiber.getRef(ClockRef);
	const annotations = fiber.getRef(CurrentLogAnnotations);
	const span = fiber.cache.span;
	if (span === void 0 || span._tag === "ExternalSpan" || span.status._tag === "Ended") return;
	const attributes = {};
	for (const [key, value] of Object.entries(annotations)) assignProperty(attributes, key, value);
	attributes["effect.fiberId"] = fiber.id;
	attributes["effect.logLevel"] = logLevel.toUpperCase();
	if (cause.reasons.length > 0) attributes["effect.cause"] = causePretty(cause);
	span.event(toStringUnknown(Array.isArray(message) && message.length === 1 ? message[0] : message), clock.currentTimeNanosUnsafe(), attributes);
});
/** @internal */
function interruptChildrenPatch() {
	fiberMiddleware.interruptChildren ??= fiberInterruptChildren;
}
/** @internal */
const undefined_ = /*#__PURE__*/ succeed(void 0);
/** @internal */
const withErrorReporting = /*#__PURE__*/ dual((args) => isEffect(args[0]), (self, options) => onError(self, (cause) => withFiber((fiber) => {
	reportCauseUnsafe(fiber, cause, options?.defectsOnly);
	return void_;
})));
/** @internal */
const reportCauseUnsafe = (fiber, cause, defectsOnly) => {
	const reporters = fiber.getRef(CurrentErrorReporters);
	if (reporters.size === 0) return;
	if (defectsOnly && !hasDies(cause)) return;
	const opts = {
		cause,
		fiber,
		timestamp: fiber.getRef(ClockRef).currentTimeNanosUnsafe()
	};
	reporters.forEach((reporter) => reporter.report(opts));
};
export { AsyncFiberError, AsyncFiberErrorTypeId, ClockRef, ConsoleRef, CurrentLoggers, Do, ExceededCapacityError, ExceededCapacityErrorTypeId, FiberImpl, FiberTypeId, IllegalArgumentError, IllegalArgumentErrorTypeId, Interrupt, LogLevelOrder, LogToStderr, LoggerTypeId, ScopeCloseableTypeId, ScopeTypeId, TimeoutError, TimeoutErrorTypeId, UnknownError, UnknownErrorTypeId, abortSignal, acquireDisposable, acquireRelease, acquireUseRelease, addFinalizer, all, andThen, annotateCurrentSpan, annotateLogsScoped, annotateSpans, as, asSome, asVoid, awaitAllChildren, bind, bindTo, cached, cachedInvalidateWithTTL, cachedWithTTL, callback, callbackNoSignal, catchCause, catchCauseFilter, catchCauseIf, catchDefect, catchEager, catchFilter, catchIf, catchNoSuchElement, catchReason, catchReasons, catchTag, catchTags, catch_, causeAnnotations, causeElectDefects, causeFilterInterruptors, causeInterrupt, causeInterruptors, causeMap, causePretty, causePrettyError, causePrettyErrors, causeSquash, clockWith, context, contextWith, currentParentSpan, currentSpan, currentTimeMillis, defaultLogger, delay, die, effectIsExit, endSpan, endSpanUnsafe, ensuring, eventually, exit, exitAsVoidAll, exitFilterCause, exitHasInterrupts, exitInterrupt, exitIsFailure, exitIsSuccess, exitMap, exitMapBoth, exitMapError, exitVoid, fail, failCause, failCauseSync, failSync, fiber, fiberAwait, fiberAwaitAll, fiberEnterUninterruptibleUnsafe, fiberId, fiberInterrupt, fiberInterruptAll, fiberInterruptAllAs, fiberInterruptAs, fiberJoin, fiberJoinAll, fiberRunIn, filter, filterDisablePropagation, filterMap, filterMapEffect, filterMapOrElse, filterMapOrFail, filterOrElse, filterOrFail, findDefect, findDie, findError, findErrorOption, findFail, findFirst, findFirstFilter, findInterrupt, findRecoverableError, firstSuccessOf, flatMap, flatMapEager, flatten, flip, fn, fnUntraced, fnUntracedEager, forEach, forever, forkChild, forkDetach, forkIn, forkScoped, forkUnsafe, formatLabel, formatLogSpan, fromNullishOr, fromOption, fromResult, gen, getCurrentFiber, hasDies, hasFails, hasInterrupts, hasInterruptsOnly, head, ignore, ignoreCause, ignoreCauseLogger, interrupt, interruptChildrenPatch, interruptible, interruptibleMask, isAsyncFiberError, isExceededCapacityError, isFailure, isIllegalArgumentError, isLogLevelGreaterThan, isSuccess, isTimeoutError, isUnknownError, iterateConcurrent, iterateEager, let_ as let, linkSpans, logLevelToOrder, logWithLevel, loggerMake, makeInterruptReason, makeSpan, makeSpanScoped, makeSpanUnsafe, map, mapBoth, mapBothEager, mapEager, mapError, mapErrorEager, match, matchCause, matchCauseEager, matchCauseEffect, matchCauseEffectEager, matchEager, matchEffect, monotonicNowNanos, never, noopSpan, onError, onErrorFilter, onErrorIf, onExit, onExitFilter, onExitIf, onExitPrimitive, onExitUnsafe, onInterrupt, option, orDie, orElseSucceed, partition, promise, provideContext, provideScope, provideService, provideServiceEffect, race, raceAll, raceAllFirst, raceFirst, reasonAnnotations, reduce, replicate, replicateEffect, reportCauseUnsafe, resolveConcurrency, result, runCallback, runCallbackWith, runFork, runForkWith, runPromise, runPromiseExit, runPromiseExitWith, runPromiseWith, runSync, runSyncExit, runSyncExitWith, runSyncWith, sandbox, scope, scopeAddFinalizerExit, scopeAddFinalizerUnsafe, scopeClose, scopeCloseUnsafe, scopeForkUnsafe, scopeMakeUnsafe, scopeRemoveFinalizerUnsafe, scopeTag, scoped, scopedWith, service, serviceOption, serviceOptional, setContext, sleep, spanAnnotations, spanLinks, succeed, succeedNone, succeedSome, suspend, sync, tap, tapCause, tapCauseFilter, tapCauseIf, tapDefect, tapError, tapErrorTag, timed, timeout, timeoutOption, timeoutOrElse, tracer, tracerLogger, transposeOption, try_ as try, tryPromise, undefined_ as undefined, uninterruptible, uninterruptibleMask, unwrapReason, updateContext, updateService, updateServiceScoped, useSpan, validate, void_ as void, when, whileLoop, withErrorReporting, withFiberId, withParentSpan, withSpan, withSpanScoped, withTracer, withTracerEnabled, withTracerTiming, yieldNow, yieldNowWith, zip, zipWith };
