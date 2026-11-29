// Terminal Lab: boots Alpine Linux (unkernel) in the page and walks students
// through courses (lessons/<course>/*.md) whose tasks are checked
// automatically against the real machine. Windows: Courses, Terminal (tabs),
// Lessons, Editor, Display (screen, keyboard, sound), Browser (guest web
// servers), Command reference, Progress.
import "./style.css";
import { marked } from "marked";
import { checkSupport, createKernel, fetchRoutes, resetDataDisk, type KernelHandle } from "unkernel";
import { buildCheckScript, buildInstallScript, buildSetupScript, hostChecksPass, loadCourses, needsAnswer, type Course, type Lesson, type Task } from "./lessons.ts";
import { createWindow, getWindow, renderDock, type Win } from "./wm.ts";
import { REFERENCE } from "./reference.ts";
import { Terminals } from "./terminals.ts";
import { Display } from "./display.ts";
import { Preview } from "./preview.ts";
import { Editor } from "./editor.ts";
import { practiceRoutes, provisionScript } from "./practice-net.ts";

// ---- courses and saved progress ------------------------------------------------------

const sources = import.meta.glob("../lessons/*/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const courses: Course[] = loadCourses(sources);
const allTasks = courses.flatMap((c) => c.lessons.flatMap((l) => l.tasks));

const DISK_NAME = "termlab";
const STORE_KEY = "termlab:v2";
interface Saved { course: string; lessonByCourse: Record<string, string>; passed: Record<string, number>; answers: Record<string, string>; name: string }
const saved: Saved = { course: courses[0].id, lessonByCourse: {}, passed: {}, answers: {}, name: "", ...JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") };
if (!courses.some((c) => c.id === saved.course)) saved.course = courses[0].id;
const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(saved));

const course = () => courses.find((c) => c.id === saved.course)!;
const lesson = (): Lesson => {
	const c = course();
	return c.lessons.find((l) => l.id === saved.lessonByCourse[c.id]) ?? c.lessons[0];
};
/** What a course installs, for people: no libraries, and docs as "manual pages". */
const installs = (c: Course) => {
	const names = c.packages.filter((p) => !/-dev$|-static$|-libs|-doc$|^mandoc$|^man-pages$|^less$/.test(p));
	if (c.packages.some((p) => /-doc$|^man-pages$|^mandoc$/.test(p))) names.push("manual pages");
	return names;
};
const doneIn = (tasks: Task[]) => tasks.filter((t) => saved.passed[t.id]).length;
const courseTasks = (c: Course) => c.lessons.flatMap((l) => l.tasks);

// ---- small UI helpers ------------------------------------------------------------------

function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Array<Node | string>): HTMLElementTagNameMap[K] {
	const el = document.createElement(tag);
	for (const [k, v] of Object.entries(props)) {
		if (k.startsWith("aria-") || k.startsWith("data-")) el.setAttribute(k, String(v));
		else (el as unknown as Record<string, unknown>)[k] = v;
	}
	el.append(...kids);
	return el;
}
const md = (src: string) => marked.parse(src, { async: false }) as string;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

const I = (d: string) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONS: Record<string, string> = {
	courses: I(`<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>`),
	terminal: I(`<path d="m5 8 4 4-4 4"/><path d="M12 17h7"/>`),
	lessons: I(`<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 1.5 1.5 0 0 0 5.5 22H20"/><path d="M9 8h7M9 12h5"/>`),
	editor: I(`<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>`),
	display: I(`<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>`),
	browser: I(`<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>`),
	reference: I(`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h2M7 12h2M7 16h2M12 8h5M12 12h5M12 16h5"/>`),
	progress: I(`<path d="M12 20V10M18 20V4M6 20v-4"/>`),
	wrench: I(`<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4Z"/>`),
	cpu: I(`<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>`),
	python: I(`<path d="M12 3c-4 0-4 1.5-4 3v2h4.5v1H6c-2 0-3 1.5-3 4s1 4 3 4h2v-2.5c0-1.5 1-2.5 2.5-2.5h4c1.5 0 2.5-1 2.5-2.5V6c0-1.5-1-3-5-3Z"/><path d="M12 21c4 0 4-1.5 4-3v-2h-4.5v-1H18c2 0 3-1.5 3-4"/><circle cx="10" cy="5.8" r=".6"/>`),
	node: I(`<path d="M12 2 3.5 7v10L12 22l8.5-5V7Z"/><path d="M12 22V12M3.5 7 12 12l8.5-5"/>`),
	network: I(`<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v4M12 11.5 6.5 17M12 11.5l5.5 5.5"/>`),
	palette: I(`<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.5-1.5-1.5-1.5-3 0-1 .8-2 2-2H17a4 4 0 0 0 4-4c0-4-4-7-9-7Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>`),
};
ICONS.basics = ICONS.terminal;
const small = (svg: string) => svg.replace(/width="20" height="20"/, `width="14" height="14"`);

