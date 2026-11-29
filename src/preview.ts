// The Browser window: a small web browser inside the lab's network. It shows
// the practice sites (www.lab, api.lab, answered by the page itself) and web
// servers running in the guest (localhost:PORT, through vm.fetch()). Pages load
// in an iframe under ./preview/<host>/, which public/preview-sw.js answers by
// asking this page (see answer()).
import type { FetchRoute, KernelHandle } from "unkernel";

type Reply = { status: number; statusText: string; headers: Array<[string, string]>; body: ArrayBuffer } | { error: string };

const LAB_HOST = /^(localhost|127\.0\.0\.1|[a-z0-9-]+\.lab)(:\d{1,5})?$/i;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const ICON = (d: string) => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export class Preview {
	readonly body: HTMLElement;
	/** The practice sites, by host name (set by the page; shared with the guest's network). */
	routes: Record<string, FetchRoute> = {};
	onNavigate = () => {};
	private frame: HTMLIFrameElement;
	private addr: HTMLInputElement;
	private note: HTMLElement;
	private backBtn: HTMLButtonElement;
	private fwdBtn: HTMLButtonElement;
	private vm?: KernelHandle;
	private sw = false;
	private scope = new URL("preview/", document.baseURI);
	private hist: string[] = [];
	private at = -1;
	private moving = false;

	constructor() {
		this.body = document.createElement("div");
		this.body.className = "preview";
		const bar = document.createElement("form");
		bar.className = "preview-bar";
		const btn = (title: string, icon: string) => Object.assign(document.createElement("button"), { type: "button", className: "btn ghost icon-btn", title, ariaLabel: title, innerHTML: ICON(icon) });
		this.backBtn = btn("Back", `<path d="m15 18-6-6 6-6"/>`);
		this.fwdBtn = btn("Forward", `<path d="m9 18 6-6-6-6"/>`);
		const reload = btn("Reload", `<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>`);
		const home = btn("Start page", `<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>`);
		this.addr = Object.assign(document.createElement("input"), { className: "field", spellcheck: false, autocapitalize: "off", placeholder: "www.lab, api.lab/users, localhost:8000", ariaLabel: "Address" });
		this.addr.setAttribute("autocorrect", "off");
		bar.append(this.backBtn, this.fwdBtn, reload, home, this.addr);
		this.frame = document.createElement("iframe");
		this.frame.title = "Web page";
		this.note = document.createElement("div");
		this.note.className = "preview-note pv";
		this.body.append(bar, this.note, this.frame);
		this.frame.hidden = true;
		bar.onsubmit = (e) => { e.preventDefault(); void this.open(this.addr.value); };
		reload.onclick = () => { if (this.frame.hidden) void this.home(); else this.frame.contentWindow?.location.reload(); };
		home.onclick = () => void this.home();
		this.backBtn.onclick = () => this.go(-1);
		this.fwdBtn.onclick = () => this.go(1);
		this.frame.addEventListener("load", () => this.loaded());
		this.updateButtons();
		void this.home();
	}

	async attach(vm: KernelHandle) {
		this.vm = vm;
		navigator.serviceWorker?.addEventListener("message", (e) => void this.answer(e));
		try {
			if (!navigator.serviceWorker) throw new Error("no service workers here");
			const reg = await navigator.serviceWorker.register(new URL("preview-sw.js", document.baseURI).href, { scope: "./preview/" });
			// Not navigator.serviceWorker.ready: that waits for a worker controlling *this* page, and this one only covers ./preview/.
			const worker = reg.active ?? reg.installing ?? reg.waiting;
			if (worker && worker.state !== "activated") {
				await new Promise<void>((resolve) => worker.addEventListener("statechange", () => { if (worker.state === "activated") resolve(); }));
			}
			this.sw = true;
		} catch (e) {
			console.warn("preview: service worker unavailable, using the simple preview", e);
		}
		void this.home();
	}

	/** One request into the lab's network: a practice site, or a server in the guest. */
	async request(host: string, method: string, path: string, headers: Array<[string, string]> = [], body: ArrayBuffer | null = null): Promise<Reply> {
		const name = host.replace(/:80$/, "");
		const route = this.routes[name];
		const hdrs = headers.filter(([k]) => !/^(host|connection|origin|referer|cookie|sec-|upgrade-insecure)/i.test(k));
		try {
			let res: Response;
			if (typeof route === "function") {
				res = await route(new Request(`http://${name}${path}`, { method, headers: hdrs, body: method === "GET" || method === "HEAD" ? null : body }));
			} else if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(name)) {
				if (!this.vm) return { error: "Linux isn't running yet." };
				res = await this.vm.fetch(`http://${name.includes(":") ? name : name + ":80"}${path}`, { method, headers: hdrs, body });
			} else {
				return { error: notInLab(host) };
			}
			const buf = await res.arrayBuffer();
			return { status: res.status, statusText: res.statusText, headers: [...res.headers], body: buf };
		} catch (err) {
			const port = /:(\d+)$/.exec(name)?.[1] ?? "80";
			return {
				error: /ECONNREFUSED|refused/i.test(String(err))
					? `<b>Nothing is listening on port ${port}.</b><br>Start your server in the terminal first, for example:<br><code>python3 -m http.server ${port}</code>`
					: `Couldn't reach <b>${esc(host)}</b>: ${esc(String(err))}`,
			};
		}
	}

	/** Answer the service worker. */
	private async answer(e: MessageEvent) {
		const d = e.data, port = e.ports[0];
		if (d?.t !== "lab-preview" || !port) return;
		const r = await this.request(d.host, d.method, d.path, d.headers, d.body);
		port.postMessage(r, "body" in r ? [r.body] : []);
	}

	/** Open an address: www.lab/about.html, api.lab/users, localhost:8000/, :3000, 8000. */
	async open(address: string) {
		let a = address.trim();
		if (!a) return this.home();
		if (/^\d{1,5}(\/|$)/.test(a)) a = "localhost:" + a;
		if (/^:\d/.test(a)) a = "localhost" + a;
		const https = /^https:\/\//i.test(a);
		a = a.replace(/^https?:\/\//i, "");
		const slash = a.indexOf("/");
		const host = (slash < 0 ? a : a.slice(0, slash)).toLowerCase();
		const path = slash < 0 ? "/" : a.slice(slash);
		if (!LAB_HOST.test(host)) { this.showNote(notInLab(host)); this.addr.value = address; return; }
		if (https) { this.showNote(`The lab's sites use plain <code>http://</code>. Opening <b>${esc(host)}</b> with http instead.`); }
		this.addr.value = host + path;
		this.onNavigate();
		if (this.sw) {
			this.note.hidden = true;
			this.frame.hidden = false;
			this.frame.removeAttribute("srcdoc");
			const url = new URL("./" + host + path, this.scope).href; // "./": "localhost:8000/" alone parses as a URL scheme
			// replace(): keep the lab page's own history (the browser's Back button) clean.
			if (this.frame.contentWindow && this.frame.src) this.frame.contentWindow.location.replace(url);
			else this.frame.src = url;
			return;
		}
		// No service worker (a plain http:// address on a school network): show just this page.
		const r = await this.request(host, "GET", path);
		if ("error" in r) { this.showNote(r.error); return; }
		this.note.hidden = true;
		this.frame.hidden = false;
		const type = r.headers.find(([k]) => k.toLowerCase() === "content-type")?.[1] ?? "";
		const text = new TextDecoder().decode(r.body);
		this.frame.srcdoc = /html/.test(type) ? text : `<pre style="white-space:pre-wrap;font:13px ui-monospace,monospace">${esc(text)}</pre>`;
		this.push(host + path);
	}

	/** The start page: the lab's sites and the servers running in the guest. */
	async home() {
		this.addr.value = "";
		const ports = await this.listening();
		const card = (addr: string, title: string, text: string) => `<button type="button" class="pv-card" data-go="${esc(addr)}"><b>${esc(title)}</b><span>${text}</span><code>${esc(addr)}</code></button>`;
		this.note.innerHTML = `
			<div class="pv-home">
				<h2>Lab browser</h2>
				<p class="note">This browser can visit the lab's practice internet and web servers you run in your Linux machine. The real internet isn't reachable from here.</p>
				<h3>Practice sites</h3>
				<div class="pv-cards">
					${card("www.lab/", "www.lab", "A tiny website with a few pages, a stylesheet and a search form.")}
					${card("api.lab/", "api.lab", "A JSON API: users, weather, jokes. Try <code>api.lab/users</code>.")}
				</div>
				<h3>Your servers</h3>
				${ports.length
					? `<div class="pv-cards">${ports.map((p) => card(`localhost:${p}/`, `Port ${p}`, "A server running in your Linux machine.")).join("")}</div>`
					: `<p class="note">None running right now. Start one in the terminal, for example <code>python3 -m http.server 8000</code>, then open <code>localhost:8000</code>.</p>`}
				<p class="note">Pages from your servers can use links, images, stylesheets, scripts and forms, including forms that POST.</p>
			</div>`;
		this.note.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => (b.onclick = () => void this.open(b.dataset.go!)));
		this.note.hidden = false;
		this.frame.hidden = true;
	}

	/** TCP ports something listens on in the guest (busybox netstat). */
	private async listening(): Promise<number[]> {
		if (!this.vm) return [];
		try {
			const r = await this.vm.exec("sh", ["-c", "netstat -tln 2>/dev/null"], { signal: AbortSignal.timeout(4000) });
			const ports = new Set<number>();
			for (const m of r.stdout.matchAll(/^tcp6?\s+\d+\s+\d+\s+\S*:(\d+)\s+\S+\s+LISTEN/gm)) ports.add(+m[1]);
			return [...ports].sort((a, b) => a - b);
		} catch { return []; }
	}

	private loaded() {
		if (this.frame.hidden || !this.sw) return;
		let loc: Location | undefined;
		try { loc = this.frame.contentWindow?.location; } catch { return; }
		if (!loc || !loc.pathname.startsWith(this.scope.pathname)) return;
		const where = loc.pathname.slice(this.scope.pathname.length) + loc.search;
		this.addr.value = where;
		this.push(where);
		try { this.frame.title = this.frame.contentDocument?.title || "Web page"; } catch { /* ignore */ }
	}

	private push(where: string) {
		if (this.moving) { this.moving = false; this.updateButtons(); return; }
		if (this.hist[this.at] === where) return;
		this.hist = this.hist.slice(0, this.at + 1);
		this.hist.push(where);
		this.at = this.hist.length - 1;
		this.updateButtons();
	}

	private go(step: number) {
		const i = this.at + step;
		if (i < 0 || i >= this.hist.length) return;
		this.at = i;
		this.moving = true;
		void this.open(this.hist[i]);
	}

	private updateButtons() {
		this.backBtn.disabled = this.at <= 0;
		this.fwdBtn.disabled = this.at >= this.hist.length - 1;
	}

	private showNote(html: string) { this.note.innerHTML = `<div class="pv-home"><p>${html}</p></div>`; this.note.hidden = false; this.frame.hidden = true; }
}

function notInLab(host: string) {
	return `<b>${esc(host)}</b> isn't in the lab. This browser only reaches the lab's practice internet (<code>www.lab</code>, <code>api.lab</code>) and servers in your Linux machine (<code>localhost:PORT</code>). The real internet isn't connected.`;
}
