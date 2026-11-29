// A small window manager: draggable, resizable windows with focus order,
// minimize (to the Dock) and maximize, plus the Dock itself.

export interface WinOptions {
	id: string;
	title: string;
	icon: string; // inline SVG
	body: HTMLElement;
	rect: () => { x: number; y: number; w: number; h: number }; // initial placement in the workspace
	open?: boolean;
	/** Replaces the title text in the title bar (the Terminal window's tabs). */
	titleContent?: HTMLElement;
	onResize?: () => void;
	onFocus?: () => void;
}

export interface Win {
	id: string;
	el: HTMLElement;
	opts: WinOptions;
	isOpen(): boolean;
	show(): void;
	hide(): void;
	toggle(): void;
	focus(): void;
	setTitle(title: string): void;
}

const workspace = () => document.getElementById("workspace")!;
const wins = new Map<string, Win>();
let z = 10;
const listeners: Array<() => void> = [];
export const onWindowsChange = (fn: () => void) => listeners.push(fn);
const changed = () => listeners.forEach((fn) => fn());

const ICON_MIN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/></svg>`;
const ICON_MAX = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>`;

export function createWindow(opts: WinOptions): Win {
	const el = document.createElement("section");
	el.className = "win";
	el.setAttribute("aria-label", opts.title);
	el.innerHTML = `
		<header class="win-title"><span class="icon">${opts.icon}</span><span class="name"></span>
			<button class="win-btn min" title="Minimize" aria-label="Minimize">${ICON_MIN}</button>
			<button class="win-btn max" title="Maximize" aria-label="Maximize">${ICON_MAX}</button>
		</header>
		<div class="win-body"></div>
		<div class="win-resize" aria-hidden="true"></div>`;
	el.querySelector(".name")!.textContent = opts.title;
	if (opts.titleContent) el.querySelector(".name")!.replaceWith(opts.titleContent);
	el.querySelector(".win-body")!.append(opts.body);
	workspace().append(el);

	const place = () => {
		const r = opts.rect();
		Object.assign(el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
	};
	place();

	const win: Win = {
		id: opts.id, el, opts,
		isOpen: () => !el.classList.contains("hidden"),
		show() { el.classList.remove("hidden"); win.focus(); changed(); requestAnimationFrame(() => opts.onResize?.()); },
		hide() { el.classList.add("hidden"); el.classList.remove("focused"); changed(); focusTop(); },
		toggle() {
			if (!win.isOpen()) win.show();
			else if (el.classList.contains("focused")) win.hide();
			else win.focus();
		},
		setTitle(title: string) { const n = el.querySelector(".name"); if (n) n.textContent = title; },
		focus() {
			for (const w of wins.values()) w.el.classList.toggle("focused", w === win);
			el.style.zIndex = String(++z);
			opts.onFocus?.();
		},
	};
	wins.set(opts.id, win);
	if (opts.open === false) el.classList.add("hidden");

	el.addEventListener("pointerdown", () => win.focus(), true);
	el.querySelector(".min")!.addEventListener("click", () => win.hide());
	const toggleMax = () => { el.classList.toggle("max"); setTimeout(() => opts.onResize?.(), 0); };
	el.querySelector(".max")!.addEventListener("click", toggleMax);

	// Drag by the title bar.
	const title = el.querySelector<HTMLElement>(".win-title")!;
	title.addEventListener("dblclick", (e) => { if (!(e.target as HTMLElement).closest(".win-btn, button, input")) toggleMax(); });
	title.addEventListener("pointerdown", (e) => {
		if ((e.target as HTMLElement).closest(".win-btn, button, input") || el.classList.contains("max") || innerWidth <= 760) return;
		const ws = workspace().getBoundingClientRect();
		const sx = e.clientX - el.offsetLeft, sy = e.clientY - el.offsetTop;
		title.setPointerCapture(e.pointerId);
		const move = (ev: PointerEvent) => {
			const x = Math.min(Math.max(ev.clientX - sx, -el.offsetWidth + 80), ws.width - 80);
			const y = Math.min(Math.max(ev.clientY - sy, 0), ws.height - 40);
			el.style.left = `${x}px`; el.style.top = `${y}px`;
		};
		const up = () => { title.removeEventListener("pointermove", move); title.removeEventListener("pointerup", up); };
		title.addEventListener("pointermove", move);
		title.addEventListener("pointerup", up);
	});

	// Resize from the bottom-right corner.
	const grip = el.querySelector<HTMLElement>(".win-resize")!;
	grip.addEventListener("pointerdown", (e) => {
		e.preventDefault();
		const sw = el.offsetWidth, sh = el.offsetHeight, sx = e.clientX, sy = e.clientY;
		grip.setPointerCapture(e.pointerId);
		let raf = 0;
		const move = (ev: PointerEvent) => {
			el.style.width = `${Math.max(300, sw + ev.clientX - sx)}px`;
			el.style.height = `${Math.max(180, sh + ev.clientY - sy)}px`;
			cancelAnimationFrame(raf); raf = requestAnimationFrame(() => opts.onResize?.());
		};
		const up = () => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); opts.onResize?.(); };
		grip.addEventListener("pointermove", move);
		grip.addEventListener("pointerup", up);
	});

	return win;
}

function focusTop() {
	let top: Win | undefined;
	for (const w of wins.values()) if (w.isOpen() && (!top || +w.el.style.zIndex > +top.el.style.zIndex)) top = w;
	top?.focus();
}

export const getWindow = (id: string) => wins.get(id);

/** The Dock: one tile per window (a click shows, raises, or minimizes it), then extra action tiles. */
export function renderDock(tiles: Array<{ id: string; label: string; icon: string; action?: () => void } | "sep">) {
	const dock = document.getElementById("dock")!;
	const pill = document.createElement("div");
	pill.className = "dock-pill";
	for (const t of tiles) {
		if (t === "sep") { pill.append(Object.assign(document.createElement("div"), { className: "dock-sep" })); continue; }
		const b = document.createElement("button");
		b.className = "dock-tile";
		b.dataset.win = t.id;
		b.setAttribute("aria-label", t.label);
		b.innerHTML = `${t.icon}<span class="label">${t.label}</span>`;
		b.addEventListener("click", () => t.action ? t.action() : wins.get(t.id)?.toggle());
		pill.append(b);
	}
	dock.replaceChildren(pill);
	const sync = () => pill.querySelectorAll<HTMLElement>(".dock-tile").forEach((b) => b.classList.toggle("open", !!wins.get(b.dataset.win!)?.isOpen()));
	onWindowsChange(sync);
	sync();
}