const toastEl = h("div", { className: "toast", role: "status" });
document.body.append(toastEl);
let toastTimer = 0;
function toast(msg: string, ms = 3200) {
	toastEl.textContent = msg;
	toastEl.classList.add("show");
	clearTimeout(toastTimer);
	toastTimer = window.setTimeout(() => toastEl.classList.remove("show"), ms);
}

function confirmDialog(title: string, text: string, ok: string): Promise<boolean> {
	return new Promise((resolve) => {
		const yes = h("button", { className: "btn primary", textContent: ok });
		const no = h("button", { className: "btn", textContent: "Cancel" });
		const d = h("dialog", {}, h("h3", { textContent: title }), h("p", { textContent: text }), h("div", { className: "row" }, no, yes));
		document.body.append(d);
		const done = (v: boolean) => { d.close(); d.remove(); resolve(v); };
		yes.onclick = () => done(true);
		no.onclick = () => done(false);
		d.addEventListener("cancel", () => done(false));
		d.showModal();
		no.focus();
	});
}

// ---- theme: follows the system unless the student picks one --------------------------------------

const THEME_KEY = "termlab:theme";
const systemLight = matchMedia("(prefers-color-scheme: light)");
const isLight = () => (localStorage.getItem(THEME_KEY) ?? (systemLight.matches ? "light" : "dark")) === "light";
const SUN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`;
const MOON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`;
function applyTheme() {
	const light = isLight();
	document.documentElement.dataset.theme = light ? "light" : "dark";
	document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#f6f6f7" : "#0a0a0a");
	terms?.setTheme(light);
	const b = document.getElementById("theme-btn");
	if (b) { b.innerHTML = light ? MOON : SUN; b.title = light ? "Switch to dark mode" : "Switch to light mode"; }
}
systemLight.addEventListener("change", () => { if (!localStorage.getItem(THEME_KEY)) applyTheme(); });

// ---- top bar ------------------------------------------------------------------------------

const topbar = document.getElementById("topbar")!;
topbar.innerHTML = `
	<span class="brand"><svg width="16" height="16" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1b1b1b"/><path d="M8 11l6 5-6 5" stroke="#45d483" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 22h8" stroke="#ededed" stroke-width="3" stroke-linecap="round"/></svg>Terminal Lab</span>
	<span class="lesson"></span>
	<span class="spacer"></span>
	<span class="stat" title="Tasks completed in this course"><span class="meter"><i></i></span><span class="count"></span></span>
	<button class="tb-btn" id="theme-btn" aria-label="Light or dark mode"></button>
	<span class="stat" id="status"><span class="dot" data-state="booting"></span><span class="txt">Starting Linux…</span></span>`;
document.getElementById("theme-btn")!.onclick = () => { localStorage.setItem(THEME_KEY, isLight() ? "dark" : "light"); applyTheme(); };
function updateTopbar() {
	const c = course(), l = lesson();
	topbar.querySelector(".lesson")!.textContent = `${c.title} · ${c.lessons.indexOf(l) + 1}. ${l.title}`;
	const all = courseTasks(c), n = doneIn(all);
	topbar.querySelector<HTMLElement>(".meter > i")!.style.width = `${(100 * n) / Math.max(1, all.length)}%`;
	topbar.querySelector(".count")!.textContent = `${n} / ${all.length}`;
}
function setStatus(state: "booting" | "running" | "error", text: string, title = "") {
	const s = document.getElementById("status")!;
	s.querySelector<HTMLElement>(".dot")!.dataset.state = state;
	s.querySelector(".txt")!.textContent = text;
	s.title = title;
}

// ---- windows ---------------------------------------------------------------------------------

