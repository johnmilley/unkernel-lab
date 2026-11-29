// The Terminal window's tabs: each tab is its own xterm.js view and its own
// login shell (vm.spawn(), a pty) in the guest.
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import type { KernelHandle, Pty } from "unkernel";
import { stripAnsi } from "./lessons.ts";

const DARK = {
	background: "#0a0a0a", foreground: "#ededed", cursor: "#ededed", cursorAccent: "#0a0a0a",
	selectionBackground: "#3a3a3a",
	black: "#1a1a1a", red: "#ff6166", green: "#45d483", yellow: "#f5a524", blue: "#52a8ff", magenta: "#c98bff", cyan: "#3fcfb4", white: "#d4d4d4",
	brightBlack: "#7d7d7d", brightRed: "#ff8a8e", brightGreen: "#6ee3a1", brightYellow: "#f8c063", brightBlue: "#7fbfff", brightMagenta: "#dcb0ff", brightCyan: "#70e0cb", brightWhite: "#ffffff",
};
const LIGHT = {
	background: "#ffffff", foreground: "#1f2328", cursor: "#1f2328", cursorAccent: "#ffffff",
	selectionBackground: "#c8d7f5",
	black: "#1f2328", red: "#cf222e", green: "#116329", yellow: "#9a6700", blue: "#0550ae", magenta: "#8250df", cyan: "#1b7c83", white: "#6e7781",
	brightBlack: "#57606a", brightRed: "#a40e26", brightGreen: "#1a7f37", brightYellow: "#7d4e00", brightBlue: "#0969da", brightMagenta: "#a475f9", brightCyan: "#3192aa", brightWhite: "#8c959f",
};
const MAX_TABS = 6;
const fontSize = () => (innerWidth < 500 ? 12 : 13.5);

export interface Tab {
	n: number;
	term: Terminal;
	fit: FitAddon;
	host: HTMLElement;
	button: HTMLButtonElement;
	sh?: Pty;
	closed: boolean;
}

export class Terminals {
	readonly body: HTMLElement;
	readonly strip: HTMLElement;
	private tabs: Tab[] = [];
	private active?: Tab;
	private vm?: KernelHandle;
	private decoder = new TextDecoder();
	private raw = "";
	/** Everything any tab printed recently, as plain text: what `output:` checks read. */
	get output() { return stripAnsi(this.raw); }
	/** The student pressed Enter or Ctrl+C somewhere. */
	onCommand = () => {};
	private addBtn: HTMLButtonElement;
	private theme = DARK;
	/** The extra-keys bar's Ctrl: the next key typed is sent as Ctrl+key. */
	ctrlArmed = false;
	onCtrlChange = (_on: boolean) => {};

	constructor() {
		this.body = document.createElement("div");
		this.body.className = "terms";
		this.strip = document.createElement("div");
		this.strip.className = "tabs";
		this.addBtn = document.createElement("button");
		this.addBtn.className = "tab-add";
		this.addBtn.title = "New terminal tab";
		this.addBtn.setAttribute("aria-label", "New terminal tab");
		this.addBtn.textContent = "+";
		this.addBtn.onclick = () => void this.open();
		this.strip.append(this.addBtn);
		new ResizeObserver(() => this.fitActive()).observe(this.body);
	}

	/** The pids of the shells, active tab first (for checks). */
	get pid(): number | undefined { return this.active?.sh?.pid; }

	attach(vm: KernelHandle) { this.vm = vm; }

	/** Create the first tab before Linux runs, to show the welcome text. */
	first(): Tab { return this.tabs[0] ?? this.create(); }

