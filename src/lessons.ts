// Lesson format, parser and check-script builder. Pure TS: used by the page
// (src/main.ts) and by the headless lesson tester (test/lessons.test.ts).
//
// A lesson is a Markdown file in lessons/ named NN-slug.md:
//
//   ---
//   title: Moving around
//   ---
//   Intro text (Markdown).
//
//   ```setup
//   # shell script, run once as the student (in $HOME) when the lesson opens
//   mkdir -p ~/lab
//   ```
//
//   ## Go into the lab folder          <- each "## " heading is a task
//   Task text (Markdown).
//
//   ```check
//   cwd: ~/lab                         <- what makes the task pass (all must)
//   hint: Use cd.                      <- shown on request
//   solution: cd ~/lab                 <- for the tester (several lines OK)
//   ```
//
// Check kinds:
//   ran: REGEX      the student has run a command matching REGEX (whole line of ~/.ash_history, ERE)
//   output: REGEX   the terminal has printed a line matching REGEX (JS regex, multiline)
//   cwd: PATH       the student's shell is in PATH (~ allowed)
//   run: SHELL      SHELL exits 0 (runs as the student in $HOME; $LAB_PID is the student's shell)
//   answer: REGEX   the student types an answer matching REGEX (case-insensitive, trimmed) in the lesson panel
//   event: NAME     something happened on the host since the lesson opened: display (a program opened
//                   the screen), sound (a program played sound), key (a key went to a screen program)
//   pixel: X Y #RRGGBB  the screen's latest frame has that color at X,Y (within a small tolerance)
//
// Solution lines are typed into the terminal followed by Enter, except:
//   ^X              a control key (Ctrl+X), no Enter      type: TEXT    TEXT without Enter
//   (empty)         just Enter                            wait: MS      pause (for slow programs)
//   tab: N          switch to terminal tab N (opened if needed)
//   key: CODE[*N]   press a key on the screen's keyboard (a DOM code: KeyA, ArrowUp, Escape), N times

export type CheckKind = "ran" | "output" | "cwd" | "run" | "answer" | "event" | "pixel";
export interface Check { kind: CheckKind; value: string }
export interface Task {
	id: string;
	title: string;
	body: string;
	checks: Check[];
	hints: string[];
	solution: string[];
}
export interface Lesson {
	id: string;
	title: string;
	intro: string;
	setup: string;
	tasks: Task[];
}

const KINDS = new Set<CheckKind>(["ran", "output", "cwd", "run", "answer", "event", "pixel"]);

/** What the host knows when it evaluates host-side checks. */
export interface HostState {
	output: string;
	answer?: string;
	events?: Set<string>;
	/** The screen's latest frame (RGBA). */
	frame?: { width: number; height: number; data: Uint8ClampedArray | Uint8Array } | null;
}

