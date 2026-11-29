// Run shell commands in a fresh lab machine, with packages from the lab's mirror.
// For lesson authors: see exactly what a command prints in the guest.
//
//   deno run -A test/try.ts "strace cat /etc/hostname"
//   deno run -A test/try.ts --pkgs "python3 strace" "python3 -V" "strace -c true"
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createKernel, fetchRoutes } from "unkernel/node";
import { practiceRoutes, provisionScript } from "../src/practice-net.ts";

const root = new URL("..", import.meta.url).pathname;
const args: string[] = [...((globalThis as any).Deno?.args ?? process.argv.slice(2))];
let pkgs = "";
const i = args.indexOf("--pkgs");
if (i >= 0) pkgs = args.splice(i, 2)[1];
const info = JSON.parse(readFileSync(root + "public/distros/alpine.json", "utf8"));
const branch = "v" + /alpine-(\d+\.\d+)/.exec(info.image)![1];
const net = fetchRoutes(undefined, practiceRoutes(async (req) => {
	try { return new Response(await readFile(root + "public" + new URL(req.url).pathname)); } catch { return new Response("", { status: 404 }); }
}));
const vm = await createKernel({ distro: root + "public/distros/alpine.erofs", memoryMiB: 1024, net, display: { width: 640, height: 480 }, sound: true });
await vm.exec("sh", ["-c", provisionScript(branch)], { user: "root" });
if (pkgs) {
	const r = await vm.exec("apk", ["add", "-q", ...pkgs.split(/\s+/)], { user: "root" });
	if (r.exitCode) console.log(r.stderr);
}
for (const cmd of args) {
	const r = await vm.exec("sh", ["-c", cmd + " 2>&1"]);
	console.log(`$ ${cmd}   [exit ${r.exitCode}]\n${r.stdout}`);
}
await vm.exec("poweroff", [], { user: "root" }).catch(() => {});
(globalThis as any).Deno ? (globalThis as any).Deno.exit(0) : process.exit(0);
