# Computed class declarations in the standalone compiler

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

Use a string expression inside brackets to declare a public field or
method. Both static and instance members can have computed names.

```js
function key(part) {
  return `score-${part}`;
}

const points = key("points");

class Score {
  [points] = 19;

  [key("add")](value) {
    return this[points] + value;
  }
}

function main() {
  const score = new Score();
  const add = score["score-add"];
  return add?.(23) ?? 0;
}
```

Jayess evaluates the names in source order during module initialization,
before it initializes the class's static fields and blocks. It reuses
the selected names on every instance. String literals, conditional
branches with known string choices, and earlier module constants with
known choices reserve those names. A duplicate known within a class
fails during transpilation. Collisions involving runtime names or inherited
computed names fail when the compiler-generated program defines the class.

An absent public name on a class side with computed members reads as
`null`. A bound method retains its receiver, including when read through
`super[key]`. Bracket keys starting with `#` are public strings. Private
members are accessed with `this.#name` from their declaring class.
Destructuring an instance with unrestricted field names returns its
remaining fields in a mutable dictionary. Object spread requires a
fixed layout.

Run `node custom-test/standalone-class-keys/run.js` to build the probe.
The executable under `dist/` prints `42` after checking evaluation order,
inherited lookup, field writes, and bound methods.