export function parseLesson(id: string, src: string): Lesson {
	src = src.replace(/\r\n/g, "\n");
	let title = id;
	const fm = /^---\n([\s\S]*?)\n---\n/.exec(src);
	if (fm) {
		for (const line of fm[1].split("\n")) {
			const m = /^(\w+):\s*(.*)$/.exec(line);
			if (m && m[1] === "title") title = m[2].trim().replace(/^"(.*)"$/, "$1");
		}
		src = src.slice(fm[0].length);
	}
	let setup = "";
	src = src.replace(/^```setup\n([\s\S]*?)^```\n?/m, (_, s: string) => { setup = s; return ""; });

	const parts = src.split(/^## /m);
	const intro = parts.shift()!.trim();
	const tasks = parts.map((part, i): Task => {
		const nl = part.indexOf("\n");
		const heading = (nl < 0 ? part : part.slice(0, nl)).trim();
		let body = nl < 0 ? "" : part.slice(nl + 1);
		const checks: Check[] = [];
		const hints: string[] = [];
		const solution: string[] = [];
		body = body.replace(/^```check\n([\s\S]*?)^```\n?/m, (_, block: string) => {
			for (const line of block.split("\n")) {
				const m = /^(\w+):\s?(.*)$/.exec(line);
				if (!m) continue;
				const [, key, value] = m;
				if (key === "hint") hints.push(value);
				else if (key === "solution") solution.push(value);
				else if (KINDS.has(key as CheckKind)) checks.push({ kind: key as CheckKind, value });
				else throw new Error(`${id}: task "${heading}": unknown check key "${key}"`);
			}
			return "";
		});
		if (!checks.length) throw new Error(`${id}: task "${heading}" has no check`);
		return { id: `${id}/${i + 1}`, title: heading, body: body.trim(), checks, hints, solution };
	});
	return { id, title, intro, setup, tasks };
}

const sq = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** The guest-side part of a check as a shell condition, or null for host-side checks. */
function guestCondition(c: Check): string | null {
	switch (c.kind) {
		case "ran": return `grep -Eqx -- ${sq(c.value.trim())} "$HOME/.ash_history"`;
		case "cwd": return `[ "$(cd ${c.value.trim()} 2>/dev/null && pwd -P)" = "$(readlink /proc/$LAB_PID/cwd)" ]`;
		case "run": return `( ${c.value} )`;
		default: return null;
	}
}

/**
 * One shell script that evaluates every guest-side check of the given tasks and
 * prints "ok <taskId>" for each task whose guest checks all pass (tasks without
 * guest checks are printed too, so the host can AND its own checks).
 */
export function buildCheckScript(tasks: Task[]): string {
	const lines = ["exec 2>/dev/null"];
	for (const t of tasks) {
		const conds = t.checks.map(guestCondition).filter((c): c is string => c !== null);
		const cond = conds.length ? conds.join(" && ") : "true";
		lines.push(`if ${cond} >/dev/null; then echo ${sq("ok " + t.id)}; fi`);
	}
	return lines.join("\n") + "\n";
}

/** Host-side checks: terminal output, typed answers, host events, screen pixels. */
export function hostChecksPass(t: Task, s: HostState): boolean {
	for (const c of t.checks) {
		const v = c.value.trim();
		if (c.kind === "output" && !new RegExp(v, "m").test(s.output)) return false;
		if (c.kind === "answer" && !(s.answer !== undefined && new RegExp(`^(?:${v})$`, "i").test(s.answer.trim()))) return false;
		if (c.kind === "event" && !s.events?.has(v)) return false;
		if (c.kind === "pixel" && !pixelMatches(v, s.frame)) return false;
	}
	return true;
}

function pixelMatches(spec: string, frame: HostState["frame"]): boolean {
	const m = /^(\d+)\s+(\d+)\s+#?([0-9a-f]{6})$/i.exec(spec);
	if (!m || !frame) return false;
	const x = +m[1], y = +m[2];
	if (x >= frame.width || y >= frame.height) return false;
	const i = (y * frame.width + x) * 4;
	const want = [0, 2, 4].map((k) => parseInt(m[3].slice(k, k + 2), 16));
	return want.every((w, k) => Math.abs(frame.data[i + k] - w) <= 24);
}

export const needsAnswer = (t: Task) => t.checks.some((c) => c.kind === "answer");

/** The setup script, wrapped so it runs once per lesson (a marker in ~/.lab). force: run it again. */
export function buildSetupScript(l: Lesson, force = false): string {
	const marker = `"$HOME/.lab/setup-${l.id.replace(/\//g, "__")}"`;
	return [
		"set -e", "cd \"$HOME\"", "mkdir -p \"$HOME/.lab\"",
		force ? `rm -f ${marker}` : "",
		`[ -e ${marker} ] && exit 0`,
		l.setup,
		`touch ${marker}`,
	].join("\n") + "\n";
}

/**
 * Terminal output as plain text: ANSI escape sequences removed, and carriage
 * returns applied the way a terminal shows them (a spinner or progress bar
 * that redraws its line leaves only what ends up visible).
 */
export function stripAnsi(s: string): string {
	return s
		.replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, "")
		.replace(/\x1b\[[0-9;?]*G/g, "\r") // cursor to column N: like a carriage return
		.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, "")
		.replace(/\x1b[()][0-9A-Za-z]/g, "")
		.replace(/\x1b[=>78]/g, "")
		.replace(/\r+\n/g, "\n")
		.replace(/[^\n]*\r/g, "");
}

export interface Course {
	id: string;
	title: string;
	order: number;
	level: string;
	icon: string;
	description: string;
	/** Alpine packages the course installs (from the lab's mirror) before its first lesson. */
	packages: string[];
	/** Host features the course uses: display, sound, net, preview. */
	features: string[];
	lessons: Lesson[];
}

/** Parse lessons/<id>/course.md, given the course's lessons. */
export function parseCourse(id: string, src: string, lessons: Lesson[]): Course {
	src = src.replace(/\r\n/g, "\n");
	const meta: Record<string, string> = {};
	const fm = /^---\n([\s\S]*?)\n---\n?/.exec(src);
	if (fm) {
		for (const line of fm[1].split("\n")) {
			const m = /^(\w+):\s*(.*)$/.exec(line);
			if (m) meta[m[1]] = m[2].trim().replace(/^"(.*)"$/, "$1");
		}
		src = src.slice(fm[0].length);
	}
	const list = (v?: string) => (v ?? "").split(/[\s,]+/).filter(Boolean);
	return {
		id, lessons,
		title: meta.title ?? id,
		order: Number(meta.order ?? 99),
		level: meta.level ?? "",
		icon: meta.icon ?? "terminal",
		description: src.trim(),
		packages: list(meta.packages),
		features: list(meta.features),
	};
}

/** Load every course from a map of "lessons/<course>/<file>.md" paths to their text. */
export function loadCourses(files: Record<string, string>): Course[] {
	const byCourse = new Map<string, { meta?: string; lessons: Array<[string, string]> }>();
	for (const [path, text] of Object.entries(files)) {
		const m = /lessons\/([^/]+)\/([^/]+)\.md$/.exec(path);
		if (!m) continue;
		const entry = byCourse.get(m[1]) ?? { lessons: [] };
		byCourse.set(m[1], entry);
		if (m[2] === "course") entry.meta = text;
		else entry.lessons.push([m[2], text]);
	}
	const courses: Course[] = [];
	for (const [id, e] of byCourse) {
		const lessons = e.lessons.sort(([a], [b]) => a.localeCompare(b)).map(([f, text]) => parseLesson(`${id}/${f}`, text));
		courses.push(parseCourse(id, e.meta ?? "", lessons));
	}
	return courses.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** The script (run as root) that installs a course's packages from the lab's mirror, if any are missing. */
export function buildInstallScript(c: Course): string {
	if (!c.packages.length) return "true\n";
	const pk = c.packages.join(" ");
	return `apk info -e ${pk} >/dev/null 2>&1 && [ "$(apk info -e ${pk} | wc -l)" -eq ${c.packages.length} ] && exit 0\napk add -q --no-progress --wait 600 ${pk}\n`;
}
