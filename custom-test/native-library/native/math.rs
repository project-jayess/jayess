use std::sync::atomic::{AtomicU8, Ordering};

static VALUE: AtomicU8 = AtomicU8::new(0);

#[unsafe(no_mangle)]
pub extern "C" fn add(left: i32, right: i32) -> i32 {
    left + right
}

#[unsafe(no_mangle)]
pub extern "C" fn multiply(left: f32, right: f64) -> f64 {
    f64::from(left) * right
}

#[unsafe(no_mangle)]
pub extern "C" fn store(value: u8) {
    VALUE.store(value, Ordering::Relaxed);
}

#[unsafe(no_mangle)]
pub extern "C" fn math_read() -> u64 {
    u64::from(VALUE.load(Ordering::Relaxed))
}
