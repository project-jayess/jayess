import { length, mutable, pop, push } from "jayess:array";
import { realPathSync, statSync } from "jayess:fs";
import { asString, get, items, kind } from "jayess:json";
import { arch, platform } from "jayess:os";
import { basename, dirname, extname, isAbsolute, resolve } from "jayess:path";
import { endsWith, includes, slice, startsWith } from "jayess:string";
import { cargoDependency, featureList } from "./cargo-dependencies.js";
import { edgeError } from "./module-graph.js";
import { callTypes, findMember, moduleMember } from "./module-members.js";
import { nativeModule, nativeModuleEntry } from "./native-import-plan.js";
import { inside } from "./source-path.js";
import { emitSharedLoader, emitSharedCall } from "./emit-shared-import.js";

function scalarType(type) {
  for (const supported of ["i8", "u8", "i16", "u16", "i32", "u32", "i64", "u64", "f32", "f64"]) {
    if (type === supported) { return true; }
  }
  return false;
}

function loadLibrary(plan, settings, source, edge) {
  const name = slice(edge.specifier, 4);
  const pkg = settings.projectPackage;
  const declaration = get(get(pkg.settings, "nativeLibraries"), name);
  if (name === "" || pkg.filename === "" || kind(declaration) !== "object") {
    edgeError(source, edge.offset, `Missing jayess.nativeLibraries declaration for '${edge.specifier}'`);
  }
  const host = platform();
  const architecture = arch();
  const target = `${host === "darwin" ? "macos" : host}-${architecture}`;
  const suffix = host === "windows" ? ".dll" : host === "linux" ? ".so" : host === "darwin" ? ".dylib" : "";
  const path = asString(get(declaration, target)) ?? "";
  const file = basename(path);
  if (suffix === "" || path === "" || isAbsolute(path) || startsWith(path, "\\") || includes(path, ":") ||
      (extname(file) !== suffix && !(host === "linux" && includes(file, ".so.") && !endsWith(file, ".")))) {
    edgeError(source, edge.offset, `'${edge.specifier}' requires a relative ${suffix} file for ${target}`);
  }
  const root = dirname(pkg.filename);
  const requested = resolve(root, path);
  if (!inside(root, requested) || !statSync(requested).isFile) {
    edgeError(source, edge.offset, `Native library '${edge.specifier}' is missing or outside the project: ${path}`);
  }
  const actual = realPathSync(requested);
  if (!inside(root, actual)) { edgeError(source, edge.offset, `Native library '${edge.specifier}' resolves outside the project`); }
  const signatures = get(declaration, "signatures");
  if (kind(signatures) !== "object") { edgeError(source, edge.offset, `'${edge.specifier}' requires a signatures object`); }
  const dependency = cargoDependency(plan, { packageName: "libloading", path: "", version: "=0.8.9",
    defaultFeatures: true, features: featureList() });
  if (dependency === "") { edgeError(source, edge.offset, "Conflicting Cargo sources for libloading"); }
  const directory = `library-${length(plan.libraries) + 1}`;
  const loader = `jayess_shared_load_${length(plan.libraries)}`;
  push(plan.libraries, { source: actual, directory, filename: file });
  push(plan.wrappers, emitSharedLoader(loader, dependency, directory, file, target, host, architecture));
  const module = nativeModuleEntry(edge.specifier, "", loader, signatures, true);
  push(plan.modules, module);
  return module;
}

function addFunction(plan, module, source, edge) {
  const signature = get(module.functions, edge.imported);
  const parameters = get(signature, "parameters");
  const result = asString(get(signature, "result")) ?? "";
  if (kind(parameters) !== "array" || (result !== "void" && !scalarType(result))) {
    edgeError(source, edge.offset, `Invalid C ABI signature for '${edge.imported}'`);
  }
  const types = mutable([""]);
  const kinds = mutable([""]);
  pop(types);
  pop(kinds);
  for (const parameter of items(parameters)) {
    const type = asString(parameter) ?? "";
    if (!scalarType(type)) { edgeError(source, edge.offset, `Unsupported C ABI parameter type '${type}'`); }
    push(types, type);
    push(kinds, "number");
  }
  const target = `jayess_shared_call_${length(plan.wrappers)}`;
  const arity = length(types);
  push(module.exports, moduleMember(edge.imported, "function", target, arity, arity, false,
    callTypes(kinds, result === "void" ? "null" : "number", "", "Native argument")));
  push(plan.wrappers, emitSharedCall(target, module.alias, edge.imported, types, result));
  plan.typed = true;
}

export function addSharedImport(plan, settings, source, edge) {
  if (edge.kind !== "import" || edge.imported === "*" || edge.imported === "default") {
    edgeError(source, edge.offset, "Native library imports require an explicit named import list");
  }
  const module = nativeModule(plan, edge.specifier, "") ?? loadLibrary(plan, settings, source, edge);
  if (findMember(module.exports, edge.imported).kind === "") { addFunction(plan, module, source, edge); }
}