const ws = () => document.getElementById("workspace")!.getBoundingClientRect();
const split = () => (ws().width < 1100 ? 0.54 : 0.58);
const leftCol = () => { const r = ws(); return { x: 14, y: 12, w: Math.round(r.width * split()) - 21, h: r.height - 24 }; };
const rightCol = () => { const r = ws(); const x = Math.round(r.width * split()) + 7; return { x, y: 12, w: r.width - x - 14, h: r.height - 24 }; };
const centered = (w: number, hh: number, dx = 0) => () => { const r = ws(); w = Math.min(w, r.width - 40); hh = Math.min(hh, r.height - 40); return { x: Math.round((r.width - w) / 2) + dx, y: Math.round((r.height - hh) / 2), w, h: hh }; };

// Terminal (tabs in its title bar)
const terms = new Terminals();
const bootStage = h("div", { className: "stage", textContent: "Loading Linux…" });
const bootEl = h("div", { className: "boot" }, h("div", {}, h("div", { className: "spinner" }), bootStage));
terms.body.append(bootEl);
terms.setTheme(isLight());
applyTheme();
// On phones: the current task above the terminal, and keys a touch keyboard lacks below it.
const taskStrip = h("div", { className: "task-strip" });
const keybar = h("div", { className: "keybar", "aria-label": "Extra keys" });
const KEYS: Array<[string, string]> = [["Esc", "\x1b"], ["Tab", "\t"], ["Ctrl", ""], ["↑", "\x1b[A"], ["↓", "\x1b[B"], ["←", "\x1b[D"], ["→", "\x1b[C"], ["^C", "\x03"], ["|", "|"], ["~", "~"], ["/", "/"], ["-", "-"], [">", ">"], ["*", "*"]];
for (const [label, seq] of KEYS) {
	const b = h("button", { type: "button", textContent: label });
	// pointerdown + preventDefault: keep focus (and the on-screen keyboard) in the terminal.
	b.addEventListener("pointerdown", (e) => e.preventDefault());
	b.onclick = () => { if (label === "Ctrl") terms.setCtrl(!terms.ctrlArmed); else terms.sendKey(seq); terms.focus(); };
	if (label === "Ctrl") terms.onCtrlChange = (on) => b.classList.toggle("on", on);
	keybar.append(b);
}
const termCol = h("div", { className: "term-col" }, taskStrip, terms.body, keybar);
const termWin = createWindow({
	id: "terminal", title: "Terminal", icon: small(ICONS.terminal), body: termCol, titleContent: terms.strip,
	rect: leftCol, onResize: () => terms.fitActive(), onFocus: () => terms.focus(),
});
terms.first().term.write("\x1b[2mWelcome to Terminal Lab. This is a real Linux computer running in your browser.\x1b[0m\r\n\x1b[2mFollow the steps in the Lessons window. Type commands here and press Enter.\x1b[0m\r\n\r\n");

const mobile = () => innerWidth <= 760;
/** Put a tool window over the top of the left column and shrink the terminal under it, the first time it opens. */
const placed = new Set<string>();
function showTool(win: Win) {
	if (!placed.has(win.id) && !mobile()) {
		placed.add(win.id);
		const l = leftCol(), top = Math.round(l.h * 0.58);
		Object.assign(win.el.style, { left: `${l.x}px`, top: `${l.y}px`, width: `${l.w}px`, height: `${top - 8}px` });
		if (!termWin.el.classList.contains("max")) Object.assign(termWin.el.style, { left: `${l.x}px`, top: `${l.y + top}px`, width: `${l.w}px`, height: `${l.h - top}px` });
		terms.fitActive();
	}
	win.show();
}

// Lessons
const courseBtn = h("button", { className: "btn ghost course-btn", title: "All courses" });
const select = h("select", { "aria-label": "Lesson" });
const installNote = h("div", { className: "install", hidden: true });
const scroll = h("div", { className: "lessons-scroll" });
const prevBtn = h("button", { className: "btn ghost", textContent: "← Previous" });
const nextBtn = h("button", { className: "btn", textContent: "Next lesson →" });
const restartBtn = h("button", { className: "btn ghost", textContent: "Restart lesson", title: "Put this lesson's files back the way they started and clear its checkmarks" });
const lessonsBody = h("div", { className: "lessons" },
	h("div", { className: "lessons-head" }, courseBtn, select),
	installNote, scroll,
	h("div", { className: "lessons-foot" }, prevBtn, restartBtn, h("span", { className: "spacer" }), nextBtn));
const lessonsWin = createWindow({ id: "lessons", title: "Lessons", icon: small(ICONS.lessons), body: lessonsBody, rect: rightCol });
courseBtn.onclick = () => coursesWin.show();

