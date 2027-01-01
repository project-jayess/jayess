use super::{rino_response::{lookup, SiteResponse}, rino_site::{collect, Site}, rino_watch::{stamp, Stamp}};
use std::{io, path::PathBuf, time::{Duration, Instant}};

pub(super) const POLL: Duration = Duration::from_millis(350);

pub(crate) struct LiveSite {
    root: PathBuf,
    site: Site,
    previous: Stamp,
    revision: u64,
    next_check: Instant,
}

impl LiveSite {
    pub(crate) fn open(project: &str) -> io::Result<Self> {
        let root = std::fs::canonicalize(project)?;
        let site = collect(&root)?;
        let previous = stamp(&root, &site.dependencies)?;
        Ok(Self { root, site, previous, revision: 0, next_check: Instant::now() + POLL })
    }

    pub(super) fn refresh(&mut self) -> bool {
        if Instant::now() < self.next_check { return false; }
        self.next_check = Instant::now() + POLL;
        match stamp(&self.root, &self.site.dependencies) {
            Ok(current) if current != self.previous => {
                self.previous = current;
                match collect(&self.root) {
                    Ok(site) => { self.site = site; self.revision += 1; return true; }
                    Err(error) => eprintln!("[rino] {error}"),
                }
            }
            Ok(_) => {}
            Err(error) => eprintln!("[rino] {error}"),
        }
        false
    }

    pub(crate) fn response(&mut self, target: &str, base: &str) -> io::Result<Option<SiteResponse>> {
        self.refresh();
        lookup(target, &self.site.assets, Some((base, self.revision)))
    }
}
