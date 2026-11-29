// The practice internet: the guest's network reaches only these made-up hosts,
// answered by the page itself (the SDK's fetchRoutes: plain HTTP GET/HEAD).
//
//   packages.lab   the lab's Alpine package mirror (so `apk add` works)
//   api.lab        a small JSON API for curl and jq practice
//   www.lab        a tiny website
//
// Pure TS (no DOM), so the headless lesson tester uses the same routes.
import type { FetchRoute } from "unkernel";

const json = (v: unknown, status = 200) => new Response(JSON.stringify(v, null, 2) + "\n", { status, headers: { "content-type": "application/json" } });
const text = (s: string, status = 200, type = "text/plain; charset=utf-8") => new Response(s, { status, headers: { "content-type": type } });

const USERS = [
	{ id: 1, name: "Sam Rivera", username: "sam", city: "Lisbon", favorite_color: "teal", score: 82 },
	{ id: 2, name: "Alex Chen", username: "alex", city: "Toronto", favorite_color: "orange", score: 95 },
	{ id: 3, name: "Robin Okafor", username: "robin", city: "Lagos", favorite_color: "purple", score: 77 },
	{ id: 4, name: "Jordan Lee", username: "jordan", city: "Seoul", favorite_color: "green", score: 88 },
	{ id: 5, name: "Kai Müller", username: "kai", city: "Berlin", favorite_color: "yellow", score: 91 },
];
const JOKES = [
	"Why do programmers prefer dark mode? Because light attracts bugs.",
	"There are 10 kinds of people: those who understand binary and those who don't.",
	"I would tell you a UDP joke, but you might not get it.",
	"A SQL query walks into a bar, goes up to two tables and asks: may I join you?",
	"Why did the developer go broke? Because they used up all their cache.",
];
const CONDITIONS = ["sunny", "cloudy", "rainy", "windy", "snowy", "foggy"];
const hash = (s: string) => [...s.toLowerCase()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const API_INDEX = `api.lab: a practice API. Try these with curl:

  GET /hello                 a greeting (plain text)
  GET /time                  the current time (JSON)
  GET /users                 a list of users (JSON)
  GET /users/ID              one user, for example /users/2
  GET /weather?city=NAME     made-up weather for any city
  GET /jokes/random          a random programming joke
  GET /jokes/N               joke number N (1-${JOKES.length})
  GET /echo                  shows the request you sent (method, headers, query)
  GET /status/CODE           answers with that HTTP status code
  GET /secret                needs the header  X-Api-Key: letmein
`;

function api(req: Request): Response {
	const url = new URL(req.url);
	const p = url.pathname.replace(/\/+$/, "") || "/";
	let m: RegExpExecArray | null;
	if (p === "/") return text(API_INDEX);
	if (p === "/hello") return text("Hello from api.lab!\n");
	if (p === "/time") { const d = new Date(); return json({ iso: d.toISOString(), unix: Math.floor(d.getTime() / 1000) }); }
	if (p === "/users") return json(USERS);
	if ((m = /^\/users\/(\d+)$/.exec(p))) { const u = USERS.find((x) => x.id === +m![1]); return u ? json(u) : json({ error: "no such user" }, 404); }
	if (p === "/weather") {
		const city = url.searchParams.get("city");
		if (!city) return json({ error: "add ?city=NAME to the URL" }, 400);
		const h = hash(city);
		return json({ city, condition: CONDITIONS[h % CONDITIONS.length], temperature_c: (h % 35) - 5, humidity: 30 + (h % 60) });
	}
	if (p === "/jokes/random") return json({ joke: JOKES[Math.floor(Math.random() * JOKES.length)] });
	if ((m = /^\/jokes\/(\d+)$/.exec(p))) { const j = JOKES[+m![1] - 1]; return j ? json({ id: +m![1], joke: j }) : json({ error: "no such joke" }, 404); }
	if (p === "/echo") return json({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), headers: Object.fromEntries(req.headers) });
	if ((m = /^\/status\/(\d{3})$/.exec(p))) { const code = +m![1]; return code >= 200 && code <= 599 ? text(`You asked for status ${code}.\n`, code) : text("Pick a code from 200 to 599.\n", 400); }
	if (p === "/secret") {
		return req.headers.get("x-api-key") === "letmein"
			? json({ secret: "The password to the treehouse is BANANA-42." })
			: json({ error: "unauthorized: send the header X-Api-Key: letmein" }, 401);
	}
	return json({ error: `nothing at ${p}. GET / lists what's here` }, 404);
}

