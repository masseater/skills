import { equals, symbol } from "../Equal.js";
import { format } from "../Formatter.js";
import { dual, identity } from "../Function.js";
import { array, hash, string, structureKeys, symbol as symbol$1 } from "../Hash.js";
import { NodeInspectSymbol } from "../Inspectable.js";
import { pipeArguments } from "../Pipeable.js";
import { SingleShotGen } from "../Utils.js";
import { combine } from "./equal.js";
import { hasProperty } from "./predicate.js";
import { assignProperties, ownEnumerableKeys } from "./record.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/core.js
/** @internal */
const EffectTypeId = `~effect/Effect`;
/** @internal */
const ExitTypeId = `~effect/Exit`;
const effectVariance = {
	_A: identity,
	_E: identity,
	_R: identity
};
/** @internal */
const identifier = `${EffectTypeId}/identifier`;
/** @internal */
const args = `${EffectTypeId}/args`;
/** @internal */
const evaluate = `${EffectTypeId}/evaluate`;
/** @internal */
const contA = `${EffectTypeId}/successCont`;
/** @internal */
const contE = `${EffectTypeId}/failureCont`;
/** @internal */
const contAll = `${EffectTypeId}/ensureCont`;
/** @internal */
const Yield = /*#__PURE__*/ Symbol.for("effect/Effect/Yield");
/** @internal */
const PipeInspectableProto = {
	pipe() {
		return pipeArguments(this, arguments);
	},
	toJSON() {
		return { ...this };
	},
	toString() {
		return format(this.toJSON(), {
			ignoreToString: true,
			space: 2
		});
	},
	[NodeInspectSymbol]() {
		return this.toJSON();
	}
};
/** @internal */
const StructuralProto = {
	[symbol$1]() {
		return structureKeys(this, ownEnumerableKeys(this));
	},
	[symbol](that) {
		const selfKeys = ownEnumerableKeys(this);
		if (selfKeys.length !== ownEnumerableKeys(that).length) return false;
		for (const key of selfKeys) if (!Object.prototype.propertyIsEnumerable.call(that, key) || !equals(this[key], that[key])) return false;
		return true;
	}
};
/** @internal */
const EffectProto = {
	[EffectTypeId]: effectVariance,
	...PipeInspectableProto,
	[Symbol.iterator]() {
		return new SingleShotGen(this);
	}
};
/** @internal */
const isEffect = (u) => hasProperty(u, EffectTypeId);
/** @internal */
const isExit = (u) => hasProperty(u, ExitTypeId);
/** @internal */
const CauseTypeId = "~effect/Cause";
/** @internal */
const CauseReasonTypeId = "~effect/Cause/Reason";
/** @internal */
const isCause = (self) => hasProperty(self, CauseTypeId);
/** @internal */
const isCauseReason = (self) => hasProperty(self, CauseReasonTypeId);
/** @internal */
var CauseImpl = class {
	constructor(failures) {
		this[CauseTypeId] = CauseTypeId;
		this.reasons = failures;
	}
	pipe() {
		return pipeArguments(this, arguments);
	}
	toJSON() {
		return {
			_id: "Cause",
			reasons: this.reasons.map((f) => f.toJSON())
		};
	}
	toString() {
		return `Cause(${format(this.reasons)})`;
	}
	[NodeInspectSymbol]() {
		return this.toJSON();
	}
	[symbol](that) {
		return isCause(that) && this.reasons.length === that.reasons.length && this.reasons.every((e, i) => equals(e, that.reasons[i]));
	}
	[symbol$1]() {
		return array(this.reasons);
	}
};
const annotationsMap = /*#__PURE__*/ new WeakMap();
const annotateReasonMap = (reason, annotations, options) => {
	if (annotations.size === 0) return reason;
	const overwrite = options?.overwrite === true;
	const newAnnotations = new Map(reason.annotations);
	for (const [key, value] of annotations) if (overwrite || !newAnnotations.has(key)) newAnnotations.set(key, value);
	if (!overwrite && newAnnotations.size === reason.annotations.size) return reason;
	const self = Object.assign(Object.create(Object.getPrototypeOf(reason)), reason);
	self.annotations = newAnnotations;
	return self;
};
/** @internal */
var ReasonBase = class {
	constructor(_tag, annotations, originalError) {
		if (annotations !== constEmptyAnnotations && typeof originalError === "object" && originalError !== null && annotations.size > 0) {
			const prevAnnotations = annotationsMap.get(originalError);
			if (prevAnnotations) annotations = new Map([...prevAnnotations, ...annotations]);
			annotationsMap.set(originalError, annotations);
		}
		this[CauseReasonTypeId] = CauseReasonTypeId;
		this.annotations = annotations;
		this._tag = _tag;
	}
	annotate(annotations, options) {
		return annotateReasonMap(this, annotations.mapUnsafe, options);
	}
	pipe() {
		return pipeArguments(this, arguments);
	}
	[NodeInspectSymbol]() {
		return this.toString();
	}
};
/** @internal */
const constEmptyAnnotations = /*#__PURE__*/ new Map();
/** @internal */
var Fail = class extends ReasonBase {
	constructor(error, annotations = constEmptyAnnotations) {
		super("Fail", annotations, error);
		this.error = error;
	}
	toString() {
		return `Fail(${format(this.error)})`;
	}
	toJSON() {
		return {
			_tag: "Fail",
			error: this.error
		};
	}
	[symbol](that) {
		return isFailReason(that) && equals(this.error, that.error) && equals(this.annotations, that.annotations);
	}
	[symbol$1]() {
		const error = hash(this.error);
		return combine(combine(hash(this.annotations), error), string(this._tag));
	}
};
/** @internal */
const causeFromReasons = (reasons) => new CauseImpl(reasons);
const dedupeReasons = (self, that) => {
	const buckets = /* @__PURE__ */ new Map();
	const out = [];
	for (const reason of self.concat(that)) {
		const hash$1 = hash(reason);
		const bucket = buckets.get(hash$1);
		if (bucket === void 0) buckets.set(hash$1, [reason]);
		else if (bucket.some((previous) => equals(previous, reason))) continue;
		else bucket.push(reason);
		out.push(reason);
	}
	return out;
};
/** @internal */
const causeCombine = /*#__PURE__*/ dual(2, (self, that) => {
	if (self.reasons.length === 0) return that;
	else if (that.reasons.length === 0) return self;
	const reasons = dedupeReasons(self.reasons, that.reasons);
	return reasons.length === self.reasons.length && reasons.every((reason, i) => reason === self.reasons[i]) ? self : new CauseImpl(reasons);
});
/**
* Appends the interrupts from `interrupts` that `self` does not contain yet.
* Unlike `causeCombine`, it never calls hash or equality methods, which can be
* user-defined, random, or throwing.
*
* @internal
*/
const causeAddInterrupts = (self, interrupts) => {
	const reasons = self.reasons.slice();
	for (const reason of interrupts.reasons) if (isInterruptReason(reason) && !reasons.some((r) => isInterruptReason(r) && r.fiberId === reason.fiberId && r.annotations === reason.annotations)) reasons.push(reason);
	return reasons.length === self.reasons.length ? self : new CauseImpl(reasons);
};
/** @internal */
const causeEmpty = /*#__PURE__*/ new CauseImpl([]);
/** @internal */
const causeFail = (error) => new CauseImpl([new Fail(error)]);
/** @internal */
var Die = class extends ReasonBase {
	constructor(defect, annotations = constEmptyAnnotations) {
		super("Die", annotations, defect);
		this.defect = defect;
	}
	toString() {
		return `Die(${format(this.defect)})`;
	}
	toJSON() {
		return {
			_tag: "Die",
			defect: this.defect
		};
	}
	[symbol](that) {
		return isDieReason(that) && equals(this.defect, that.defect) && equals(this.annotations, that.annotations);
	}
	[symbol$1]() {
		const defect = hash(this.defect);
		return combine(combine(hash(this.annotations), defect), string(this._tag));
	}
};
/** @internal */
const causeDie = (defect) => new CauseImpl([new Die(defect)]);
/**
* Data-first `causeAnnotate` taking a plain annotation map, so the fiber
* runtime does not pull in `Function.dual` or wrap maps in a `Context`.
*
* @internal
*/
const causeAnnotateMap = (self, annotations, options) => {
	if (annotations.size === 0) return self;
	return new CauseImpl(self.reasons.map((f) => annotateReasonMap(f, annotations, options)));
};
/** @internal */
const causeAnnotate = /*#__PURE__*/ dual((args) => isCause(args[0]), (self, annotations, options) => causeAnnotateMap(self, annotations.mapUnsafe, options));
/** @internal */
const isFailReason = (self) => self._tag === "Fail";
/** @internal */
const isDieReason = (self) => self._tag === "Die";
/** @internal */
const isInterruptReason = (self) => self._tag === "Interrupt";
function defaultEvaluate(_fiber) {
	return exitDie(`Effect.evaluate: Not implemented`);
}
/** @internal */
const makePrimitiveProto = (options) => ({
	...EffectProto,
	toJSON() {
		return {
			_id: "Effect",
			op: this[identifier],
			..."~effect/Effect/args" in this ? { args: this[args] } : void 0
		};
	},
	[identifier]: options.op,
	[evaluate]: options["~effect/Effect/evaluate"] ?? defaultEvaluate,
	[contA]: options[contA],
	[contE]: options[contE],
	[contAll]: options[contAll]
});
/** @internal */
const makePrimitive = (options) => {
	const Proto = makePrimitiveProto(options);
	const PrimitiveImpl = function(value) {
		this[args] = value;
	};
	PrimitiveImpl.prototype = Proto;
	return function(value) {
		return new PrimitiveImpl(value);
	};
};
/** @internal */
const makeExit = (options) => {
	const opHash = string(options.op);
	const Proto = {
		[ExitTypeId]: ExitTypeId,
		_tag: options.op,
		get [options.prop]() {
			return this[args];
		},
		...EffectProto,
		[identifier]: options.op,
		[evaluate]: options[evaluate],
		toString() {
			return `${options.op}(${format(this[args])})`;
		},
		toJSON() {
			return {
				_id: "Exit",
				_tag: options.op,
				[options.prop]: this[args]
			};
		},
		[symbol](that) {
			return isExit(that) && that._tag === this._tag && equals(this["~effect/Effect/args"], that["~effect/Effect/args"]);
		},
		[symbol$1]() {
			return combine(opHash, hash(this[args]));
		}
	};
	const ExitPrimitive = function(value) {
		this[args] = value;
	};
	ExitPrimitive.prototype = Proto;
	return function(value) {
		return new ExitPrimitive(value);
	};
};
/** @internal */
const exitSucceed = /*#__PURE__*/ makeExit({
	op: "Success",
	prop: "value",
	[evaluate](fiber) {
		const cont = fiber.getCont(contA);
		return cont ? cont[contA](this[args], fiber, this) : fiber.yieldWith(this);
	}
});
/** @internal */
const StackTraceKey = "effect/Cause/StackTrace";
/** @internal */
const InterruptorStackTrace = { key: "effect/Cause/InterruptorStackTrace" };
const needsStackFrame = (cause) => {
	for (let i = 0; i < cause.reasons.length; i++) if (!cause.reasons[i].annotations.has("effect/Cause/StackTrace")) return true;
	return false;
};
/** @internal */
const exitFailCause = /*#__PURE__*/ makeExit({
	op: "Failure",
	prop: "cause",
	[evaluate](fiber) {
		let cause = this[args];
		let annotated = false;
		if (fiber.cache.stackFrame && needsStackFrame(cause)) {
			cause = causeAnnotateMap(cause, /* @__PURE__ */ new Map([[StackTraceKey, fiber.cache.stackFrame]]));
			annotated = true;
		}
		let cont = fiber.getCont(contE);
		const interruptedCause = fiber._interruptedCause;
		if (interruptedCause && fiber.interruptible) {
			let skippedHandler = false;
			while (cont && fiber.interruptible) {
				skippedHandler ||= identifier in cont;
				cont = fiber.getCont(contE);
			}
			if (skippedHandler) cause = causeFromReasons(cause.reasons.filter((reason) => reason._tag !== "Fail"));
			cause = causeAddInterrupts(cause, interruptedCause);
			annotated = true;
		}
		return cont ? cont[contE](cause, fiber, annotated ? void 0 : this) : fiber.yieldWith(annotated ? exitFailCause(cause) : this);
	}
});
/** @internal */
const exitFail = (e) => exitFailCause(causeFail(e));
/** @internal */
const exitDie = (defect) => exitFailCause(causeDie(defect));
/** @internal */
const withFiber = /*#__PURE__*/ makePrimitive({
	op: "WithFiber",
	[evaluate](fiber) {
		return this[args](fiber);
	}
});
/**
* Accesses the current fiber to compute a value without a separate `succeed`
* operation.
*
* @internal
*/
const withFiberSucceed = /*#__PURE__*/ makePrimitive({
	op: "WithFiberSucceed",
	[evaluate](fiber) {
		const value = this[args](fiber);
		const cont = fiber.getCont(contA);
		return cont ? cont[contA](value, fiber) : fiber.yieldWith(exitSucceed(value));
	}
});
/** @internal */
const YieldableError = /*#__PURE__*/ function() {
	class YieldableError extends globalThis.Error {}
	const proto = /*#__PURE__*/ makePrimitiveProto({
		op: "YieldableError",
		[evaluate]() {
			return exitFail(this);
		}
	});
	delete proto.toString;
	Object.assign(YieldableError.prototype, proto);
	return YieldableError;
}();
/** @internal */
const Error = /*#__PURE__*/ function() {
	const plainArgsSymbol = /*#__PURE__*/ Symbol.for("effect/Data/Error/plainArgs");
	return class Base extends YieldableError {
		constructor(args) {
			super(args?.message, args?.cause ? { cause: args.cause } : void 0);
			if (args) {
				assignProperties(this, args);
				Object.defineProperty(this, plainArgsSymbol, {
					value: args,
					enumerable: false
				});
			}
		}
		toJSON() {
			return {
				...this[plainArgsSymbol],
				...this
			};
		}
	};
}();
/** @internal */
const TaggedError = (tag) => {
	class Base extends Error {
		_tag = tag;
	}
	Base.prototype.name = tag;
	return Base;
};
/** @internal */
const NoSuchElementErrorTypeId = "~effect/Cause/NoSuchElementError";
/** @internal */
const isNoSuchElementError = (u) => hasProperty(u, NoSuchElementErrorTypeId);
/** @internal */
var NoSuchElementError = class extends (/*#__PURE__*/ TaggedError("NoSuchElementError")) {
	[NoSuchElementErrorTypeId] = NoSuchElementErrorTypeId;
	constructor(message) {
		super({ message });
	}
};
/** @internal */
const DoneTypeId = "~effect/Cause/Done";
/** @internal */
const isDone = (u) => hasProperty(u, DoneTypeId);
const DoneVoid = {
	[DoneTypeId]: DoneTypeId,
	_tag: "Done",
	value: void 0
};
/** @internal */
const Done = (value) => {
	if (value === void 0) return DoneVoid;
	return {
		[DoneTypeId]: DoneTypeId,
		_tag: "Done",
		value
	};
};
const doneVoid = /*#__PURE__*/ exitFail(DoneVoid);
/** @internal */
const done = (value) => {
	if (value === void 0) return doneVoid;
	return exitFail(Done(value));
};
export { CauseImpl, CauseReasonTypeId, CauseTypeId, Die, Done, DoneTypeId, EffectProto, EffectTypeId, Error, ExitTypeId, Fail, InterruptorStackTrace, NoSuchElementError, NoSuchElementErrorTypeId, PipeInspectableProto, ReasonBase, StackTraceKey, StructuralProto, TaggedError, Yield, YieldableError, args, causeAddInterrupts, causeAnnotate, causeAnnotateMap, causeCombine, causeDie, causeEmpty, causeFail, causeFromReasons, constEmptyAnnotations, contA, contAll, contE, done, evaluate, exitDie, exitFail, exitFailCause, exitSucceed, identifier, isCause, isCauseReason, isDieReason, isDone, isEffect, isExit, isFailReason, isInterruptReason, isNoSuchElementError, makeExit, makePrimitive, makePrimitiveProto, withFiber, withFiberSucceed };
