import { join, mutable, pop, push } from "jayess:array";
import { startsWith } from "jayess:string";
import { quote } from "./rust-text.js";

export function emitSharedLoader(loader, dependency, directory, filename, target, host, architecture) {
  const os = host === "darwin" ? "macos" : host;
  const arch = architecture === "arm64" ? "aarch64" : architecture === "x64" ? "x86_64" : architecture;
  return `#[cfg(not(all(target_os = ${quote(os)}, target_arch = ${quote(arch)})))]
compile_error!(${quote(`Native libraries were selected for ${target}; regenerate this project on the intended target`)});

fn ${loader}() -> &'static ::${dependency}::Library {
    static LIBRARY: std::sync::OnceLock<::${dependency}::Library> = std::sync::OnceLock::new();
    LIBRARY.get_or_init(|| {
        let exe = std::env::current_exe().unwrap_or_else(|error| runtime::fault(&format!("Cannot locate executable: {error}")));
        let path = exe.with_file_name("native-libraries").join(${quote(directory)}).join(${quote(filename)});
        unsafe { ::${dependency}::Library::new(&path) }
            .unwrap_or_else(|error| runtime::fault(&format!("Cannot load native library '{}': {error}", path.display())))
    })
}
`;
}

function sharedArgument(type, position) {
  const value = `&args[${position}]`;
  if (type === "f64") { return `runtime::number(${value})`; }
  if (type === "f32") { return `runtime::number(${value}) as f32`; }
  return `${type}::try_from(runtime::native_integer(${value}))
        .unwrap_or_else(|_| runtime::fault("Native integer argument out of range for ${type}"))`;
}

function sharedResult(type) {
  if (type === "void") { return "V::Null"; }
  if (startsWith(type, "f")) { return "V::Number(result as f64)"; }
  if (startsWith(type, "u")) { return "runtime::native_unsigned(result as u128)"; }
  return "runtime::native_signed(result as i128)";
}

export function emitSharedCall(target, loader, symbol, types, result) {
  const setup = mutable([""]);
  const names = mutable([""]);
  pop(names);
  var position = 0;
  for (const type of types) {
    const name = `input_${position}`;
    push(setup, `    let ${name} = ${sharedArgument(type, position)};\n`);
    push(names, name);
    position = position + 1;
  }
  const abiResult = result === "void" ? "()" : result;
  return `fn ${target}(args: Vec<V>) -> V {
${join(setup, "")}    let library = ${loader}();
    let function = unsafe { library.get::<unsafe extern "C" fn(${join(types, ", ")}) -> ${abiResult}>(${quote(symbol)}.as_bytes()) }
        .unwrap_or_else(|error| runtime::fault(&format!("Cannot find native symbol '{}': {error}", ${quote(symbol)})));
    let result = unsafe { function(${join(names, ", ")}) };
    ${sharedResult(result)}
}
`;
}
