use super::{
    rino_config::Config,
    rino_http::{Header, Method, Request, Response, Server, StatusCode},
    rino_live::{LiveSite, POLL},
    rino_response::{lookup, SiteResponse},
    rino_site::{collect, Site},
};
use std::{io, path::Path};

enum ServedSite {
    Static(Site),
    Live(LiveSite),
}

pub(crate) fn preview(project: &str, port: Option<u16>) -> io::Result<()> {
    let port = match port {
        Some(port) => port,
        None => Config::load(Path::new(project))?.port()?,
    };
    serve(project, port, true)
}

pub(crate) fn serve(project: &str, port: u16, development: bool) -> io::Result<()> {
    let mut site = if development {
        ServedSite::Live(LiveSite::open(project)?)
    } else {
        ServedSite::Static(collect(&std::fs::canonicalize(project)?)?)
    };
    let server = Server::http(("127.0.0.1", port)).map_err(|error| io::Error::other(error.to_string()))?;
    println!("http://{}", server.server_addr());
    loop {
        if let ServedSite::Live(site) = &mut site {
            if site.refresh() { println!("[rino] Updated preview"); }
        }
        if let Some(request) = server.recv_timeout(POLL)? {
            respond(request, &mut site);
        }
    }
}

fn respond(request: Request, site: &mut ServedSite) {
    let page = if matches!(request.method(), Method::Get | Method::Head) {
        let result = match site {
            ServedSite::Static(site) => lookup(request.url(), &site.assets, None),
            ServedSite::Live(site) => site.response(request.url(), ""),
        };
        match result {
            Ok(Some(page)) => page,
            Ok(None) => SiteResponse::text(404, "Not found"),
            Err(_) => SiteResponse::text(400, "Bad request"),
        }
    } else {
        SiteResponse::text(405, "Method not allowed")
    };
    let mut response = Response::from_data(page.body).with_status_code(StatusCode(page.status));
    response.add_header(Header::from_bytes("Content-Type", page.mime).unwrap());
    response.add_header(Header::from_bytes("X-Content-Type-Options", "nosniff").unwrap());
    if matches!(site, ServedSite::Live(_)) {
        response.add_header(Header::from_bytes("Cache-Control", "no-store").unwrap());
    }
    let _ = request.respond(response);
}
