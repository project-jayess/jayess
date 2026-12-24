# Releasing shared-library results

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

The generated C header declares `jayess_free_return_<export>` for ordinary
aggregate returns that own buffers or sequences. Pass the whole result
unchanged to that function. It releases each owned field, including
allocations inside nested aggregates and present nullable fields.

When status returns are enabled, use `jayess_free_status_<export>` on the
whole status after reading it. It frees the owned success value or the
error message using the status flag. Even status results from void
functions can use this release function.

Release results through the same library that created them. Choose
whole-result release or release each owned field separately. Calling both
on the same allocation would free it twice.

Run `node custom-test/shared-library-buffers/run.js` and
`node custom-test/shared-library-status/run.js` to verify native callers
using the generated release functions.
