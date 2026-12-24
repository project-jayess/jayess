use std::ffi::OsStr;
use super::symbol;

#[repr(C)]
struct Payload {
    // The generated C record orders fields by key.
    flag: u8,
    number: f64,
}

#[repr(C)]
struct OptionalRecord {
    present: u8,
    value: Payload,
}

pub fn verify(path: &OsStr) {
    let address = symbol(path, c"optionalRecord");
    assert!(!address.is_null(), "could not load optionalRecord");
    let call: unsafe extern "C" fn(OptionalRecord, u8) -> OptionalRecord =
        unsafe { std::mem::transmute(address) };
    for (present, enabled, expected) in [
        (0, 0, (0, 0.0, 0)),
        (0, 1, (1, 42.0, 0)),
        (1, 1, (1, 7.0, 1)),
    ] {
        let input = OptionalRecord { present, value: Payload { flag: 1, number: 7.0 } };
        let result = unsafe { call(input, enabled) };
        assert_eq!((result.present, result.value.number, result.value.flag), expected);
    }
}
