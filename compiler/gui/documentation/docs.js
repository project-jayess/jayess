const headings = new Map();
for (const heading of document.querySelectorAll("article :is(h1, h2, h3, h4, h5, h6)")) {
  const slug = heading.textContent.trim().toLowerCase()
    .replace(/[^\p{L}\p{N}_ -]/gu, "").replaceAll(" ", "-");
  const count = headings.get(slug) ?? 0;
  headings.set(slug, count + 1);
  heading.id = count ? `${slug}-${count}` : slug;
}

for (const link of document.querySelectorAll("article a[href]")) {
  const href = link.getAttribute("href");
  if (!href || href.startsWith("#")) continue;
  const target = new URL(href, location.href);
  if (target.origin !== location.origin) continue;
  if (/^\/(?:docs\/[^/]+|Jayess|README)\.md$/.test(target.pathname)) {
    target.pathname += ".html";
    link.href = target.href;
  } else {
    link.href = `https://github.com/project-jayess/jayess/blob/HEAD${target.pathname}${target.hash}`;
  }
}

if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