// Editor, Display, Browser
const editor = new Editor();
const editorWin = createWindow({ id: "editor", title: "Editor", icon: small(ICONS.editor), body: editor.body, open: false, rect: leftCol });
editor.onOpen = () => showTool(editorWin);
editor.onTitle = (t) => editorWin.setTitle(t);
editor.onSave = () => scheduleCheck(300);

const display = new Display();
const displayWin = createWindow({ id: "display", title: "Display", icon: small(ICONS.display), body: display.body, open: false, rect: leftCol });
display.onOpen = () => { if (!displayWin.isOpen()) showTool(displayWin); };

// The practice internet: packages.lab is this site's own ./alpine/ mirror. The
// guest's network and the Browser window share these routes.
const routes = practiceRoutes((req) => fetch(new URL("." + new URL(req.url).pathname, document.baseURI), { method: req.method }));
const preview = new Preview();
preview.routes = routes;
const browserWin = createWindow({ id: "browser", title: "Browser", icon: small(ICONS.browser), body: preview.body, open: false, rect: leftCol });

// Courses
const coursesPane = h("div", { className: "pane courses" });
const coursesWin = createWindow({ id: "courses", title: "Courses", icon: small(ICONS.courses), body: coursesPane, open: false, rect: centered(860, 640) });
function renderCourses() {
	const grid = h("div", { className: "course-grid" });
	for (const c of courses) {
		const all = courseTasks(c), n = doneIn(all);
		const card = h("button", { className: `course-card${c.id === saved.course ? " current" : ""}` });
		card.innerHTML = `
			<span class="course-icon">${ICONS[c.icon] ?? ICONS.terminal}</span>
			<span class="course-title">${esc(c.title)}</span>
			<span class="course-meta">${esc(c.level)} · ${c.lessons.length} lessons${installs(c).length ? " · installs " + esc(installs(c).slice(0, 3).join(", ")) : ""}</span>
			<span class="course-desc">${esc(c.description)}</span>
			<span class="course-prog"><span class="meter"><i style="width:${(100 * n) / Math.max(1, all.length)}%"></i></span>${n} / ${all.length}</span>`;
		card.onclick = () => { coursesWin.hide(); lessonsWin.show(); void openCourse(c.id); };
		grid.append(card);
	}
	coursesPane.replaceChildren(
		h("h1", { textContent: "Courses" }),
		h("p", { className: "note", textContent: "Pick any course. Your files and progress in each one are kept. Courses install the programs they need the first time you open them." }),
		grid);
}

// Command reference
const refPane = h("div", { className: "pane" });
for (const [section, rows] of REFERENCE) {
	const table = h("table", { className: "ref" });
	for (const [cmd, what] of rows) table.append(h("tr", {}, h("td", { textContent: cmd }), h("td", { innerHTML: what })));
	refPane.append(h("h2", { textContent: section }), table);
}
createWindow({ id: "reference", title: "Command reference", icon: small(ICONS.reference), body: refPane, open: false, rect: centered(560, 620) });

// Progress
const progPane = h("div", { className: "pane" });
const nameInput = h("input", { className: "field", placeholder: "Your name", value: saved.name });
nameInput.oninput = () => { saved.name = nameInput.value; save(); };
const progList = h("div", {});
const copyBtn = h("button", { className: "btn", textContent: "Copy progress report" });
const resetBtn = h("button", { className: "btn danger", textContent: "Reset everything" });
const storageNote = h("p", { className: "note" });
progPane.append(
	h("h2", { textContent: "Student" }), nameInput, progList,
	h("div", { className: "row" }, copyBtn),
	h("h2", { textContent: "This computer" }), storageNote,
	h("div", { className: "row" }, resetBtn));
