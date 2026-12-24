# Jayess web server

This starter uses `jayess:express` to build a native HTTP server. Use the native Jayess release on PATH and install the platform linker and SDK. The release includes Cargo and rustc.

```sh
jayess src/main.js --out-dir dist/server
```

Run the executable printed by the compiler, then open `http://127.0.0.1:3000` to see the greeting. Set the `PORT` environment variable to change the port, or set it to `0` to use an available port. The server prints its listening address. Press Ctrl+C to stop it.

| Request | Response |
| --- | --- |
| `GET /` | Plain-text greeting |
| `GET /health` | `{ "ok": true }` |
| `POST /api/echo` | The JSON body sent by the client |

```sh
curl --json '{"message":"Hello"}' http://127.0.0.1:3000/api/echo
```

Edit `src/main.js` to add routes and middleware. Use a new or empty output directory for each build. To generate a Cargo project without compiling, run `jayess src/main.js --emit-rust --out-dir temp/rust`.
