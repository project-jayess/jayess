import { createDirectoriesSync, listSync, readTextSync, writeNewTextSync } from "jayess:fs";
import { extname, join } from "jayess:path";
import { buildStaticSite } from "jayess:rino";
import { replaceAll } from "jayess:string";

function escapeHtml(text) {
  return replaceAll(replaceAll(replaceAll(replaceAll(text, "&", "&amp;"), "<", "&lt;"), ">", "&gt;"), '"', "&quot;");
}

function page(body, prefix) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Jayess Documentation</title>
  <link rel="stylesheet" href="${prefix}styles/docs.css">
  <script type="module" src="${prefix}scripts/docs.js"></script>
</head>
<body>
  <nav aria-label="Documentation"><a href="${prefix}index.html">Documentation index</a></nav>
  <main>${body}</main>
</body>
</html>
`;
}

function copyDocument(repo, source, name, prefix) {
  const markdown = readTextSync(join(repo, name));
  writeNewTextSync(join(source, "mds", name), markdown);
  const body = `<script rino-type="md" rino-import="${escapeHtml(name)}" rino-tag="article"></script>`;
  writeNewTextSync(join(source, "pages", `${name}.html`), page(body, prefix));
}

export function buildDocumentation(repo, assets, stage) {
  const source = join(stage, "documentation-source");
  createDirectoriesSync(join(source, "mds/docs"));
  createDirectoriesSync(join(source, "pages/docs"));
  createDirectoriesSync(join(source, "styles/export"));
  createDirectoriesSync(join(source, "scripts/export"));
  writeNewTextSync(join(source, "styles/export/docs.css"), readTextSync(join(assets, "docs.css")));
  writeNewTextSync(join(source, "scripts/export/docs.js"), readTextSync(join(assets, "docs.js")));
  copyDocument(repo, source, "README.md", "");
  copyDocument(repo, source, "Jayess.md", "");
  var links = "";
  for (const name of listSync(join(repo, "docs"))) {
    if (extname(name) !== ".md") { continue; }
    copyDocument(repo, source, `docs/${name}`, "../");
    const label = replaceAll(replaceAll(name, ".md", ""), "-", " ");
    links = `${links}<li><a href="docs/${escapeHtml(name)}.html">${escapeHtml(label)}</a></li>\n`;
  }
  const index = `<h1>Jayess Documentation</h1>
<ul>
  <li><a href="README.md.html">Get started</a></li>
  <li><a href="Jayess.md.html">Language design</a></li>
  <li><a href="docs/compiler-gui.md.html">Compiler GUI</a></li>
  <li><a href="docs/compiler-cli.md.html">Compiler CLI</a></li>
</ul>
<h2>Guides and reference</h2>
<ul class="reference">${links}</ul>`;
  writeNewTextSync(join(source, "pages/index.html"), page(index, ""));
  buildStaticSite(source, join(stage, "documentation"));
}