	private create(): Tab {
		const n = (this.tabs.reduce((m, t) => Math.max(m, t.n), 0)) + 1;
		const term = new Terminal({
			fontFamily: '"Geist Mono Variable", ui-monospace, Menlo, Consolas, monospace',
			fontSize: fontSize(), lineHeight: 1.15, cursorBlink: true, scrollback: 5000, theme: this.theme,
		});
		const fit = new FitAddon();
		term.loadAddon(fit);
		const host = document.createElement("div");
		host.className = "term-wrap";
		this.body.append(host);
		term.open(host);
		const button = document.createElement("button");
		button.className = "tab";
		button.innerHTML = `<span class="tab-name">Shell ${n}</span><span class="tab-x" title="Close tab" aria-label="Close tab">×</span>`;
		this.strip.insertBefore(button, this.addBtn);
		const tab: Tab = { n, term, fit, host, button, closed: false };
		button.onclick = (e) => {
			if ((e.target as HTMLElement).classList.contains("tab-x")) this.close(tab);
			else this.select(tab);
		};
		term.onData((d) => {
			if (this.ctrlArmed && d.length === 1) {
				const c = d.toUpperCase().charCodeAt(0);
				if (c >= 64 && c <= 95) d = String.fromCharCode(c - 64);
				this.setCtrl(false);
			}
			void tab.sh?.write(d);
			if (d.includes("\r") || d.includes("\x03")) this.onCommand();
		});
		term.onResize(({ cols, rows }) => tab.sh?.resize(cols, rows));
		this.tabs.push(tab);
		this.updateStrip();
		this.select(tab);
		return tab;
	}

	/** Open a new tab with a shell (or start the first tab's shell). */
	async open(): Promise<Tab | undefined> {
		if (!this.vm) return;
		if (this.tabs.length >= MAX_TABS) return;
		const tab = this.tabs.length === 1 && !this.tabs[0].sh ? this.tabs[0] : this.create();
		await this.spawn(tab);
		return tab;
	}

	private async spawn(tab: Tab) {
		if (!this.vm || tab.closed) return;
		this.fitTab(tab);
		const sh = await this.vm.spawn(undefined, [], { cols: tab.term.cols, rows: tab.term.rows });
		tab.sh = sh;
		void sh.output.pipeTo(new WritableStream({
			write: (bytes) => {
				tab.term.write(bytes);
				this.raw = (this.raw + this.decoder.decode(bytes, { stream: true })).slice(-65536);
			},
		})).catch(() => {});
		void sh.ended.then(() => {
			if (tab.closed || !this.vm) return;
			tab.term.write("\r\n\x1b[2m[shell closed, starting a new one]\x1b[0m\r\n");
			void this.spawn(tab);
		}, () => {});
	}

	select(tab: Tab) {
		this.active = tab;
		for (const t of this.tabs) {
			t.host.hidden = t !== tab;
			t.button.classList.toggle("active", t === tab);
		}
		this.fitActive();
		tab.term.focus();
	}

	/** Switch to tab number i (0-based), opening tabs up to it if needed. */
	async selectIndex(i: number) {
		while (this.tabs.length <= i) await this.open();
		this.select(this.tabs[i]);
	}

	close(tab: Tab) {
		if (this.tabs.length === 1) return;
		tab.closed = true;
		void tab.sh?.close();
		tab.term.dispose();
		tab.host.remove();
		tab.button.remove();
		this.tabs = this.tabs.filter((t) => t !== tab);
		this.updateStrip();
		if (this.active === tab) this.select(this.tabs[this.tabs.length - 1]);
	}

	private updateStrip() {
		this.strip.classList.toggle("single", this.tabs.length === 1);
		this.addBtn.hidden = this.tabs.length >= MAX_TABS;
	}

	focus() { this.active?.term.focus(); }

	/** Send keys to the active shell as if typed (the extra-keys bar). */
	sendKey(seq: string) {
		const t = this.active;
		if (!t?.sh) return;
		if (this.ctrlArmed && seq.length === 1) {
			const c = seq.toUpperCase().charCodeAt(0);
			if (c >= 64 && c <= 95) seq = String.fromCharCode(c - 64);
			this.setCtrl(false);
		}
		void t.sh.write(seq);
		if (seq.includes("\r") || seq.includes("\x03")) this.onCommand();
	}
	setCtrl(on: boolean) { this.ctrlArmed = on; this.onCtrlChange(on); }

	setTheme(light: boolean) {
		this.theme = light ? LIGHT : DARK;
		for (const t of this.tabs) t.term.options.theme = this.theme;
	}
	writeAll(s: string) { for (const t of this.tabs) t.term.write(s); }
	fitActive() { if (this.active) this.fitTab(this.active); }
	private fitTab(tab: Tab) {
		const size = fontSize();
		if (tab.term.options.fontSize !== size) tab.term.options.fontSize = size;
		try { tab.fit.fit(); } catch { /* not laid out */ }
	}
	clearOutput() { this.raw = ""; }
}
