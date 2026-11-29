#!/usr/bin/env node
// Download the Alpine disk image that matches the installed unkernel SDK (from
// that version's GitHub release) into public/distros/, checking its size and
// SHA-256 against the release's distros.json. Runs before dev and build; does
// nothing when the right image is already there.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { version } = require("unkernel/package.json");
const base = `https://github.com/pithings/unkernel/releases/download/v${version}`;
const dir = new URL("../public/distros/", import.meta.url);
const file = new URL("alpine.erofs", dir);
const stamp = new URL("alpine.version", dir);
const info = new URL("alpine.json", dir);

const sha256 = (b) => createHash("sha256").update(b).digest("hex");
const get = async (url) => {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
	return new Uint8Array(await r.arrayBuffer());
};

const index = JSON.parse(new TextDecoder().decode(await get(`${base}/distros.json`)));
const entry = index.distros.find((d) => d.name === "alpine");
if (existsSync(file) && existsSync(stamp) && readFileSync(stamp, "utf8").trim() === entry.sha256 && sha256(readFileSync(file)) === entry.sha256) {
	console.log(`alpine.erofs is up to date (unkernel ${version})`);
	writeFileSync(info, JSON.stringify({ unkernel: version, ...entry }, null, 2) + "\n");
	process.exit(0);
}
console.log(`downloading alpine.erofs for unkernel ${version} (${(entry.size / 1048576).toFixed(1)} MB)…`);
const bytes = await get(`${base}/${entry.file}`);
if (bytes.length !== entry.size || sha256(bytes) !== entry.sha256) throw new Error("alpine.erofs: size or SHA-256 does not match distros.json");
mkdirSync(dir, { recursive: true });
writeFileSync(file, bytes);
writeFileSync(stamp, entry.sha256 + "\n");
writeFileSync(info, JSON.stringify({ unkernel: version, ...entry }, null, 2) + "\n");
console.log("alpine.erofs: ok");
