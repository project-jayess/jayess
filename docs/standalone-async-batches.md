# Composing tasks in the standalone compiler

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

`catchError(task, recover)` passes a Jayess rejection to its recovery
callback. `finallyDo(task, cleanup)` runs cleanup on either outcome.
Both callbacks can return a value or a task. A failure in cleanup replaces
the pending result. `retry(callback, attempts)` runs a callback up to
the supplied positive safe integer number of attempts. `isAsync(value)`
recognizes task handles before and after consumption.

`all`, `allSettled`, and `allSettledConcurrent` snapshot task handles from
a fixed array or immutable sequence when called. Each task is consumed once.
The results preserve the input order and its fixed array or sequence shape.
`all` stops at the first rejection, leaving later handles available.
Settlement records contain `status`, `value`, and `reason`, including
typed rejection values and distinct fulfilled and rejected nulls.

`allSettledConcurrent` starts tasks in input order and advances other tasks
when an await suspends. Async bodies run on the thread that consumes the
batch. Synchronous calls run to completion on that thread.

```js
import { allSettledConcurrent, delay, rejected, waitSync } from "jayess:async";

function main() {
  const [answer, failure] = waitSync(allSettledConcurrent([
    delay(42, 5),
    rejected("unavailable")
  ]));
  if (answer.status === "fulfilled" && failure.reason === "unavailable") {
    return answer.value;
  }
  return 1;
}
```

Run `node custom-test/standalone-async-batch/run.js` to check capture
snapshots, awaited recovery and cleanup, retries, and concurrent progress.
The probe prints `42` and saves the executable under its `dist/` directory.
