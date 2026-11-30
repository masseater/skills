# ci-duration

Slow CI creeps: each change adds seconds, every run still passes, and nobody notices until every merge waits. Find a sustained slowdown from measurements, trace it to the step that causes it, and hand it to the thread that can fix it.

- Read the durations of `verify`, `release` and the other workflows on main for the last week from real runs. A guess from the workflow file is not a measurement.
- If most successful runs exceed 10 minutes and have for days, report an anomaly. A single slow run is not one.
- For an anomaly, find the cause from step timings and name the step that dominates.
- If a thread is already working on CI speed, send it the timings instead of starting a second effort.
