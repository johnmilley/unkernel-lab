// Headless lesson tester: boots the real kernel with the same practice
// network, screen and sound devices as the page, and for every lesson runs
// its setup, types each task's `solution:` lines into real terminal sessions
// (as a student would), then runs the same checks the page runs. It also
// warns when a task passes before the student has done anything.
//
//   npm test                         every course
//   npm test -- python               one course
//   npm test -- python/03 os         lessons whose id starts with python/03, and the os course
//
// Needs a JS engine with JSPI: Deno 2.x (used here) or Node 24+.
import { readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createKernel, domCodeToLinux, fetchRoutes, type Pty } from "unkernel/node";
import { buildCheckScript, buildInstallScript, buildSetupScript, hostChecksPass, loadCourses, stripAnsi, type HostState, type Task } from "../src/lessons.ts";
import { MAN_PACKAGES, practiceRoutes, provisionScript } from "../src/practice-net.ts";

const root = new URL("..", import.meta.url).pathname;
const args: string[] = (globalThis as any).Deno?.args ?? process.argv.slice(2);
const files: Record<string, string> = {};
for (const dir of readdirSync(root + "lessons")) {
	for (const f of readdirSync(`${root}lessons/${dir}`)) if (f.endsWith(".md")) files[`lessons/${dir}/${f}`] = readFileSync(`${root}lessons/${dir}/${f}`, "utf8");
}
const want = (id: string) => !args.length || args.some((a) => id === a || id.startsWith(a.includes("/") ? a : a + "/"));
const courses = loadCourses(files).filter((c) => c.lessons.some((l) => want(l.id)));
// The man command installs MAN_PACKAGES, so the mirror must have them: they come in through the basics course.
const basicsPkgs = new Set(loadCourses(files).find((c) => c.id === "basics")?.packages);
const missingMan = MAN_PACKAGES.filter((p) => !basicsPkgs.has(p));
if (missingMan.length) throw new Error(`lessons/basics/course.md must list the manual page packages: ${missingMan.join(" ")}`);
const info = JSON.parse(readFileSync(root + "public/distros/alpine.json", "utf8"));
const branch = "v" + /alpine-(\d+\.\d+)/.exec(info.image)![1];

// The page's devices: practice network (packages from public/alpine), screen, sound.
const events = new Set<string>();
let frame: HostState["frame"] = null;
const net = fetchRoutes(undefined, practiceRoutes(async (req) => {
	try { return new Response(await readFile(root + "public" + new URL(req.url).pathname)); } catch { return new Response("not found", { status: 404 }); }
}));
const vm = await createKernel({
	distro: root + "public/distros/alpine.erofs", memoryMiB: 1024, net,
	display: { width: 640, height: 480 },
	onDisplay: (m) => { if (m) events.add("display"); },
	sound: { onChunk: () => { events.add("sound"); } },
});
setInterval(() => { const f = vm.frame(); if (f) frame = { width: f.width, height: f.height, data: new Uint8ClampedArray(f.data) }; }, 100);
const prov = await vm.exec("sh", ["-c", provisionScript(branch)], { user: "root" });
if (prov.exitCode !== 0) throw new Error("provision failed: " + prov.stderr);

