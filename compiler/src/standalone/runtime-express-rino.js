export const runtimeExpressRino = `
#[allow(non_snake_case)]
pub fn express_serveRino(args: Vec<V>) -> V {
    let site = io_result(jayess_rino::LiveSite::open(text(&args[0])), "express.serveRino");
    let site = V::native_value("rinoLiveSite", RefCell::new(site));
    V::closure(vec![Capture::Value(site)], 2, 2, |captures, args| {
        let request = &args[0];
        if !matches!(text(&http_field(request, "method")), "GET" | "HEAD") { return V::Null; }
        let target = http_field(request, "url");
        let base = http_field(request, "baseUrl");
        let site = native_payload::<RefCell<jayess_rino::LiveSite>>(&captures[0].value(), "rinoLiveSite");
        let page = match site.borrow_mut().response(text(&target), text(&base)) {
            Ok(Some(page)) => page,
            Ok(None) => return V::Null,
            Err(_) => jayess_rino::SiteResponse::text(400, "Bad request"),
        };
        let view = native_payload::<ExpressReplyView>(&args[1], "expressReply");
        let reply = http_reply(&view.0);
        let mut reply = reply.borrow_mut();
        reply.require_open("express.serveRino");
        reply.status = page.status;
        reply.headers.insert("content-type".into(), page.mime.into());
        reply.headers.insert("x-content-type-options".into(), "nosniff".into());
        reply.headers.insert("cache-control".into(), "no-store".into());
        reply.body = page.body;
        reply.ended = true;
        V::Null
    })
}
`;
