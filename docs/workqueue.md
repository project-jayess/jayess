# Native worker batches

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

`jayess:workqueue` uses the same worker and transfer rules as [`jayess:thread`](native-threads.md). It works in transpile-only and native compile modes without an external crate.

`run(callback, args)` starts a named Jayess function on a native thread and returns its handle. `runAll([{ callback, args }, ...])` starts one thread per job and returns handles in job order. Supply an array literal of jobs so the compiler can resolve each callback against its fixed argument array.

`joinAll(handles)` consumes the handles and returns results in input order. Jobs may have different transferable result types. If a worker throws, the helper joins the remaining workers before propagating the first error in input order.

Run `node custom-test/workqueue/run.js` to compare the compiler modes and build the native probe. Its executable prints `42`.