// Terminal tabs, like the page's.
interface Tab { sh: Pty; out: string; last: number }
const tabs: Tab[] = [];
let active: Tab;
const dec = new TextDecoder();
let output = "";
async function openTab(): Promise<Tab> {
	const sh = await vm.spawn(undefined, [], { cols: 100, rows: 30 });
	const tab: Tab = { sh, out: "", last: Date.now() };
	sh.output.pipeTo(new WritableStream({ write(b) { const s = dec.decode(b, { stream: true }); tab.out += s; output += s; tab.last = Date.now(); } })).catch(() => {});
	tabs.push(tab);
	active = tab;
	await settle(5000);
	return tab;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Wait until the active shell shows a prompt again (or its output has been idle for a while). */
async function settle(maxIdle = 1500) {
	const start = Date.now();
	await sleep(150);
	for (;;) {
		const idle = Date.now() - active.last;
		const tail = stripAnsi(active.out).slice(-60);
		if (idle > 150 && (/⇒ \S*$/.test(tail) || /(>>>|\.\.\.|> ) ?$/.test(tail))) return;
		if (idle > maxIdle || Date.now() - start > 60000) return;
		await sleep(50);
	}
}
async function type(line: string) {
	let m: RegExpExecArray | null;
	if ((m = /^\^([A-Z@[\\\]^_?])$/.exec(line))) { await active.sh.write(String.fromCharCode(m[1] === "?" ? 127 : m[1].charCodeAt(0) - 64)); await settle(800); }
	else if ((m = /^type: ?(.*)$/.exec(line))) { await active.sh.write(m[1]); await sleep(300); }
	else if ((m = /^wait: ?(\d+)$/.exec(line))) await sleep(+m[1]);
	else if ((m = /^tab: ?(\d+)$/.exec(line))) { const i = +m[1] - 1; while (tabs.length <= i) await openTab(); active = tabs[i]; }
	else if ((m = /^key: ?(\w+)(?:\*(\d+))?$/.exec(line))) {
		// A key on the screen's keyboard (/dev/input/event0), as the Display window sends it.
		const code = domCodeToLinux(m[1]);
		if (!code) throw new Error(`unknown key ${m[1]}`);
		for (let w = 0; w < 100 && !vm.evdev?.keyboardOpen; w++) await sleep(50);
		for (let n = 0; n < Number(m[2] ?? 1); n++) {
			vm.evdev?.key(code, true); await sleep(40);
			vm.evdev?.key(code, false); await sleep(60);
		}
		events.add("key");
		await sleep(400);
	}
	else { await active.sh.write(line + "\r"); await settle(); }
}

await openTab();
let failures = 0, warnings = 0, total = 0;
const answerFor = (t: Task, out: string) => {
	const re = t.checks.find((c) => c.kind === "answer")!.value.trim();
	return new RegExp(`(?:^|\\W)(${re})(?:$|\\W)`, "im").exec(out)?.[1];
};

for (const c of courses) {
	console.log(`\n=== ${c.title} (${c.id})`);
	const t0 = Date.now();
	const inst = await vm.exec("sh", ["-c", buildInstallScript(c)], { user: "root" });
	if (inst.exitCode !== 0) { console.log(`✗ install failed: ${inst.stderr}`); failures++; continue; }
	if (c.packages.length) console.log(`  (installed ${c.packages.join(" ")} in ${Date.now() - t0} ms)`);
	for (const l of c.lessons.filter((l) => want(l.id))) {
		const setup = await vm.exec("sh", ["-c", buildSetupScript(l, true)]);
		if (setup.exitCode !== 0) { console.log(`✗ ${l.id}: setup failed (${setup.exitCode}): ${setup.stderr}`); failures++; continue; }
		active = tabs[0];
		for (const t of tabs.slice(1)) await t.sh.write("\x03exit\r");
		tabs.length = 1;
		await type("cd ~ && clear");
		events.clear();
		frame = null;
		console.log(`\n${l.id}  ${l.title}`);
		await vm.exec("sh", ["-c", ": > ~/.ash_history"]);
		const early = await vm.exec("sh", ["-c", buildCheckScript(l.tasks.filter((t) => t.checks.some((c) => ["run", "ran", "cwd"].includes(c.kind))))], { env: { LAB_PID: String(active.sh.pid) } });
		for (const line of early.stdout.split("\n").filter(Boolean)) { console.log(`  ! ${l.tasks.find((t) => "ok " + t.id === line)!.title}: passes before the student did anything`); warnings++; }
		for (const t of l.tasks) {
			total++;
			const mark = output.length;
			if (!t.solution.length) { console.log(`  ! ${t.title}: no solution to test`); warnings++; continue; }
			for (const line of t.solution) await type(line);
			await sleep(300);
			const out = stripAnsi(output.slice(mark));
			const r = await vm.exec("sh", ["-c", buildCheckScript([t])], { env: { LAB_PID: String(active.sh.pid) } });
			const guestOk = r.stdout.includes("ok " + t.id);
			let answer: string | undefined;
			if (t.checks.some((c) => c.kind === "answer")) {
				answer = answerFor(t, out);
				if (answer === undefined) { console.log(`  ! ${t.title}: answer not visible in output (check it by hand)`); warnings++; }
			}
			const checks = answer === undefined ? t.checks.filter((c) => c.kind !== "answer") : t.checks;
			const hostOk = hostChecksPass({ ...t, checks }, { output: out, answer, events, frame });
			if (guestOk && hostOk) console.log(`  ✓ ${t.title}`);
			else {
				failures++;
				console.log(`  ✗ ${t.title} (guest ${guestOk ? "ok" : "FAIL"}, host ${hostOk ? "ok" : "FAIL"}; events: ${[...events].join(",") || "none"})`);
				console.log("    --- terminal ---\n" + out.split("\n").slice(-14).map((s) => "    | " + s).join("\n"));
			}
		}
		// Leave any interactive program before the next lesson.
		for (const tab of tabs) await tab.sh.write("\x03");
	}
}

await vm.exec("poweroff", [], { user: "root" }).catch(() => {});
await Promise.race([vm.exited, sleep(3000)]);
console.log(`\n${failures ? "FAILED" : "PASSED"}: ${total} tasks, ${failures} failed, ${warnings} warnings`);
(globalThis as any).Deno ? (globalThis as any).Deno.exit(failures ? 1 : 0) : process.exit(failures ? 1 : 0);
