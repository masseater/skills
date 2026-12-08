import { equals, symbol } from "../Equal.js";
import { format } from "../Formatter.js";
import { dual } from "../Function.js";
import { combine, hash, symbol as symbol$1 } from "../Hash.js";
import { toJson } from "../Inspectable.js";
import { hasProperty } from "../Predicate.js";
import { SingleShotGen } from "../Utils.js";
import { PipeInspectableProto } from "./core.js";
import { isNone, none, some } from "./option.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/result.js
const TypeId = "~effect/Result";
const CommonProto = {
	[TypeId]: {
		/* v8 ignore next 2 */
		_A: (_) => _,
		_E: (_) => _
	},
	...PipeInspectableProto,
	[Symbol.iterator]() {
		return new SingleShotGen(this);
	}
};
const SuccessProto = /*#__PURE__*/ Object.assign(/*#__PURE__*/ Object.create(CommonProto), {
	_tag: "Success",
	_op: "Success",
	[symbol](that) {
		return isResult(that) && isSuccess(that) && equals(this.success, that.success);
	},
	[symbol$1]() {
		return combine(hash(this._tag))(hash(this.success));
	},
	toString() {
		return `success(${format(this.success)})`;
	},
	toJSON() {
		return {
			_id: "Result",
			_tag: this._tag,
			success: toJson(this.success)
		};
	}
});
const FailureProto = /*#__PURE__*/ Object.assign(/*#__PURE__*/ Object.create(CommonProto), {
	_tag: "Failure",
	_op: "Failure",
	[symbol](that) {
		return isResult(that) && isFailure(that) && equals(this.failure, that.failure);
	},
	[symbol$1]() {
		return combine(hash(this._tag))(hash(this.failure));
	},
	toString() {
		return `failure(${format(this.failure)})`;
	},
	toJSON() {
		return {
			_id: "Result",
			_tag: this._tag,
			failure: toJson(this.failure)
		};
	}
});
/** @internal */
const isResult = (input) => hasProperty(input, TypeId);
/** @internal */
const isFailure = (result) => result._tag === "Failure";
/** @internal */
const isSuccess = (result) => result._tag === "Success";
/** @internal */
const FailureImpl = function(failure) {
	this.failure = failure;
};
FailureImpl.prototype = FailureProto;
/** @internal */
const fail = (failure) => new FailureImpl(failure);
/** @internal */
const SuccessImpl = function(success) {
	this.success = success;
};
SuccessImpl.prototype = SuccessProto;
/** @internal */
const succeed = (success) => new SuccessImpl(success);
/** @internal */
const getFailure = (self) => isSuccess(self) ? none : some(self.failure);
/** @internal */
const getSuccess = (self) => isFailure(self) ? none : some(self.success);
/** @internal */
const fromOption = /*#__PURE__*/ dual(2, (self, onNone) => isNone(self) ? fail(onNone()) : succeed(self.value));
export { fail, fromOption, getFailure, getSuccess, isFailure, isResult, isSuccess, succeed };