const progressWin = createWindow({ id: "progress", title: "Progress", icon: small(ICONS.progress), body: progPane, open: false, rect: centered(460, 660, 40) });
function renderProgress() {
	progList.replaceChildren(...courses.flatMap((c) => {
		const all = courseTasks(c);
		const head = h("h2", { textContent: `${c.title}  ·  ${doneIn(all)} / ${all.length}` });
		const ul = h("ul", { className: "prog-list" });
		c.lessons.forEach((l, i) => {
			const d = doneIn(l.tasks), done = d === l.tasks.length;
			const li = h("li", { className: done ? "done" : "" },
				h("span", { className: "t", textContent: `${i + 1}. ${l.title}` }),
				h("span", { className: "c", textContent: done ? "✓ done" : `${d} / ${l.tasks.length}` }));
			li.onclick = () => { void openCourse(c.id, l.id); lessonsWin.show(); };
			ul.append(li);
		});
		return [head, ul];
	}));
}
copyBtn.onclick = async () => {
	const lines = [
		"Terminal Lab progress report",
		`Student: ${saved.name || "(no name entered)"}`,
		`Date: ${new Date().toLocaleString()}`,
		`Total: ${doneIn(allTasks)} of ${allTasks.length} tasks`,
	];
	for (const c of courses) {
		const all = courseTasks(c);
		if (!doneIn(all)) continue;
		lines.push("", `${c.title}: ${doneIn(all)}/${all.length}`);
		c.lessons.forEach((l, i) => lines.push(`  ${doneIn(l.tasks) === l.tasks.length ? "[x]" : "[ ]"} ${i + 1}. ${l.title}: ${doneIn(l.tasks)}/${l.tasks.length}`));
	}
	await navigator.clipboard.writeText(lines.join("\n"));
	toast("Progress report copied. Paste it wherever your teacher asked.");
};
resetBtn.onclick = async () => {
	if (!(await confirmDialog("Reset everything?", "This erases all your files in the Linux computer and all your progress in every course. It can't be undone.", "Erase everything"))) return;
	try { await vm?.stop(); } catch { /* already stopped */ }
	await resetDataDisk({ name: DISK_NAME }).catch(() => {});
	localStorage.removeItem(STORE_KEY);
	location.reload();
};

renderDock([
	{ id: "courses", label: "Courses", icon: ICONS.courses },
	"sep",
	{ id: "terminal", label: "Terminal", icon: ICONS.terminal },
	{ id: "lessons", label: "Lessons", icon: ICONS.lessons },
	{ id: "editor", label: "Editor", icon: ICONS.editor, action: () => editorWin.isOpen() && editorWin.el.classList.contains("focused") ? editorWin.hide() : showTool(editorWin) },
	{ id: "display", label: "Display", icon: ICONS.display, action: () => displayWin.isOpen() && displayWin.el.classList.contains("focused") ? displayWin.hide() : showTool(displayWin) },
	{ id: "browser", label: "Browser", icon: ICONS.browser, action: () => browserWin.isOpen() && browserWin.el.classList.contains("focused") ? browserWin.hide() : showTool(browserWin) },
	"sep",
	{ id: "reference", label: "Command reference", icon: ICONS.reference },
	{ id: "progress", label: "Progress", icon: ICONS.progress },
]);

// ---- the lesson panel ---------------------------------------------------------------------------

function renderSelect() {
	const c = course(), cur = lesson();
	courseBtn.innerHTML = `${small(ICONS[c.icon] ?? ICONS.terminal)}<span>${esc(c.title)}</span>`;
	select.replaceChildren(...c.lessons.map((l, i) => {
		const d = doneIn(l.tasks), mark = d === l.tasks.length ? "✓ " : "";
		return h("option", { value: l.id, textContent: `${mark}${i + 1}. ${l.title}  (${d}/${l.tasks.length})`, selected: l.id === cur.id });
	}));
}

const taskEls = new Map<string, HTMLElement>();
let completeEl: HTMLElement = h("div");

function renderLesson() {
	const c = course(), l = lesson(), idx = c.lessons.indexOf(l);
	taskEls.clear();
	const list = h("ol", { className: "tasks" });
	l.tasks.forEach((t, i) => list.append(renderTask(t, i)));
	completeEl = h("div", { className: "complete", hidden: true });
	scroll.replaceChildren(
		h("div", { className: "lesson-kicker", textContent: `${c.title} · Lesson ${idx + 1} of ${c.lessons.length}` }),
		h("h1", { textContent: l.title }),
		h("div", { className: "prose", innerHTML: md(l.intro) }),
		list, completeEl);
	scroll.scrollTop = 0;
	prevBtn.disabled = idx === 0;
	nextBtn.disabled = idx === c.lessons.length - 1;
	refreshTasks(false);
}

