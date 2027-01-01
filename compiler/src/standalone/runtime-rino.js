import { join } from "jayess:array";
import { desktop_sources } from "rust:jayess_desktop_sources";
import { mimeRuntime } from "../rust/mime-runtime.js";
import { rinoAdapters } from "./rino-members.js";

export function emitRino(markdown, regex, http, bundler, tokio, css, json, json5) {
  return join(["mod jayess_rino {\nuse ", markdown, " as rino_markdown;\nuse ", regex, " as rino_regex;\nuse ",
    http, " as rino_http;\nuse ", bundler, " as rino_rolldown;\nuse ", tokio, " as rino_tokio;\n",
    "use ", css, " as rino_css;\nuse ", json, " as rino_json;\nuse ", json5, " as rino_json5;\n",
    mimeRuntime, desktop_sources("rino"),
    "pub(crate) use rino_site::build;\npub(crate) use rino_server::{serve, preview};\n",
    "pub(crate) use rino_live::LiveSite;\npub(crate) use rino_response::SiteResponse;\n}\n", rinoAdapters], "");
}
