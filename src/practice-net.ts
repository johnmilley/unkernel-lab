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

const page = (title: string, body: string) => `<!doctype html>
<html><head><meta charset="utf-8"><title>${title}</title></head>
<body>
<h1>${title}</h1>
${body}
<p><a href="/">Home</a> | <a href="/about.html">About</a> | <a href="/files/">Files</a></p>
</body></html>
`;

function www(req: Request): Response {
	const p = new URL(req.url).pathname;
	const html = (s: string) => text(s, 200, "text/html; charset=utf-8");
	if (p === "/" || p === "/index.html") return html(page("Welcome to www.lab", "<p>This is a tiny practice website. It lives only inside the lab.</p>\n<p>The secret word on this page is <b>lighthouse</b>.</p>"));
	if (p === "/about.html") return html(page("About www.lab", "<p>www.lab is served by the Terminal Lab page itself, so it works without the real internet.</p>"));
	if (p === "/files" || p === "/files/") return html(page("Files", '<ul><li><a href="/files/hello.txt">hello.txt</a></li><li><a href="/files/numbers.csv">numbers.csv</a></li></ul>'));
	if (p === "/files/hello.txt") return text("Hello! You downloaded this file from www.lab.\n");
	if (p === "/files/numbers.csv") return text("name,number\nalpha,12\nbeta,7\ngamma,30\ndelta,1\n", 200, "text/csv");
	return text("404: there is no page at " + p + "\n", 404);
}

/** The routes, given how to answer packages.lab (the page fetches its own ./alpine/; the tester reads files). */
export function practiceRoutes(packages: FetchRoute): Record<string, FetchRoute> {
	return { "packages.lab": packages, "api.lab": api, "www.lab": www };
}

/** One-time guest setup (as root, idempotent): the package mirror, and the `edit` command. */
export function provisionScript(branch: string): string {
	return `set -e
printf 'http://packages.lab/alpine/${branch}/main\\nhttp://packages.lab/alpine/${branch}/community\\n' > /etc/apk/repositories
# Queue for apk's lock instead of failing: the page installs a course's packages
# while the student may already be typing (the shell auto-installs unknown commands).
grep -qx 'wait 300' /etc/apk/config 2>/dev/null || echo 'wait 300' >> /etc/apk/config
cat > /usr/local/bin/edit <<'EOF'
#!/bin/sh
# edit FILE: open FILE in the lab's Editor window.
if [ -z "$1" ]; then echo "usage: edit FILE" >&2; exit 1; fi
case "$1" in /*) f="$1" ;; *) f="$PWD/$1" ;; esac
if [ -d "$f" ]; then echo "edit: $1 is a directory" >&2; exit 1; fi
[ -e "$f" ] || : > "$f" || exit 1
if printf '%s\\n' "$f" | kwbox vsock connect ${EDIT_PORT} >/dev/null 2>&1; then
	echo "Opened $1 in the Editor window."
else
	echo "edit: the Editor window isn't available; try nano $1" >&2; exit 1
fi
EOF
chmod 755 /usr/local/bin/edit
`;
}

/** The vsock port the guest's `edit` command connects to. */
export const EDIT_PORT = 5000;
