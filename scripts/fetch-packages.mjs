#!/usr/bin/env node
// Build the lab's Alpine package mirror: public/alpine/<branch>/{main,community}/aarch64/
//
// The guest has no internet. Instead, the page answers the guest's plain-HTTP
// requests to http://packages.lab/ from this mirror (src/net.ts), so students
// can run `apk add python3` like on any Alpine machine, for the packages that
// the courses list (lessons/*/course.md "packages:") and their dependencies.
//
// The APKINDEX files are Alpine's own, unmodified and signed, and the .apk files
// are Alpine's own, so apk in the guest verifies everything against the keys it
// already trusts. The mirror is a consistent snapshot: index and packages are
// fetched together, and a rerun with the same package list does nothing.
//
//   node scripts/fetch-packages.mjs            (update the mirror)
//   node scripts/fetch-packages.mjs --list     (print what would be mirrored, with sizes)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const ROOT = new URL("../", import.meta.url);
const CDN = "https://dl-cdn.alpinelinux.org/alpine";
const ARCH = "aarch64";
const REPOS = ["main", "community"];
const BASE_PKGS = ["alpine-baselayout", "alpine-baselayout-data", "alpine-keys", "alpine-release", "apk-tools", "busybox", "busybox-binsh",
	"ca-certificates-bundle", "doas", "doas-sudo-shim", "libapk", "libcrypto3", "libssl3", "musl", "musl-utils", "scanelf", "ssl_client", "zlib"];

const info = JSON.parse(readFileSync(new URL("public/distros/alpine.json", ROOT), "utf8"));
const branch = "v" + /alpine-(\d+\.\d+)/.exec(info.image)[1];
const out = new URL(`public/alpine/${branch}/`, ROOT);

// What the courses want.
const wanted = new Set();
for (const dir of readdirSync(new URL("lessons/", ROOT))) {
	const f = new URL(`lessons/${dir}/course.md`, ROOT);
	if (!existsSync(f)) continue;
	const m = /^packages:(.*)$/m.exec(readFileSync(f, "utf8"));
	for (const p of (m?.[1] ?? "").split(/[\s,]+/).filter(Boolean)) wanted.add(p);
}

// Read the live indexes.
async function get(url) {
	for (let i = 0; ; i++) {
		try {
			const r = await fetch(url);
			if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
			return new Uint8Array(await r.arrayBuffer());
		} catch (e) { if (i >= 3) throw e; await new Promise((r) => setTimeout(r, 1000 * (i + 1))); }
	}
}
function untarFile(tar, name) {
	for (let off = 0; off + 512 <= tar.length;) {
		const n = new TextDecoder().decode(tar.subarray(off, off + 100)).replace(/\0.*$/s, "");
		if (!n) break;
		const size = parseInt(new TextDecoder().decode(tar.subarray(off + 124, off + 136)).replace(/\0.*$/s, "").trim() || "0", 8);
		if (n === name) return new TextDecoder().decode(tar.subarray(off + 512, off + 512 + size));
		off += 512 + Math.ceil(size / 512) * 512;
	}
	throw new Error(`${name} not in archive`);
}
// An APKINDEX.tar.gz is several concatenated gzip streams (signature, then index).
function gunzipAll(buf) {
	return gunzipSync(buf); // Node's gunzip reads concatenated members
}

const pkgs = new Map(), provides = new Map(), indexBytes = {};
for (const repo of REPOS) {
	const raw = await get(`${CDN}/${branch}/${repo}/${ARCH}/APKINDEX.tar.gz`);
	indexBytes[repo] = raw;
	const text = untarFile(gunzipAll(raw), "APKINDEX");
	for (const block of text.split("\n\n")) {
		const p = { repo, D: [], p: [] };
		for (const line of block.split("\n")) {
			const k = line[0], v = line.slice(2);
			if (k === "D" || k === "p" || k === "i") p[k] = v.split(" ").filter(Boolean);
			else if (k && line[1] === ":") p[k] = v;
		}
		if (!p.P || pkgs.has(p.P)) continue;
		pkgs.set(p.P, p);
		for (const name of [p.P, ...p.p]) {
			const n = name.split(/[=<>~]/)[0];
			if (!provides.has(n)) provides.set(n, p.P);
		}
	}
}

