import { Reference } from "../Context.js";
import { constTrue, constUndefined } from "../Function.js";
import { CurrentStackFrameKey, TracerEnabledKey } from "./fiberCachedKeys.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/internal/references.js
/** @internal */
const CurrentErrorReporters = /*#__PURE__*/ Reference("effect/ErrorReporter/CurrentErrorReporters", { defaultValue: () => /* @__PURE__ */ new Set() });
/** @internal */
const CurrentStackFrame = /*#__PURE__*/ Reference(CurrentStackFrameKey, { defaultValue: constUndefined });
/** @internal */
const TracerEnabled = /*#__PURE__*/ Reference(TracerEnabledKey, { defaultValue: () => true });
/** @internal */
const TracerTimingEnabled = /*#__PURE__*/ Reference("effect/References/TracerTimingEnabled", { defaultValue: constTrue });
/** @internal */
const TracerSpanAnnotations = /*#__PURE__*/ Reference("effect/References/TracerSpanAnnotations", { defaultValue: () => ({}) });
/** @internal */
const TracerSpanLinks = /*#__PURE__*/ Reference("effect/References/TracerSpanLinks", { defaultValue: () => [] });
/** @internal */
const CurrentLogAnnotations = /*#__PURE__*/ Reference("effect/References/CurrentLogAnnotations", { defaultValue: () => ({}) });
/** @internal */
const UnhandledLogLevel = /*#__PURE__*/ Reference("effect/References/UnhandledLogLevel", { defaultValue: () => "Error" });
/** @internal */
const CurrentLogSpans = /*#__PURE__*/ Reference("effect/References/CurrentLogSpans", { defaultValue: () => [] });
export { CurrentErrorReporters, CurrentLogAnnotations, CurrentLogSpans, CurrentStackFrame, TracerEnabled, TracerSpanAnnotations, TracerSpanLinks, TracerTimingEnabled, UnhandledLogLevel };
