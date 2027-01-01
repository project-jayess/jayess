# Native development mode

Run `jayess dev` with an application’s Jayess entry file.

```sh
jayess dev src/main.js
```

The compiler builds immediately and starts the executable with the project
directory as its working directory. Editing, adding, or removing watched
files triggers another build. After a successful build, the runner stops the
previous process and starts the new executable. A failed build leaves the
last working process running. Press Ctrl+C to stop the runner and its child.
Restarts reset the application's runtime state.

The command prints the generated Rust entry path and executable path on each
successful build. Open that source to inspect a revision, or compare the
`src/main.rs` files of two revisions. Build output stays in `temp/dev-*` by
default. Ordinary builds share a Cargo target cache for the session. CEF
builds and builds that generate desktop icon resources keep their target
files in each revision. Use `--out-dir` to choose the session’s parent folder.
The usual build options apply, including `--toolchain`. The embedded Rust
toolchain is the default. The GUI bundle accepts the same terminal command
and provides [Start and Stop development controls](compiler-gui.md#run-in-development-mode).

## Watch directories

The project directory is the directory containing the entry’s nearest
`package.json`, or the entry’s directory when a manifest is absent. A
`--package-json` override selects the manifest and project directory.
The watcher covers regular files recursively, including HTML, CSS, and
images. It skips symlinks, the active build session, and the `.git`,
`node_modules`, `target`, `temp`, `out`, `dist`, `rust`, `build`, and
`.jayess` directories.

Set `jayess.watch` in `package.json` to focus the watch on particular directories.

```json
{
  "jayess": {
    "watch": {
      "include": ["src"],
      "exclude": ["src/client"]
    }
  }
}
```

Pass repeatable `--include` and `--exclude` flags to replace the corresponding
manifest lists for a session. Paths are relative to the project directory.
An empty include list watches the whole project. Exclusions take precedence.
The runner reads the watch settings at startup.

```sh
jayess dev src/main.js --include src --exclude src/client
```

For apps that use [Rino’s preview server](rino.md), use `--include src` when
Jayess files live under `src` and Rino’s `pages`, `components`, and asset
folders are separate. Rino refreshes those pages while the app stays running.
