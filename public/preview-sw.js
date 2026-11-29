// Terminal Lab's service worker: the Browser window's relay into the lab's
// network. It answers <scope>preview/<host>/<path>, where <host> is a practice
// site (www.lab, api.lab) or a server in the Linux guest (localhost:8000), by
// asking the lab page (which owns the kernel and the practice sites) for the
// response. Its scope is <app>/preview/ only, so the lab's own requests never
// pass through it.
//
// Pages in the Browser use normal links, so it also:
//   - maps a preview page's requests for root-relative URLs (/style.css) and for
//     lab hosts (http://api.lab/users) back to the right host, and
//   - rewrites href/src/action attributes in HTML the same way, because clicking
//     a link to /about.html would otherwise leave the scope.
// Plain script, not part of the build.
"use strict";

const SCOPE = new URL(self.registration.scope).pathname; // "/preview/" or "/unkernel-lab/preview/"
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HOST = "([a-z0-9-]+(?:\\.[a-z0-9-]+)*(?::\\d{1,5})?)";
const PREVIEW_RE = new RegExp("^" + escRe(SCOPE) + HOST + "(/.*)?$", "i");
const LAB_HOST_RE = /^(localhost|127\.0\.0\.1|[a-z0-9-]+\.lab)$/i;
const DROP = new Set(["connection", "keep-alive", "transfer-encoding", "content-length", "content-encoding", "set-cookie", "content-security-policy", "x-frame-options"]);

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);
	if (url.origin === location.origin) {
		const m = PREVIEW_RE.exec(url.pathname);
		if (m) {
			if (m[2] === undefined) { event.respondWith(Response.redirect(url.pathname + "/" + url.search, 308)); return; }
			event.respondWith(relay(event.request, m[1].toLowerCase(), m[2] + url.search));
			return;
		}
		// A preview page asking for /something: that's its own site's /something.
		if (event.clientId) event.respondWith(fromClient(event, (host) => relay(event.request, host, url.pathname + url.search)));
		return;
	}
	// http://api.lab/... or http://localhost:8000/... from a preview page.
	if (url.protocol === "http:" && LAB_HOST_RE.test(url.hostname)) {
		event.respondWith(relay(event.request, url.host.toLowerCase(), url.pathname + url.search));
	}
});

/** Find which preview host the requesting page shows; fall back to the network if none. */
async function fromClient(event, fn) {
	const client = await self.clients.get(event.clientId);
	const m = client && PREVIEW_RE.exec(new URL(client.url).pathname);
	return m ? fn(m[1].toLowerCase()) : fetch(event.request);
}

function plain(status, msg) {
	return new Response(`<!doctype html><meta charset="utf-8"><meta name="color-scheme" content="light dark"><body style="font:15px/1.5 system-ui;padding:24px;max-width:560px">${msg}</body>`,
		{ status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

/** Point root-relative and lab-host URLs in href/src/action attributes at the preview. */
function rewriteHtml(html, host) {
	const base = SCOPE + host;
	return html
		.replace(/(\s(?:href|src|action|formaction|poster)\s*=\s*["']?)\/(?!\/)/gi, `$1${base}/`)
		.replace(/(\s(?:href|src|action|formaction|poster)\s*=\s*["']?)http:\/\/((?:localhost|127\.0\.0\.1|[a-z0-9-]+\.lab)(?::\d{1,5})?)(?=[/"'\s>])/gi,
			(_, pre, h) => `${pre}${SCOPE}${h.toLowerCase()}`);
}

async function relay(req, host, path) {
	const body = req.method === "GET" || req.method === "HEAD" ? null : await req.arrayBuffer();
	const pages = (await self.clients.matchAll({ type: "window", includeUncontrolled: true }))
		.filter((c) => !PREVIEW_RE.test(new URL(c.url).pathname));
	if (!pages.length) return plain(502, "Open Terminal Lab in this browser to see these pages.");
	return new Promise((resolve) => {
		let done = false;
		const timer = setTimeout(() => finish(plain(504, `<b>${host}</b> didn't answer in time.`)), 30000);
		function finish(res) { if (!done) { done = true; clearTimeout(timer); resolve(res); } }
		for (const c of pages) {
			const ch = new MessageChannel();
			ch.port1.onmessage = (e) => {
				const d = e.data;
				if (d.error) { finish(plain(502, d.error)); return; }
				const headers = new Headers();
				for (const [k, v] of d.headers) if (!DROP.has(k.toLowerCase())) { try { headers.append(k, v); } catch { /* refused */ } }
				headers.set("cache-control", "no-store");
				const nullBody = [101, 204, 205, 304].includes(d.status) || req.method === "HEAD";
				let out = d.body;
				if (!nullBody && /^text\/html/i.test(headers.get("content-type") ?? "")) out = rewriteHtml(new TextDecoder().decode(d.body), host);
				// A redirect to /path or http://api.lab/path stays in the preview.
				const loc = headers.get("location");
				if (loc) {
					const u = new URL(loc, `http://${host}${path}`);
					if (u.protocol === "http:" && LAB_HOST_RE.test(u.hostname)) {
						const to = new URL(SCOPE + u.host.toLowerCase() + u.pathname + u.search, location.origin).href;
						// A real redirect, so the browser follows it (a form's POST, then 303 back to the page).
						if ([301, 302, 303, 307, 308].includes(d.status)) { finish(Response.redirect(to, d.status)); return; }
						headers.set("location", to);
					}
				}
				finish(new Response(nullBody ? null : out, { status: d.status, statusText: d.statusText, headers }));
			};
			c.postMessage({ t: "lab-preview", host, method: req.method, path, headers: [...req.headers], body }, [ch.port2]);
		}
	});
}
