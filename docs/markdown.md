# Markdown

> Node.js probe commands below use the [historical runner setup](workflow.md#historical-nodejs-runners).
> To build a fixture directly, see [Testing built executables](testing-built-executables.md).

`jayess:markdown` provides `tokenize(text)`, `toHtml(text)`, and `toSafeHtml(text)`. The compiler emits Rust with no external crate dependency.

The supported subset includes ATX headings through level six, paragraphs, unordered list items beginning with `- `, and triple-backtick code fences. Consecutive paragraph lines are joined with spaces. The renderer recognizes one inline link per heading, paragraph, or list item and escapes the surrounding text and link attributes.

`tokenize` returns records with `type`, `text`, `level`, and `language`. The token types are `heading`, `paragraph`, `listItem`, and `code`. The level is null outside headings, and the language is null outside code fences. An unclosed fence raises a catchable exception.

Use `toSafeHtml` when rendering untrusted text. It applies the existing [HTML subset sanitizer](html-sanitize.md), including its link destination checks. Raw HTML in Markdown is escaped.

Run `node custom-test/markdown/run.js` to verify both compiler modes and build the native probe. The executable in `custom-test/markdown/dist/` prints `42` on success.
