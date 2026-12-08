import { dual } from "./Function.js";
import { withFiberSucceed } from "./internal/core.js";
// ../../node_modules/.pnpm/effect@4.2.1/node_modules/effect/dist/Metric.js
/**
* Updates the metric with the specified input.
*
* **Details**
*
* The behavior of `update` depends on the metric type. Counters add the input
* value to the current count, gauges replace the current value with the input
* value, frequencies increment the occurrence count for the input string,
* histograms record the input value in the appropriate bucket, and summaries
* record the input value as a new observation.
*
* **Example** (Updating metric values)
*
* ```ts import.meta.vitest
* import { Effect, Metric } from "effect"
*
* const cpuUsage = Metric.gauge("cpu_usage_percent")
* const httpStatus = Metric.frequency("http_status_codes")
* const responseTime = Metric.histogram("response_time_ms", {
*   boundaries: [100, 500, 1000, 2000]
* })
*
* const program = Effect.gen(function*() {
*   // Update gauge to specific values
*   yield* Metric.update(cpuUsage, 45.2)
*   yield* Metric.update(cpuUsage, 67.8) // Replaces previous value
*
*   // Track HTTP status code occurrences
*   yield* Metric.update(httpStatus, "200")
*   yield* Metric.update(httpStatus, "404")
*   yield* Metric.update(httpStatus, "200") // Increments 200 count
*
*   // Record response times
*   yield* Metric.update(responseTime, 250)
*   yield* Metric.update(responseTime, 750)
*   yield* Metric.update(responseTime, 1500)
*
*   // Check current states
*   const cpu = yield* Metric.value(cpuUsage)
*   const statuses = yield* Metric.value(httpStatus)
*   const times = yield* Metric.value(responseTime)
*   return [cpu.value, statuses.occurrences.get("200"), times.count] as const
* })
*
* await Effect.runPromise(Effect.provideService(program, Metric.MetricRegistry, new Map())) // => [67.8, 2, 3]
* ```
*
* @stability stable
* @category mutations
* @since 2.0.0
*/
const update = /*#__PURE__*/ dual(2, (self, input) => withFiberSucceed((fiber) => self.updateUnsafe(input, fiber.context)));
export { update };
