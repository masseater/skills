// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/internal/fiberCachedKeys.js
/**
* Reading cached services by key lets bundlers drop unused service constructors.
*/
/** @internal */
const SchedulerKey = "effect/Scheduler";
/** @internal */
const MaxOpsBeforeYieldKey = "effect/Scheduler/MaxOpsBeforeYield";
/** @internal */
const PreventSchedulerYieldKey = "effect/Scheduler/PreventSchedulerYield";
/** @internal */
const TracerKey = "effect/Tracer";
/** @internal */
const ParentSpanKey = "effect/Tracer/ParentSpan";
/** @internal */
const TracerEnabledKey = "effect/References/TracerEnabled";
/** @internal */
const CurrentStackFrameKey = "effect/References/CurrentStackFrame";
/** @internal */
const CurrentLogLevelKey = "effect/References/CurrentLogLevel";
/** @internal */
const MinimumLogLevelKey = "effect/References/MinimumLogLevel";
/** @internal */
const FiberRuntimeMetricsKey = "effect/Metric/FiberRuntimeMetrics";
/** @internal */
const SupervisorKey = "effect/Supervisor";
/** @internal */
const defaultMaxOpsBeforeYield = 2048;
/** @internal */
const defaultCurrentLogLevel = "Info";
/** @internal */
const defaultMinimumLogLevel = "Info";
/**
* Pre-register runtime keys so cache invalidation survives tree-shaking of
* their service constructors. `fiberCached: true` registers additional keys.
*
* @internal
*/
const fiberCachedKeys = /*#__PURE__*/ new Set([
	SchedulerKey,
	TracerKey,
	TracerEnabledKey,
	ParentSpanKey,
	CurrentLogLevelKey,
	MinimumLogLevelKey,
	CurrentStackFrameKey,
	FiberRuntimeMetricsKey,
	SupervisorKey,
	MaxOpsBeforeYieldKey,
	PreventSchedulerYieldKey
]);
export { CurrentLogLevelKey, CurrentStackFrameKey, FiberRuntimeMetricsKey, MaxOpsBeforeYieldKey, MinimumLogLevelKey, ParentSpanKey, PreventSchedulerYieldKey, SchedulerKey, SupervisorKey, TracerEnabledKey, TracerKey, defaultCurrentLogLevel, defaultMaxOpsBeforeYield, defaultMinimumLogLevel, fiberCachedKeys };
