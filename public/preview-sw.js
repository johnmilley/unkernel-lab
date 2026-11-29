// Terminal Lab's service worker: the Browser window's relay to web servers
// that students run inside the Linux guest. It answers <scope>preview/<port>/<path>
// by asking the lab page (which owns the kernel) to call vm.fetch() on the
// guest's 127.0.0.1:<port>, and returns the whole response. Its scope is
// <app>/preview/ only, so the lab's own requests never pass through it (a
// preview page should use relative links: /style.css is outside the scope).
// Plain script, not part of the build.
"use strict";

const SCOPE = new URL(self.registration.scope).pathname; // e.g. "/preview/" or "/terminal-lab/preview/"
const PREVIEW_RE = new RegExp("^" + SCOPE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\d{1,5})(/.*)?$");
const DROP = new Set(["connection", "keep-alive", "transfer-encoding", "content-length", "content-encoding", "set-cookie"]);

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);
	if (url.origin !== location.origin) return;
	const m = PREVIEW_RE.exec(url.pathname);
	if (m) {
		if (m[2] === undefined) { event.respondWith(Response.redirect(url.pathname + "/" + url.search, 308)); return; }
		event.respondWith(relay(event.request, Number(m[1]), m[2] + url.search));
	}
});

function plain(status, msg) {
	return new Response(`<!doctype html><meta charset="utf-8"><body style="font:15px system-ui;color:#ccc;background:#0a0a0a;padding:24px">${msg}</body>`,
		{ status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

async function relay(req, port, path) {
	const body = req.method === "GET" || req.method === "HEAD" ? null : await req.arrayBuffer();
	const pages = (await self.clients.matchAll({ type: "window", includeUncontrolled: true }))
		.filter((c) => !PREVIEW_RE.test(new URL(c.url).pathname));
	if (!pages.length) return plain(502, "Open Terminal Lab in this browser to see your server's pages.");
	return new Promise((resolve) => {
		let done = false;
		const timer = setTimeout(() => finish(plain(504, `Nothing answered on port ${port} in time.`)), 30000);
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
				finish(new Response(nullBody ? null : d.body, { status: d.status, statusText: d.statusText, headers }));
			};
			c.postMessage({ t: "lab-preview", port, method: req.method, path, headers: [...req.headers], body }, [ch.port2]);
		}
	});
}