function renderTask(t: Task, i: number): HTMLElement {
	const num = h("span", { className: "num", textContent: String(i + 1) });
	const content = h("div", {}, h("h3", { textContent: t.title }), h("div", { className: "prose", innerHTML: md(t.body) }));
	const actions = h("div", { className: "task-actions" });
	if (needsAnswer(t)) {
		const input = h("input", { type: "text", placeholder: "Your answer", value: saved.answers[t.id] ?? "", spellcheck: false, autocomplete: "off" });
		const msg = h("span", { className: "msg" });
		const form = h("form", { className: "answer" }, input, h("button", { className: "btn", type: "submit", textContent: "Check" }), msg);
		form.onsubmit = (e) => {
			e.preventDefault();
			const v = input.value.trim();
			if (!v) return;
			saved.answers[t.id] = v;
			save();
			const ok = hostChecksPass({ ...t, checks: t.checks.filter((c) => c.kind === "answer") }, { output: "", answer: v });
			form.classList.remove("wrong");
			if (!ok) { void form.offsetWidth; form.classList.add("wrong"); msg.textContent = "Not quite. Try again!"; return; }
			msg.textContent = "";
			void runChecks();
		};
		content.append(form);
	}
	if (t.hints.length) {
		let shown = 0;
		const btn = h("button", { className: "btn ghost", textContent: "💡 Hint" });
		btn.onclick = () => {
			content.insertBefore(h("div", { className: "hint", innerHTML: marked.parseInline(t.hints[shown++], { async: false }) as string }), actions);
			if (shown >= t.hints.length) btn.remove();
		};
		actions.append(btn);
	}
	if (actions.childElementCount) content.append(actions);
	const li = h("li", { className: "task" }, num, content);
	taskEls.set(t.id, li);
	return li;
}

/** Update checkmarks, the current task, and the lesson-complete card. */
function refreshTasks(animate = true) {
	const c = course(), l = lesson();
	let currentSet = false;
	for (const t of l.tasks) {
		const li = taskEls.get(t.id);
		if (!li) continue;
		const done = !!saved.passed[t.id];
		const num = li.querySelector<HTMLElement>(".num")!;
		if (done && !li.classList.contains("done") && animate) num.classList.add("pop");
		li.classList.toggle("done", done);
		num.textContent = done ? "✓" : String(l.tasks.indexOf(t) + 1);
		li.classList.toggle("current", !done && !currentSet);
		if (!done) currentSet = true;
	}
	const finished = doneIn(l.tasks) === l.tasks.length;
	updateTaskStrip();
	completeEl.hidden = !finished;
	if (finished) {
		const idx = c.lessons.indexOf(l), last = idx === c.lessons.length - 1;
		const btn = h("button", { className: "btn primary", textContent: last ? "Choose another course" : `Next: ${c.lessons[idx + 1].title} →` });
		btn.onclick = () => last ? coursesWin.show() : void openLesson(c.lessons[idx + 1].id);
		completeEl.replaceChildren(
			h("h3", { textContent: last ? `🎉 You finished ${c.title}!` : "✓ Lesson complete" }),
			h("p", { textContent: last ? "Nice work. Pick another course whenever you're ready." : "Great work. Ready for the next one?" }),
			btn);
	}
	renderSelect();
	updateTopbar();
	renderProgress();
	renderCourses();
}

function updateTaskStrip() {
	const l = lesson(), i = l.tasks.findIndex((t) => !saved.passed[t.id]);
	const done = i < 0;
	const btn = h("button", { className: "btn", textContent: "Lesson" });
	btn.onclick = () => lessonsWin.show();
	taskStrip.classList.toggle("done", done);
	taskStrip.replaceChildren(
		h("span", { className: "ts-num", textContent: done ? "✓" : String(i + 1) }),
		h("span", { className: "ts-text", innerHTML: done ? `<b>Lesson complete.</b> <small>${esc(l.title)}</small>` : `${esc(l.tasks[i].title)} <small>· task ${i + 1} of ${l.tasks.length}</small>` }),
		btn);
}

async function openLesson(id: string) {
	saved.lessonByCourse[saved.course] = id;
	save();
	terms.clearOutput();
	display.resetEvents();
	renderLesson();
	await prepareLesson(lesson());
	void runChecks();
}
async function openCourse(id: string, lessonId?: string) {
	saved.course = id;
	if (lessonId) saved.lessonByCourse[id] = lessonId;
	save();
	terms.clearOutput();
	display.resetEvents();
	renderLesson();
	await prepareCourse(course());
	await prepareLesson(lesson());
	void runChecks();
}
select.onchange = () => void openLesson(select.value);
prevBtn.onclick = () => { const c = course(), i = c.lessons.indexOf(lesson()); if (i > 0) void openLesson(c.lessons[i - 1].id); };
nextBtn.onclick = () => { const c = course(), i = c.lessons.indexOf(lesson()); if (i < c.lessons.length - 1) void openLesson(c.lessons[i + 1].id); };
restartBtn.onclick = async () => {
	const l = lesson();
	if (!(await confirmDialog("Restart this lesson?", "Its practice files go back to how they started, and its checkmarks are cleared. Your other work is kept.", "Restart"))) return;
	for (const t of l.tasks) { delete saved.passed[t.id]; delete saved.answers[t.id]; }
	save();
	await prepareLesson(l, true);
	renderLesson();
	toast("Lesson restarted");
};

