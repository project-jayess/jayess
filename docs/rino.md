# Rino static sites and live preview

Use the `cef-rino`, `webgui-rino`, or `webserver-rino` starter for an app
with a Rino frontend. [Build a Rino starter](boilerplates.md#build-a-rino-starter)

`jayess:rino` builds static sites and runs a local preview inside a native
Jayess executable. The runtime uses Rust and the browser uses ordinary HTML,
CSS, and JavaScript. Building and running the app requires no Node.js.

```js
import { devStaticSite } from "jayess:rino";

function main() {
  devStaticSite(".");
  return 0;
}
```

Compile the entry with Jayess, then run the printed executable path from the
site directory. Open the local URL printed by the executable. Saving a site
file rebuilds the in-memory snapshot and reloads open preview pages. If a
template fails to render, the previous snapshot stays available and the
error appears in the terminal. Both preview and static servers bind to
`127.0.0.1`. Use port `0` to ask the OS for a free port.

| Function | Behavior |
| --- | --- |
| `buildStaticSite(project, output?)` | Writes a rendered site to a new or empty output directory and returns its absolute path. Uses the configured `dist` or the project's `dist/` by default. |
| `devStaticSite(project, port?)` | Serves the rendered snapshot, watches source files, and reloads the browser after a successful rebuild. Uses the configured port or 3000 by default. |
| `staticSiteServer(project, port = 3000)` | Serves a snapshot built once at startup. |

The APIs take paths relative to the running app’s working directory. Server
functions run on the calling thread until the process stops.

## Serve live Rino pages with Express

Use `serveRino` from `jayess:express` to put a live Rino frontend and API
routes on the same server.

```js
import express, { serveRino } from "jayess:express";

function main() {
  const app = express();
  app.get("/health", (req, res) => res.json({ ok: true }));
  app.use(serveRino("./rino"));
  return app.listen({ host: "127.0.0.1", port: 3000 });
}
```

Express controls the listener and port. The middleware serves generated pages
and assets from memory, checks for edits on requests, and reloads open pages
after a successful render. Unmatched URLs and methods other than `GET` and
`HEAD` pass through to other Express routes. A failed render leaves the last
working snapshot available. The `webserver-rino` starter uses this setup.

## Project layout

| Directory | Contents |
| --- | --- |
| `pages/` | HTML templates. `pages/index.html` is served at `/`, and `pages/about/index.html` at `/about/`. |
| `components/` | Reusable HTML fragments. `<component rino-import="/header" rino-tag="header" />` renders `components/header.html` inside a `header` element. |
| `mds/` | Markdown fragments. `<script rino-type="markdown" rino-import="welcome"></script>` renders `mds/welcome.md`. Inline Markdown is also supported. |
| `public/` | Static files copied to the root of the generated site. |
| `scripts/export/` | Browser JavaScript and TypeScript entries. Rino bundles them under `scripts/` in the generated site. |
| `styles/export/` | CSS bundle entries. Rino resolves local `@import` under `styles/` and writes minified files under `styles/` in the generated site. |
| `i18n/` | Page and component translations. [Configuration and translations](rino-configuration.md) |

Keep imported helpers elsewhere under `scripts/` or `styles/`. Use `public/`
for assets that should be copied directly. Use `rino-import` for component
and Markdown references. Markdown gets a `div` wrapper by default.

## Import installed frontend packages

Install browser packages at the application or workspace root. For example,
if the site lives in `my-app/www/`, run `npm install nanoid` in `my-app/`.
Rino resolves npm, pnpm, and Yarn `node_modules` installations from entries
under `www/scripts/export/`. Set
`nodeLinker: node-modules` in `.yarnrc.yml` when using modern Yarn.

Load the browser entry from an HTML page as a module.

```html
<script type="module" src="/scripts/main.js"></script>
```

Use regular imports in `scripts/export/main.js`.

```js
import { nanoid } from "nanoid";
document.querySelector("main").textContent = nanoid();
```

Rino's native browser bundler follows imports from the module entry, selects
browser exports, and emits the reachable JavaScript and any generated chunks.
It handles CommonJS packages with browser-compatible code. The generated site
contains the bundled files and runs without the package manager or the source
`node_modules` directory. Development preview watches the package files used
by the bundle and package manager manifests and lockfiles.

Use `type="module"` for module script tags. For classic script tags, Rino
bundles each entry into a self-contained script and exposes its exports under
the filename stem. For example, a classic `/scripts/main.js` loaded with
`<script src="/scripts/main.js"></script>` exposes named exports on `main`.
Link generated stylesheets from HTML.
Use frontend packages that run in the browser, including when the browser is
embedded in a Jayess CEF or WebGUI app.

## Browser TypeScript

Place `main.ts` in `scripts/export/` and load its generated JavaScript from
HTML. The same pipeline runs in static builds and development preview.

```html
<script type="module" src="/scripts/main.js"></script>
```

Rino emits `.js` for `.ts` entries and `.mjs` for `.mts` entries. Imported
TypeScript helpers are bundled, and declaration files are excluded as entries.
Compilation strips types without type-checking the project. The generated
site runs in the browser as JavaScript.

To try the package fixture, install its local dependencies in
`custom-test/rino-packages/scripts/`, then use `custom-test/rino-packages` as
the project path for the commands below. The fixture exercises browser exports,
package subpaths, CommonJS, and a dynamic import.

## Export inline assets

A page or component can export inline scripts and styles. Rino removes the
exporting tags from the rendered HTML and passes the collected blocks through
the same asset pipelines. Matching file and inline entries are combined.
Exact duplicate blocks for the same file are included once.

```html
<link rel="stylesheet" href="/styles/site.css">
<script type="module" src="/scripts/site.js"></script>

<style rino-export="/site.css">
  .callout { padding: 1rem; }
</style>
<script rino-export="/site.js">
  import { nanoid } from "nanoid";
  window.showMessage = () => alert(nanoid());
</script>
```

Export paths are relative to `scripts/` or `styles/` in the generated site.
Use paths within the corresponding output directory.
Use a `.ts` export path or `rino-type="ts"` on a script to compile TypeScript.
A `.ts` export becomes a `.js` file. Load it as a module, or import it from
another module using the generated path. Relative imports inside inline
modules resolve from the export's path under `scripts/`. Make functions used
by HTML event handlers available on `window`, as in the example.

The [CEF and Vue fixture](testing-built-executables.md#cef-and-vue-with-rino)
imports Vue from `scripts/export/main.ts` and from inline exports.

## Scope of the native port

Rino discards build-time script blocks in pages and components, including
legacy `rino-type="js"`, `rino-type="jayess"`, and `rino-type="ts"` blocks.
Use `scripts/export/` or `rino-export` for browser code.

Backoffice, build-time template execution, and the
`contents/` and `content-theme/` collection pipeline are outside the
port's scope. That includes collection pages, RSS, and Atom feeds.

## Try the fixture

```sh
jayess custom-test/rino/main.js -o temp/rino-example
```

Run the printed executable with `preview custom-test/rino` and open the URL.
Edit `custom-test/rino/components/banner.html` or
`custom-test/rino/mds/welcome.md` to see the browser refresh. Run it with
`build custom-test/rino temp/rino-site` to inspect the generated HTML and CSS.

For changes to the Jayess application itself, use the separate
[native development runner](dev-mode.md). That runner also supports apps
with no Rino dependency.
