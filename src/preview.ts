// The Browser window: shows pages from web servers running inside the guest
// (http://localhost:PORT/), through public/preview-sw.js and vm.fetch().
import type { KernelHandle } from "unkernel";

export class Preview {
	readonly body: HTMLElement;
	private frame: HTMLIFrameElement;
	private addr: HTMLInputElement;
	private note: HTMLElement;
	private vm?: KernelHandle;
	private sw = false;
	onNavigate = () => {};

	constructor() {
		this.body = document.createElement("div");
		this.body.className = "preview";
		const bar = document.createElement("form");
		bar.className = "preview-bar";
		const reload = Object.assign(document.createElement("button"), { type: "button", className: "btn ghost", title: "Reload", innerHTML: "&#x21bb;" });
		this.addr = Object.assign(document.createElement("input"), { className: "field", spellcheck: false, value: "localhost:8000/", ariaLabel: "Address" });
		const go = Object.assign(document.createElement("button"), { type: "submit", className: "btn", textContent: "Go" });
		bar.append(reload, this.addr, go);
		this.frame = document.createElement("iframe");
		this.frame.title = "Page from your server";
		this.note = document.createElement("div");
		this.note.className = "preview-note";
		this.note.innerHTML = `<p><b>See the web pages your own server makes.</b></p><p>Start a server in the terminal, for example<br><code>python3 -m http.server 8000</code><br>then press <b>Go</b>.</p>`;
		this.body.append(bar, this.note, this.frame);
		this.frame.hidden = true;
		bar.onsubmit = (e) => { e.preventDefault(); void this.open(this.addr.value); };
		reload.onclick = () => void this.open(this.addr.value);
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
	}

	/** Answer the service worker: one request to the guest. */
	private async answer(e: MessageEvent) {
		const d = e.data, port = e.ports[0];
		if (d?.t !== "lab-preview" || !port) return;
		if (!this.vm) { port.postMessage({ error: "Linux isn't running." }); return; }
		try {
			const res = await this.vm.fetch(`http://localhost:${d.port}${d.path}`, { method: d.method, headers: d.headers.filter(([k]: [string]) => !/^(host|connection)$/i.test(k)), body: d.body });
			const body = await res.arrayBuffer();
			port.postMessage({ status: res.status, statusText: res.statusText, headers: [...res.headers], body }, [body]);
		} catch (err) {
			const msg = /ECONNREFUSED/.test(String(err))
				? `Nothing is listening on port ${d.port}. Start your server in the terminal first.`
				: `Couldn't reach port ${d.port}: ${String(err).replace(/</g, "&lt;")}`;
			port.postMessage({ error: msg });
		}
	}

	async open(address: string) {
		const m = /^(?:https?:\/\/)?(?:localhost|127\.0\.0\.1)?:?(\d{1,5})(\/.*)?$/.exec(address.trim());
		if (!m) { this.showNote(`Type an address like <code>localhost:8000/</code>. The Browser shows servers running in your Linux machine.`); return; }
		const port = m[1], path = m[2] ?? "/";
		this.addr.value = `localhost:${port}${path}`;
		this.onNavigate();
		if (this.sw) {
			this.note.hidden = true;
			this.frame.hidden = false;
			this.frame.removeAttribute("srcdoc");
			this.frame.src = new URL(`preview/${port}${path}`, document.baseURI).href + (path.includes("?") ? "&" : "?") + "_=" + Date.now();
			return;
		}
		// No service worker (an http:// address on a school network): fetch just the page.
		try {
			const res = await this.vm!.fetch(`http://localhost:${port}${path}`);
			this.note.hidden = true;
			this.frame.hidden = false;
			this.frame.srcdoc = await res.text();
		} catch {
			this.showNote(`Nothing is listening on port ${port}. Start your server in the terminal first.`);
		}
	}

	private showNote(html: string) { this.note.innerHTML = `<p>${html}</p>`; this.note.hidden = false; this.frame.hidden = true; }
}