// ---- the Linux machine ----------------------------------------------------------------------------

let vm: KernelHandle | undefined;
let busy = 0; // setup or installs running: checks wait

function bootProblem(title: string, html: string) {
	bootEl.replaceChildren(h("div", { className: "problem" }, h("h3", { textContent: title }), h("p", { innerHTML: html })));
	setStatus("error", "Not running");
}

/** Keep the persistent disk to one tab: a second tab runs from a memory copy instead. */
function diskLock(): Promise<"persistent" | "snapshot"> {
	if (!navigator.locks) return Promise.resolve("persistent");
	return new Promise((resolve) => {
		void navigator.locks.request("termlab-disk", { ifAvailable: true }, (lock) => {
			if (!lock) { resolve("snapshot"); return; }
			resolve("persistent");
			return new Promise(() => {}); // held until the page closes
		});
	});
}

/** Run guest housekeeping (installs, lesson setups) one at a time: two apk runs at once would collide. */
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
	const p = chain.then(fn, fn);
	chain = p.catch(() => {});
	return p;
}

/** Install the course's packages from the lab's mirror (once). */
const prepareCourse = (c: Course) => serial(() => installCourse(c));
async function installCourse(c: Course) {
	if (!vm || !c.packages.length) return;
	busy++;
	const shown = setTimeout(() => {
		installNote.hidden = false;
		installNote.innerHTML = `<span class="spinner-sm"></span> Installing what this course needs (${esc(installs(c).join(", "))}). This happens only once…`;
	}, 400);
	try {
		const r = await vm.exec("sh", ["-c", buildInstallScript(c)], { user: "root" });
		if (r.exitCode !== 0) {
			console.warn("install failed", r.stderr);
			installNote.hidden = false;
			installNote.textContent = `Couldn't install everything this course needs. Try reloading the page. (${r.stderr.trim().split("\n").pop()})`;
			return;
		}
		installNote.hidden = true;
	} finally {
		clearTimeout(shown);
		busy--;
	}
}

const prepareLesson = (l: Lesson, force = false) => serial(() => setupLesson(l, force));
async function setupLesson(l: Lesson, force: boolean) {
	if (!vm) return;
	busy++;
	try {
		const r = await vm.exec("sh", ["-c", buildSetupScript(l, force)]).catch((e) => ({ exitCode: -1, stderr: String(e) }));
		if (r.exitCode !== 0) console.warn(`setup of ${l.id} failed:`, r.stderr);
	} finally { busy--; }
}

let checking = false;
let checkTimer = 0;
function scheduleCheck(ms: number) { clearTimeout(checkTimer); checkTimer = window.setTimeout(() => void runChecks(), ms); }
terms.onCommand = () => scheduleCheck(700);

async function runChecks() {
	if (!vm || !terms.pid || checking || busy) return;
	const l = lesson();
	const todo = l.tasks.filter((t) => !saved.passed[t.id]);
	if (!todo.length) return;
	checking = true;
	try {
		const r = await vm.exec("sh", ["-c", buildCheckScript(todo)], { env: { LAB_PID: String(terms.pid) }, signal: AbortSignal.timeout(15000) });
		if (lesson().id !== l.id) return;
		const okLines = new Set(r.stdout.split("\n"));
		let newly = 0;
		for (const t of todo) {
			const host = { output: terms.output, answer: saved.answers[t.id], events: display.events, frame: display.lastFrame };
			if (okLines.has("ok " + t.id) && hostChecksPass(t, host)) { saved.passed[t.id] = Date.now(); newly++; }
		}
		if (newly) {
			save();
			refreshTasks();
			if (doneIn(l.tasks) === l.tasks.length) toast(`✓ Lesson complete: ${l.title}`);
		}
	} catch (e) {
		console.warn("check failed", e);
	} finally {
		checking = false;
	}
}
setInterval(() => { if (document.visibilityState === "visible") void runChecks(); }, 4000);

