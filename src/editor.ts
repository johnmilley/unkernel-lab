// The Editor window: a simple code editor for files in the guest. The guest's
// `edit FILE` command (src/practice-net.ts provisionScript) sends the file's
// path over vsock; the file is read and saved with vm.exec as the student.
import type { KernelHandle } from "unkernel";
import { EDIT_PORT } from "./practice-net.ts";

export class Editor {
	readonly body: HTMLElement;
	private area: HTMLTextAreaElement;
	private gutter: HTMLElement;
	private pathEl: HTMLElement;
	private saveBtn: HTMLButtonElement;
	private status: HTMLElement;
	private vm?: KernelHandle;
	private path = "";
	private savedText = "";
	/** Show the window (a file was opened). */
	onOpen = () => {};
	/** The title changed (file name, modified dot). */
	onTitle = (_t: string) => {};
	/** A file was saved (re-run checks). */
	onSave = () => {};

	constructor() {
		this.body = document.createElement("div");
		this.body.className = "editor";
		const bar = document.createElement("div");
		bar.className = "editor-bar";
		this.pathEl = Object.assign(document.createElement("span"), { className: "editor-path", textContent: "No file open" });
		this.status = Object.assign(document.createElement("span"), { className: "editor-status" });
		this.saveBtn = Object.assign(document.createElement("button"), { className: "btn", textContent: "Save", title: "Save (Ctrl+S)", disabled: true });
		bar.append(this.pathEl, this.status, this.saveBtn);
		const wrap = document.createElement("div");
		wrap.className = "editor-wrap";
		this.gutter = Object.assign(document.createElement("div"), { className: "editor-gutter", ariaHidden: "true" });
		this.area = Object.assign(document.createElement("textarea"), { className: "editor-area", spellcheck: false, disabled: true, placeholder: "Type  edit FILENAME  in the terminal to open a file here." });
		this.area.setAttribute("autocapitalize", "off");
		this.area.setAttribute("autocomplete", "off");
		wrap.append(this.gutter, this.area);
		this.body.append(bar, wrap);

		this.saveBtn.onclick = () => void this.save();
		this.area.addEventListener("input", () => this.changed());
		this.area.addEventListener("scroll", () => { this.gutter.scrollTop = this.area.scrollTop; });
		this.area.addEventListener("keydown", (e) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void this.save(); return; }
			if (e.key === "Tab" && !e.shiftKey) {
				e.preventDefault();
				document.execCommand("insertText", false, "    ");
			} else if (e.key === "Enter") {
				// Keep the current line's indentation.
				const s = this.area.selectionStart;
				const line = this.area.value.slice(this.area.value.lastIndexOf("\n", s - 1) + 1, s);
				const indent = /^[ \t]*/.exec(line)![0] + (/[:{[(]\s*$/.test(line) ? "    " : "");
				e.preventDefault();
				document.execCommand("insertText", false, "\n" + indent);
			}
		});
		addEventListener("beforeunload", (e) => { if (this.dirty) e.preventDefault(); });
	}

	get dirty() { return !!this.path && this.area.value !== this.savedText; }

	attach(vm: KernelHandle) {
		this.vm = vm;
		if (!vm.vsock) return;
		const listener = vm.vsock.listen(EDIT_PORT);
		void (async () => {
			for (;;) {
				const conn = await listener.accept().catch(() => null);
				if (!conn) return;
				const reader = conn.readable.getReader();
				let text = "";
				while (!text.includes("\n")) {
					const { value, done } = await reader.read();
					if (done) break;
					text += new TextDecoder().decode(value);
				}
				reader.releaseLock();
				conn.close();
				const path = text.trim();
				if (path) void this.open(path);
			}
		})();
	}

	async open(path: string) {
		if (!this.vm) return;
		if (this.dirty && path !== this.path) await this.save();
		const r = await this.vm.exec("cat", ["--", path]);
		if (r.exitCode !== 0) { this.status.textContent = `Can't open: ${r.stderr.trim()}`; return; }
		this.path = path;
		this.savedText = r.stdout;
		this.area.value = r.stdout;
		this.area.disabled = false;
		this.saveBtn.disabled = false;
		this.pathEl.textContent = path.replace(/^\/home\/user/, "~");
		this.status.textContent = "";
		this.changed();
		this.onOpen();
		this.area.focus();
		this.area.setSelectionRange(0, 0);
	}

	async save() {
		if (!this.vm || !this.path) return;
		const text = this.area.value;
		const r = await this.vm.exec("sh", ["-c", 'cat > "$1"', "sh", this.path], { input: text });
		if (r.exitCode !== 0) { this.status.textContent = `Not saved: ${r.stderr.trim()}`; return; }
		this.savedText = text;
		this.status.textContent = "Saved";
		setTimeout(() => { if (this.status.textContent === "Saved") this.status.textContent = ""; }, 1500);
		this.changed();
		this.onSave();
	}

	private changed() {
		const lines = this.area.value.split("\n").length;
		if (this.gutter.childElementCount !== lines) this.gutter.textContent = Array.from({ length: lines }, (_, i) => i + 1).join("\n");
		const name = this.path.split("/").pop() || "Editor";
		this.onTitle(`${this.dirty ? "● " : ""}${name}`);
	}
}
