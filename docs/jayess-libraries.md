# Jayess libraries

The compiler resolves Jayess source packages through npm package metadata
and handles `jayess:*` imports as standard modules. [Module resolution](module-resolution.md) ·
[Standard module inventory](standard-library-matrix.md)

## Native desktop APIs

| Module | Use |
| --- | --- |
| [`jayess:window`](window.md) | Create windows, read input and lifecycle events, and present application-defined RGBA frames. |
| [`jayess:dialog`](dialog.md) | Show native file, directory, and message dialogs. |
| [`jayess:webgui`](webgui.md) | Open a browser window for a URL, inline HTML, or a packaged page in one call. |
| [`jayess:webview`](webview.md) | Embed an OS browser and load HTML, packaged assets, or web pages. |
| [`jayess:media`](media.md) | Play local audio or video and retrieve decoded RGBA frames. |
| [`jayess:clipboard`](clipboard.md) | Read and write desktop clipboard text. |
| [`jayess:layout`](layout.md) and [`jayess:color`](color.md) | Work with rectangle geometry and color values. |

Import standard modules directly in Jayess. For apps that embed the compiler
as a library, see its internal API and the historical package examples. [Standalone compiler library](standalone-compiler.md)
