import "./Scheduler.js";
import "./Tracer.js";
import { CurrentLogAnnotations as CurrentLogAnnotations$1, CurrentLogSpans as CurrentLogSpans$1, CurrentStackFrame as CurrentStackFrame$1 } from "./internal/references.js";
// ../../node_modules/.pnpm/effect@4.2.0/node_modules/effect/dist/References.js
/**
* Context reference for managing log annotations that are automatically added to all log entries.
* These annotations provide contextual metadata that appears in every log message.
*
* **When to use**
*
* Use to attach shared contextual metadata to every log entry emitted in the
* current context.
*
* **Example** (Managing log annotations)
*
* ```ts import.meta.vitest
* import { Effect, References } from "effect"
*
* const logAnnotationExample = Effect.gen(function*() {
*   // Get current annotations (empty by default)
*   const current = yield* References.CurrentLogAnnotations
*   const defaultCount = Object.keys(current).length
*
*   // Run with custom log annotations
*   const custom = yield* Effect.provideService(
*     Effect.gen(function*() {
*       const annotations = yield* References.CurrentLogAnnotations
*       return [annotations.requestId, annotations.userId, annotations.version]
*     }),
*     References.CurrentLogAnnotations,
*     {
*       requestId: "req-123",
*       userId: "user-456",
*       version: "1.0.0"
*     }
*   )
*
*   // Run with extended annotations
*   const extended = yield* Effect.provideService(
*     Effect.gen(function*() {
*       const annotations = yield* References.CurrentLogAnnotations
*       return [annotations.operation, annotations.timestamp]
*     }),
*     References.CurrentLogAnnotations,
*     {
*       requestId: "req-123",
*       userId: "user-456",
*       version: "1.0.0",
*       operation: "data-sync",
*       timestamp: 1234567890
*     }
*   )
*
*   return [defaultCount, custom, extended]
* })
*
* await Effect.runPromise(logAnnotationExample) // => [0, ["req-123", "user-456", "1.0.0"], ["data-sync", 1234567890]]
* ```
*
* @stability stable
* @category references
* @since 4.0.0
*/
const CurrentLogAnnotations = CurrentLogAnnotations$1;
/**
* Context reference for managing log spans that track the duration and hierarchy of operations.
* Each span represents a labeled time period for performance analysis and debugging.
*
* **When to use**
*
* Use to carry the active log span stack that should be included with log
* entries in the current context.
*
* **Example** (Tracking log spans)
*
* ```ts import.meta.vitest
* import { Effect, References } from "effect"
*
* const logSpanExample = Effect.gen(function*() {
*   // Get current spans (empty by default)
*   const current = yield* References.CurrentLogSpans
*   const defaultCount = current.length
*
*   // Add a log span manually
*   const databaseConnectionStartedAt = 0
*   const database = yield* Effect.provideService(
*     Effect.gen(function*() {
*       const spans = yield* References.CurrentLogSpans
*       return spans.map(([label]) => label)
*     }),
*     References.CurrentLogSpans,
*     [["database-connection", databaseConnectionStartedAt]]
*   )
*
*   // Add another span
*   const dataProcessingStartedAt = 100
*   const processing = yield* Effect.provideService(
*     Effect.gen(function*() {
*       const spans = yield* References.CurrentLogSpans
*       return spans.map(([label]) => label)
*     }),
*     References.CurrentLogSpans,
*     [
*       ["database-connection", databaseConnectionStartedAt],
*       ["data-processing", dataProcessingStartedAt]
*     ]
*   )
*
*   // Clear spans when operations complete
*   const cleared = yield* Effect.provideService(
*     Effect.gen(function*() {
*       const spans = yield* References.CurrentLogSpans
*       return spans.length
*     }),
*     References.CurrentLogSpans,
*     []
*   )
*
*   return [defaultCount, database, processing, cleared]
* })
*
* await Effect.runPromise(logSpanExample) // => [0, ["database-connection"], ["database-connection", "data-processing"], 0]
* ```
*
* @stability stable
* @category references
* @since 4.0.0
*/
const CurrentLogSpans = CurrentLogSpans$1;
/**
* Context reference for the current captured stack-frame chain for the running
* fiber.
*
* **When to use**
*
* Use when writing low-level tracing or diagnostic integrations that need direct
* access to the stack-frame chain carried by the current fiber.
*
* **Details**
*
* Effect and Layer tracing use this reference to attach stack-frame information
* to failures and interruption causes. It is normally managed by tracing APIs
* rather than provided directly by application code.
*
* @see {@link StackFrame} for the frame node stored in this reference
*
* @stability stable
* @category references
* @since 4.0.0
*/
const CurrentStackFrame = CurrentStackFrame$1;
export { CurrentLogAnnotations, CurrentLogSpans, CurrentStackFrame };