async function boot() {
	const support = await checkSupport();
	if (!support.ok) {
		bootProblem("This browser can't run the lab",
			"The lab needs a recent browser: <b>Chrome or Edge 137+</b>, <b>Firefox 153+</b>, or <b>Safari 27+</b>. Please update your browser or try another one.<br><br><small>" +
			support.problems.map(esc).join("<br>") + "</small>");
		return;
	}
	const mode = await diskLock();
	const base = document.baseURI;
	const distro = new URL("distros/alpine.erofs", base).href;
	const info = await fetch(new URL("distros/alpine.json", base)).then((r) => r.json()).catch(() => ({ image: "alpine-3.24" }));
	const branch = "v" + (/alpine-(\d+\.\d+)/.exec(info.image)?.[1] ?? "3.24");
	const net = fetchRoutes(undefined, routes);
	const stages: Record<string, string> = { memory: "Reserving memory…", instantiate: "Loading the kernel…", start: "Booting Linux…" };
	const start = (diskMode: "persistent" | "snapshot") => createKernel({
		distro, net,
		disks: [{ kind: "data", template: "bundled", name: DISK_NAME, mode: diskMode, size: 2 << 30 }],
		...display.kernelOptions(),
		onProgress: (p) => { bootStage.textContent = stages[p.stage] ?? bootStage.textContent; },
	});
	let persistent = mode === "persistent";
	try {
		try { vm = await start(mode); }
		catch (e) {
			if (mode !== "persistent") throw e;
			console.warn("persistent disk failed, using a memory copy", e);
			persistent = false;
			vm = await start("snapshot");
		}
	} catch (e) {
		bootProblem("Linux didn't start", `Try reloading the page. If it keeps happening, tell your teacher.<br><br><small>${esc(String(e))}</small>`);
		return;
	}
	void vm.exited.then((x) => {
		vm = undefined;
		setStatus("error", "Linux stopped", x.reason ?? "");
		terms.writeAll(`\r\n\x1b[31m[Linux stopped (${x.kind}). Reload the page to start it again.]\x1b[0m\r\n`);
	});
	terms.attach(vm);
	display.attach(vm);
	editor.attach(vm);
	void preview.attach(vm);

	bootStage.textContent = "Getting things ready…";
	const prov = await vm.exec("sh", ["-c", provisionScript(branch)], { user: "root" });
	if (prov.exitCode !== 0) console.warn("provision failed", prov.stderr);
	await terms.open();
	bootEl.classList.add("gone");
	terms.focus();

	storageNote.textContent = persistent
		? "Your files and progress are saved in this browser on this device. They stay until you reset them or clear your browser data."
		: "This tab is using a temporary copy, so files you make here won't be saved. (The lab is probably open in another tab.)";
	setStatus("running", persistent ? "Linux running · saved" : "Linux running · not saved", storageNote.textContent);
	if (!persistent) toast("The lab is open in another tab, so this tab's files won't be saved.", 6000);

	// Flush the guest's disk regularly and when the page is hidden, so work survives closing the tab.
	setInterval(() => void vm?.sync().catch(() => {}), 15000);
	document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void vm?.sync().catch(() => {}); });

	await prepareCourse(course());
	await prepareLesson(lesson());
	void runChecks();
}

// Phones: keep the layout inside the visible area when the on-screen keyboard opens.
const vv = window.visualViewport;
if (vv) {
	const app = document.getElementById("app")!;
	// Tallest the visible area has been at this width: with resizes-content (Android) innerHeight shrinks too.
	let fullH = 0, lastW = 0;
	const fitViewport = () => {
		if (vv.width !== lastW) { lastW = vv.width; fullH = 0; }
		fullH = Math.max(fullH, vv.height);
		const kb = vv.height < fullH * 0.78 && matchMedia("(pointer: coarse)").matches;
		document.body.classList.toggle("kb-open", kb);
		app.style.height = kb ? `${vv.height}px` : "";
		app.style.top = kb ? `${vv.offsetTop}px` : "";
		terms.fitActive();
	};
	vv.addEventListener("resize", fitViewport);
	vv.addEventListener("scroll", fitViewport);
	fitViewport();
}

renderLesson();
termWin.focus();
if (!localStorage.getItem(STORE_KEY)) coursesWin.show();
void boot();

// For debugging in the browser console.
(window as unknown as { lab: unknown }).lab = { get vm() { return vm; }, terms, display, editor, preview, courses, saved, getWindow, runChecks, progressWin };
