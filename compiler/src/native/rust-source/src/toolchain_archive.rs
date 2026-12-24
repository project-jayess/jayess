use lzma_rust2::XzReader;
use std::{
    fs::{self, File},
    io::{self, Read, Seek, SeekFrom},
    path::Path,
};

const MAGIC: &[u8; 16] = b"JAYESS_RUST_0001";
const FOOTER_SIZE: u64 = 16 + 3 * 8 + 32;

pub(crate) struct Payload {
    file: File,
    start: u64,
    lengths: [u64; 3],
    pub key: String,
}

impl Payload {
    pub fn open(executable: &Path) -> io::Result<Option<Self>> {
        let mut file = File::open(executable)?;
        let size = file.metadata()?.len();
        if size < FOOTER_SIZE {
            return Ok(None);
        }
        file.seek(SeekFrom::Start(size - FOOTER_SIZE))?;
        let mut magic = [0; 16];
        file.read_exact(&mut magic)?;
        if &magic != MAGIC {
            return Ok(None);
        }
        let mut start = size - FOOTER_SIZE;
        let mut lengths = [0; 3];
        for length in &mut lengths {
            let mut bytes = [0; 8];
            file.read_exact(&mut bytes)?;
            *length = u64::from_le_bytes(bytes);
            start = start
                .checked_sub(*length)
                .filter(|_| *length > 0)
                .ok_or_else(|| io::Error::other("Invalid embedded toolchain length"))?;
        }
        let mut digest = [0; 32];
        file.read_exact(&mut digest)?;
        let key = digest.iter().map(|byte| format!("{byte:02x}")).collect();
        Ok(Some(Self {
            file,
            start,
            lengths,
            key,
        }))
    }

    pub fn extract(mut self, target: &Path) -> io::Result<()> {
        self.file.seek(SeekFrom::Start(self.start))?;
        for (length, component) in self.lengths.into_iter().zip(["rustc", "std", "cargo"]) {
            let mut payload = (&mut self.file).take(length);
            let mut archive = tar::Archive::new(XzReader::new(&mut payload, false));
            let staging = tempfile::tempdir_in(target)?;
            archive.unpack(staging.path())?;
            io::copy(&mut archive.into_inner(), &mut io::sink())?;
            io::copy(&mut payload, &mut io::sink())?;
            let name = if component == "std" {
                "rust-std"
            } else {
                component
            };
            let distribution = named_directory(staging.path(), &format!("{name}-"))?;
            let contents = if component == "std" {
                named_directory(&distribution, "rust-std-")?
            } else {
                distribution.join(component)
            };
            for directory in ["bin", "lib", "libexec", "share"] {
                let source = contents.join(directory);
                if source.is_dir() {
                    merge(&source, &target.join(directory))?;
                }
            }
            // Keep the original upstream licenses for each component.
            let licenses = target.join("licenses").join(component);
            fs::create_dir_all(&licenses)?;
            for entry in fs::read_dir(&distribution)? {
                let entry = entry?;
                if entry.file_type()?.is_file()
                    && entry.file_name().to_string_lossy().starts_with("LICENSE")
                {
                    fs::copy(entry.path(), licenses.join(entry.file_name()))?;
                }
            }
        }
        Ok(())
    }
}

fn named_directory(root: &Path, prefix: &str) -> io::Result<std::path::PathBuf> {
    for entry in fs::read_dir(root)? {
        let entry = entry?;
        if entry.file_type()?.is_dir() && entry.file_name().to_string_lossy().starts_with(prefix) {
            return Ok(entry.path());
        }
    }
    Err(io::Error::other(format!(
        "Missing toolchain component {prefix}"
    )))
}

fn merge(source: &Path, destination: &Path) -> io::Result<()> {
    if !destination.exists() {
        return fs::rename(source, destination);
    }
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        let target = destination.join(entry.file_name());
        if entry.file_type()?.is_dir() {
            merge(&entry.path(), &target)?;
        } else if !target.try_exists()? {
            fs::rename(entry.path(), target)?;
        }
    }
    Ok(())
}
