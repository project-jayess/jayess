# Jayess npm package

This starter publishes a Jayess source library. Its `package.json` points the `jayess` export condition to `src/index.js` and includes `src/` in the npm tarball. Export functions from that entry point to make them available to Jayess applications.

The `jayess.projectKind` setting defaults to `"auto"` for this source
package. A native shared library uses `"shared-library"` and exposes its
functions through the generated C header.

Choose your package name and version in `package.json`. Preview and create the tarball from this directory.

```sh
npm pack --dry-run
npm pack
```

Install the tarball from a separate Jayess project with `npm install /path/to/jayess-package-0.0.1.tgz`. Use your chosen package name in the import.

```js
import { greet } from "jayess-package";
import { print } from "jayess:console";

function main() {
  print(greet("Jayess"));
  return 0;
}
```

Build the consuming app with `jayess src/main.js --out-dir build` from its project directory. It resolves the package source and compiles it with the app. After testing the tarball, publish it with `npm publish`. Use `npm publish --access public` for a public scoped package.
