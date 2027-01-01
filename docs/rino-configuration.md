# Rino configuration and translations

Put `rino-config.js` in the directory passed to `buildStaticSite` or
`devStaticSite`. Export a static object with data fields. The object can
contain comments, unquoted keys, and trailing commas.

```js
export default {
  dist: "./dist",
  port: 3000,
  site: { url: "https://example.com" },
  sitemap: ["/custom-page"],
  i18n: { defaultLocale: "en", locales: ["en", "ko"] },
};
```

An explicit output directory or port in the Jayess call takes precedence.
Set a port of zero to have the OS select one. Set `site.url` to generate
`sitemap.xml`. Static builds write the sitemap with the site, and previews
serve it from memory.

## Translations

Use `<lang>heading.title</lang>` in a page or component. Put translations for
`pages/about.html` in `i18n/en/about.json` and `i18n/ko/about.json`. The
default locale uses the regular routes. Other configured locales use their
locale prefixes, such as `/ko/about.html`. Use root-relative asset links for
assets shared across locales.

Keys support dot paths and array indices such as `items[0].label`. A missing
value falls back to the default locale. Rino leaves unresolved tags in the
HTML. Use `\<lang>heading.title\</lang>` to escape translation.

The layout fixture shows localized pages and the generated sitemap.
[Rino layout fixture](testing-built-executables.md#rino-site-layout)
