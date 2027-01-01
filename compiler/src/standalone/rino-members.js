import { mutable } from "jayess:array";
import { memberList } from "./module-members.js";
import { addTypedMember } from "./typed-member.js";

export function rinoCrates() {
  return mutable(["pulldown-cmark", "regex", "tiny_http", "rolldown", "tokio", "lightningcss", "serde_json", "json5"]);
}

export function rinoMembers() {
  const members = memberList();
  const crates = rinoCrates();
  addTypedMember(members, "rino", "buildStaticSite", "string", mutable(["string", "string"]), 1, crates);
  addTypedMember(members, "rino", "devStaticSite", "null", mutable(["string", "number"]), 1, crates);
  addTypedMember(members, "rino", "staticSiteServer", "null", mutable(["string", "number"]), 1, crates);
  return members;
}

export const rinoAdapters = `
fn rino_port(args: &[V]) -> u16 {
    let Some(value) = args.get(1) else { return 3000; };
    let port = number(value);
    if port.fract() != 0.0 || !(0.0..=65535.0).contains(&port) {
        fault("rino: port must be a whole number from 0 to 65535");
    }
    port as u16
}

pub fn rino_buildStaticSite(args: Vec<V>) -> V {
    V::text(io_result(jayess_rino::build(text(&args[0]), args.get(1).map(text)), "rino.buildStaticSite"))
}

pub fn rino_devStaticSite(args: Vec<V>) -> V {
    let port = args.get(1).map(|_| rino_port(&args));
    io_result(jayess_rino::preview(text(&args[0]), port), "rino.devStaticSite");
    V::Null
}

pub fn rino_staticSiteServer(args: Vec<V>) -> V {
    io_result(jayess_rino::serve(text(&args[0]), rino_port(&args), false), "rino.staticSiteServer");
    V::Null
}

`;