// Resolve the dependency closure, minus what the image already has.
const base = new Set(BASE_PKGS);
const need = new Set();
const stack = [...wanted];
while (stack.length) {
	const dep = stack.pop();
	if (dep.startsWith("!")) continue;
	const name = provides.get(dep.split(/[=<>~]/)[0]);
	if (!name) { console.warn(`warning: nothing provides "${dep}"`); continue; }
	if (need.has(name) || base.has(name)) continue;
	need.add(name);
	stack.push(...pkgs.get(name).D);
}
// install_if: apk also adds a package whose `i:` conditions are all installed
// (python3-pycache-pyc0 with python3, for example), so mirror those too.
for (let grew = true; grew;) {
	grew = false;
	const have = (dep) => { const n = provides.get(dep.split(/[=<>~]/)[0]); return n && (need.has(n) || base.has(n)); };
	for (const p of pkgs.values()) {
		if (!p.i?.length || need.has(p.P) || base.has(p.P) || !p.i.every(have)) continue;
		need.add(p.P);
		stack.push(...p.D);
		while (stack.length) {
			const dep = stack.pop();
			if (dep.startsWith("!")) continue;
			const name = provides.get(dep.split(/[=<>~]/)[0]);
			if (!name || need.has(name) || base.has(name)) continue;
			need.add(name);
			stack.push(...pkgs.get(name).D);
		}
		grew = true;
	}
}
const list = [...need].sort().map((n) => pkgs.get(n));
const total = list.reduce((s, p) => s + Number(p.S), 0);

if (process.argv.includes("--list")) {
	for (const p of list) console.log(`${p.repo.padEnd(10)} ${p.P}-${p.V}  ${(Number(p.S) / 1024).toFixed(0)} KiB`);
	console.log(`${list.length} packages, ${(total / 1048576).toFixed(1)} MiB, for: ${[...wanted].join(" ")}`);
	process.exit(0);
}

// Download what's missing, drop what's stale.
let fetched = 0;
const keep = new Set();
const queue = list.slice();
async function worker() {
	for (let p; (p = queue.shift());) {
		const dir = new URL(`${p.repo}/${ARCH}/`, out);
		const file = `${p.P}-${p.V}.apk`;
		keep.add(`${p.repo}/${file}`);
		const dest = new URL(file, dir);
		if (existsSync(dest) && statSync(dest).size === Number(p.S)) continue;
		mkdirSync(dir, { recursive: true });
		const bytes = await get(`${CDN}/${branch}/${p.repo}/${ARCH}/${file}`);
		if (bytes.length !== Number(p.S)) throw new Error(`${file}: size ${bytes.length}, index says ${p.S}`);
		writeFileSync(dest, bytes);
		fetched++;
		process.stdout.write(`\r  ${fetched} downloaded…`);
	}
}
console.log(`mirror ${branch}: ${list.length} packages (${(total / 1048576).toFixed(1)} MiB) for: ${[...wanted].join(" ") || "(none)"}`);
await Promise.all(Array.from({ length: 8 }, worker));
if (fetched) process.stdout.write("\n");
for (const repo of REPOS) {
	const dir = new URL(`${repo}/${ARCH}/`, out);
	mkdirSync(dir, { recursive: true });
	writeFileSync(new URL("APKINDEX.tar.gz", dir), indexBytes[repo]);
	for (const f of readdirSync(dir)) if (f.endsWith(".apk") && !keep.has(`${repo}/${f}`)) rmSync(new URL(f, dir));
}
// The commands the mirror can install (apk's cmd: provides), for the guest's
// "command not found" handler: it offers to install only these.
const cmds = new Set(list.flatMap((p) => p.p.filter((x) => x.startsWith("cmd:")).map((x) => x.slice(4).split("=")[0])));
writeFileSync(new URL("commands.txt", out), [...cmds].sort().join("\n") + "\n");
writeFileSync(new URL("manifest.json", out), JSON.stringify({ branch, arch: ARCH, packages: [...wanted], files: [...keep].sort() }, null, 1) + "\n");
console.log(`mirror ready: ${fetched} new, ${list.length - fetched} already there`);