const NAV = '<nav><a href="/">Home</a> <a href="/about.html">About</a> <a href="/library/">Library</a> <a href="/search">Search</a> <a href="/files/">Files</a></nav>';
const page = (title: string, body: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<link rel="stylesheet" href="/style.css"></head>
<body>
${NAV}
<main>
<h1>${title}</h1>
${body}
</main>
<footer>www.lab lives only inside Terminal Lab. <a href="/about.html">About</a></footer>
</body></html>
`;

const STYLE = `body { font: 16px/1.6 system-ui, sans-serif; margin: 0; color: #1d2433; background: #f6f7fb; }
nav { display: flex; gap: 18px; padding: 14px 24px; background: #1d2433; }
nav a { color: #fff; text-decoration: none; font-weight: 600; }
nav a:hover { text-decoration: underline; }
main { max-width: 680px; margin: 0 auto; padding: 8px 24px 32px; }
h1 { color: #2a4cb3; }
.card { background: #fff; border: 1px solid #dfe3ee; border-radius: 10px; padding: 12px 16px; margin: 12px 0; }
.card h3 { margin: 0 0 4px; }
form { display: flex; gap: 8px; margin: 12px 0; }
input[type=text], input[type=search] { flex: 1; padding: 8px 10px; font: inherit; border: 1px solid #c8cedd; border-radius: 8px; }
button { padding: 8px 14px; font: inherit; border: 0; border-radius: 8px; background: #2a4cb3; color: #fff; cursor: pointer; }
footer { max-width: 680px; margin: 0 auto; padding: 16px 24px 32px; color: #6b7387; font-size: 14px; }
img.hero { display: block; width: 100%; max-width: 420px; margin: 8px 0; border-radius: 12px; }
code { background: #e8ebf3; padding: 1px 5px; border-radius: 4px; }
`;

const LIGHTHOUSE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220">
<rect width="420" height="220" fill="#1d2a5b"/>
<circle cx="340" cy="50" r="22" fill="#ffe9a8"/>
<path d="M0 180 Q105 165 210 180 T420 180 V220 H0Z" fill="#2a4cb3"/>
<path d="M190 70 h40 l12 115 h-64z" fill="#f4f4f4"/><path d="M186 110 h48 v14 h-48z M181 150 h58 v14 h-58z" fill="#d6453d"/>
<rect x="194" y="50" width="32" height="22" fill="#ffd34d"/><path d="M188 50 l22 -18 l22 18z" fill="#d6453d"/>
<path d="M226 58 L420 20 V100Z" fill="#ffd34d" opacity="0.35"/>
</svg>`;

const BOOKS = [
	{ id: 1, title: "The Lighthouse Keeper", author: "M. Okoro", year: 1998, topic: "sea" },
	{ id: 2, title: "Pipes and Filters", author: "D. Ritchie-Hart", year: 1979, topic: "unix" },
	{ id: 3, title: "A Field Guide to Shells", author: "B. Bourne", year: 1977, topic: "unix" },
	{ id: 4, title: "Stars Over the Harbor", author: "L. Moreau", year: 2011, topic: "sea" },
	{ id: 5, title: "The Patient Packet", author: "V. Cerf-Lopez", year: 1983, topic: "networks" },
	{ id: 6, title: "Hello, World", author: "K. Kernighan", year: 1978, topic: "programming" },
];
const bookCard = (b: (typeof BOOKS)[number]) => `<div class="card"><h3><a href="/library/${b.id}.html">${b.title}</a></h3>${b.author}, ${b.year} · <i>${b.topic}</i></div>`;

function www(req: Request): Response {
	const url = new URL(req.url);
	const p = url.pathname;
	const html = (s: string, status = 200) => text(s, status, "text/html; charset=utf-8");
	let m: RegExpExecArray | null;
	if (p === "/" || p === "/index.html") return html(page("Welcome to www.lab", `<p>This is a tiny practice website. It lives only inside the lab.</p>
<img class="hero" src="/images/lighthouse.svg" alt="A lighthouse at night">
<p>The secret word on this page is <b>lighthouse</b>.</p>
<div class="card"><h3>Things to try</h3>Read the <a href="/library/">library</a>, <a href="/search?q=sea">search</a> it, or download a <a href="/files/">file</a>. In the terminal, <code>curl http://www.lab/</code> fetches this same page.</div>`));
	if (p === "/about.html") return html(page("About www.lab", "<p>www.lab is served by the Terminal Lab page itself, so it works without the real internet.</p><p>Its pages are plain HTML with one stylesheet, <a href=\"/style.css\">/style.css</a>, and one picture, <a href=\"/images/lighthouse.svg\">/images/lighthouse.svg</a>.</p>"));
	if (p === "/style.css") return text(STYLE, 200, "text/css");
	if (p === "/images/lighthouse.svg") return text(LIGHTHOUSE_SVG, 200, "image/svg+xml");
	if (p === "/library" || p === "/library/") return html(page("The library", BOOKS.map(bookCard).join("\n") + '<p>Also as JSON: <a href="/library.json">/library.json</a></p>'));
	if (p === "/library.json") return json(BOOKS);
	if ((m = /^\/library\/(\d+)\.html$/.exec(p))) {
		const b = BOOKS.find((x) => x.id === +m![1]);
		return b ? html(page(b.title, `<p>by <b>${b.author}</b>, ${b.year}.</p><p>Topic: ${b.topic}.</p><p><a href="/library/">← All books</a></p>`)) : html(page("Not found", "<p>No such book.</p>"), 404);
	}
	if (p === "/search") {
		const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
		const hits = q ? BOOKS.filter((b) => `${b.title} ${b.author} ${b.topic}`.toLowerCase().includes(q)) : [];
		const safe = q.replace(/[&<>"]/g, "");
		return html(page("Search the library", `<form action="/search" method="get"><input type="search" name="q" value="${safe}" placeholder="sea, unix, hello…"><button>Search</button></form>
${q ? `<p>${hits.length} result${hits.length === 1 ? "" : "s"} for <b>${safe}</b>. Look at the address bar: the form put your words in the URL, after <code>?q=</code>.</p>${hits.map(bookCard).join("\n")}` : "<p>Type a word and press Search.</p>"}`));
	}
	if (p === "/files" || p === "/files/") return html(page("Files", '<ul><li><a href="/files/hello.txt">hello.txt</a></li><li><a href="/files/numbers.csv">numbers.csv</a></li></ul>'));
	if (p === "/files/hello.txt") return text("Hello! You downloaded this file from www.lab.\n");
	if (p === "/files/numbers.csv") return text("name,number\nalpha,12\nbeta,7\ngamma,30\ndelta,1\n", 200, "text/csv");
	return text("404: there is no page at " + p + "\n", 404);
}

/** The routes, given how to answer packages.lab (the page fetches its own ./alpine/; the tester reads files). */
export function practiceRoutes(packages: FetchRoute): Record<string, FetchRoute> {
	return { "packages.lab": packages, "api.lab": api, "www.lab": www };
}

/** The manual pages every course gets (mirrored through the basics course's packages). */
export const MAN_PACKAGES = ["mandoc", "less", "less-doc", "coreutils-doc", "findutils-doc", "grep-doc", "sed-doc", "tar-doc", "gzip-doc", "diffutils-doc"];

// `man`: installs the manual pages the first time, and for BusyBox commands
// without a page of their own, shows their --help instead.
const MAN = String.raw`#!/bin/sh
# The lab's man: mandoc, plus the pages installed on first use.
if [ ! -x /usr/bin/man ] || [ ! -e /usr/share/man/man1/ls.1.gz ]; then
	echo "Installing the manual pages (only the first time)..." >&2
	sudo apk add -q --no-progress @MAN_PACKAGES@ >&2 || { echo "man: couldn't install the manual pages" >&2; exit 1; }
fi
case "$1" in ""|-*) exec /usr/bin/man "$@" ;; esac
/usr/bin/man -w "$@" >/dev/null 2>&1 && exec /usr/bin/man "$@"
for last; do :; done
path=$(command -v "$last" 2>/dev/null)
if [ -n "$path" ] && [ "$(readlink -f "$path")" = /bin/busybox ]; then
	{
		echo "There's no manual page for $last here. It's a BusyBox command;"
		echo "this is what '$last --help' says:"
		echo
		"$last" --help 2>&1
	} | ${"$"}{PAGER:-less}
	exit 0
fi
echo "No manual entry for $last" >&2
exit 16
`;

// Offer to install only commands the lab's mirror has; anything else is a plain
// "not found" (the guest's own handler would try all of Alpine and fail).
// Otherwise the same as /etc/profile.d/kw-apk.sh, which this overrides.
const CNF = String.raw`case $- in *i*)
command_not_found_handle() {
	local cmd=$1 n l line= rest h=/tmp/.kw-apk-history.$$
	if [ "${"$"}{KW_AUTO_APK:-1}" = 0 ] || ! grep -qxF -- "$cmd" /etc/lab-commands 2>/dev/null; then
		echo "sh: $cmd: not found" >&2
		return 127
	fi
	/etc/kw-apk-install "$cmd" || return 127
	history > "$h" 2>/dev/null
	while read -r n l; do line=$l; done < "$h"
	rm -f "$h"
	case $line in
	*';'*|*'&'*|*'|'*|*'<'*|*'>'*|*'` + "`" + String.raw`'*|*'$('*) ;;
	"$cmd"|"$cmd "*)
		rest=${"$"}{line#"$cmd"}
		eval "set -- $rest" && { "$cmd" "$@"; return; } ;;
	esac
	echo "$cmd: installed, run the command again" >&2
	return 127
}
;; esac
`;

// `edit FILE`: open FILE in the lab's Editor window (over vsock).
const EDIT = String.raw`#!/bin/sh
if [ -z "$1" ]; then echo "usage: edit FILE" >&2; exit 1; fi
case "$1" in /*) f="$1" ;; *) f="$PWD/$1" ;; esac
if [ -d "$f" ]; then echo "edit: $1 is a directory" >&2; exit 1; fi
[ -e "$f" ] || : > "$f" || exit 1
if printf '%s\n' "$f" | kwbox vsock connect @EDIT_PORT@ >/dev/null 2>&1; then
	echo "Opened $1 in the Editor window."
else
	echo "edit: the Editor window isn't available; try nano $1" >&2; exit 1
fi
`;

/** One-time guest setup (as root, idempotent, run at every boot): the package mirror, `edit`, `man`. */
export function provisionScript(branch: string): string {
	const mirror = `http://packages.lab/alpine/${branch}`;
	const file = (path: string, body: string, mode = "644") => `cat > ${path} <<'LAB_EOF'\n${body}LAB_EOF\nchmod ${mode} ${path}\n`;
	return `set -e
printf '${mirror}/main\\n${mirror}/community\\n' > /etc/apk/repositories
# Queue for apk's lock instead of failing: the page installs a course's packages
# while the student may already be typing (the shell auto-installs unknown commands).
grep -qx 'wait 300' /etc/apk/config 2>/dev/null || echo 'wait 300' >> /etc/apk/config
wget -qO /etc/lab-commands.new ${mirror}/commands.txt && mv /etc/lab-commands.new /etc/lab-commands || rm -f /etc/lab-commands.new
${file("/usr/local/bin/edit", EDIT.replace("@EDIT_PORT@", String(EDIT_PORT)), "755")}
${file("/usr/local/bin/man", MAN.replace("@MAN_PACKAGES@", MAN_PACKAGES.join(" ")), "755")}
${file("/etc/profile.d/kw-zz-lab.sh", CNF)}`;
}

/** The vsock port the guest's `edit` command connects to. */
export const EDIT_PORT = 5000;
