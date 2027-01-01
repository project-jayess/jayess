export const iconBootstrapSource = `
#[cfg(windows)]
pub fn update(executable: &std::path::Path, resources: &[super::resource::Entry<'_>]) -> std::io::Result<()> {
    use std::ffi::c_void;
    use std::os::windows::ffi::OsStrExt;
    #[link(name = "kernel32")]
    extern "system" {
        fn BeginUpdateResourceW(filename: *const u16, delete_existing: i32) -> *mut c_void;
        fn UpdateResourceW(file: *mut c_void, kind: usize, id: usize, language: u16, data: *const u8, length: u32) -> i32;
        fn EndUpdateResourceW(file: *mut c_void, discard: i32) -> i32;
    }
    let filename: Vec<_> = executable.as_os_str().encode_wide().chain([0]).collect();
    let file = unsafe { BeginUpdateResourceW(filename.as_ptr(), 0) };
    if file.is_null() { return Err(std::io::Error::last_os_error()); }
    let changed = resources.iter().try_for_each(|resource| {
        let ok = unsafe { UpdateResourceW(file, resource.kind.into(), resource.id.into(), resource.language,
            resource.data.as_ptr(), resource.data.len() as u32) };
        if ok == 0 { return Err(std::io::Error::last_os_error()); }
        Ok(())
    });
    let saved = unsafe { EndUpdateResourceW(file, i32::from(changed.is_err())) };
    changed?;
    if saved == 0 { return Err(std::io::Error::last_os_error()); }
    Ok(())
}

#[cfg(not(windows))]
pub fn update(_executable: &std::path::Path, _resources: &[super::resource::Entry<'_>]) -> std::io::Result<()> {
    Err(std::io::Error::other("Updating Windows CEF launcher resources requires a Windows build host"))
}
`;
