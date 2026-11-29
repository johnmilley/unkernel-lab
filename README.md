# Terminal Lab

A hands-on lab for learning the Linux terminal, programming, operating systems,
networking and graphics. Each student gets a **real Linux computer running in their
own browser**, powered by [unkernel](https://github.com/pithings/unkernel) (the Linux
kernel compiled to WebAssembly). Lessons sit next to the terminal, and each task is
checked automatically against the real machine.

| Course | Lessons | Tasks | What students do |
| --- | --- | --- | --- |
| Terminal basics | 15 | 73 | navigate, read, organize and search files, pipes, help and `man`, permissions, disk space, archives, the shell's settings |
| Power tools | 9 | 39 | nano and man, variables, shell scripts, cut/tr/sed/awk, jq, git, redirection, regular expressions, functions and case |
| Python | 8 | 31 | the REPL, scripts, input and decisions, files and loops, modules, lists and dicts, functions and exceptions, web APIs |
| Node.js | 7 | 24 | node, process.argv and fs, npm, a web server, array methods and modules, async and fetch, a command-line tool |
| Inside the operating system | 8 | 36 | processes, signals, /proc, system calls with strace, fork/exec in C, users and permissions, inodes and links, memory |
| Networking and servers | 7 | 29 | IP and DNS, HTTP with curl, a JSON API, sockets with nc, a website, your own API with POST, netstat and curl -v |
| Graphics and sound | 6 | 19 | the framebuffer, drawing pixels, reading the keyboard, making sound, animation, a reaction game |

Besides the terminal (with tabs), the lab has an **Editor** (students type `edit FILE`),
a **Display** (the guest's screen, keyboard and speakers), and a **Browser** for the lab's
network: the practice sites (`www.lab`, `api.lab`) and web servers students run inside their
Linux machine (`localhost:8000`), with working links, stylesheets, scripts and forms.

It works on phones and tablets too: windows fill the screen, the current task shows above
the terminal, and a row of extra keys (Tab, Ctrl, Esc, arrows, `|`, `~`) fills in what touch
keyboards lack. The Display window gets on-screen keys. There's a light and a dark theme;
the lab follows the device's setting until the student picks one (the sun/moon button).

- **Nothing to install for students.** They open a link. Linux boots in under a second.
- **No server to run.** The site is static files. All the computing happens on the student's device.
- **Safe.** Each student has their own sandboxed machine. It can't reach the real internet, only a built-in **practice internet** (`www.lab`, `api.lab`, and `packages.lab` for installing software). They can `rm -rf` anything, and "Reset everything" restores it.
- **Real manual pages.** `man ls` works (the pages install on first use); for BusyBox commands without a page, `man` shows their `--help`. Typing a command that isn't installed installs it automatically, if the lab's mirror has it.
- **Saves work.** Files and progress are kept in the browser (IndexedDB) between visits.
- **Easy to write lessons.** A lesson is one Markdown file.

Requires Chrome or Edge 137+, Firefox 153+, or Safari 27+ (desktop, Chromebook, Android or iOS).
Older browsers get a message asking them to update.

## Distributing it to students

Pick whichever fits your school:

| Option | Students get | You do |
| --- | --- | --- |
| **GitHub Pages** (recommended) | a link like `https://you.github.io/terminal-lab/` | push this repo to GitHub and enable Pages (below) |
| **Any web host** (Netlify, Cloudflare Pages, school server, nginx, Apache) | a link | upload the `dist/` folder |
| **Offline / classroom LAN** | a link like `http://192.168.1.20:8080/` | unzip `terminal-lab.zip` on one computer, run `node serve.mjs` |

The site is about 76 MB, mostly the Alpine package mirror. Students download only what
they use: the Linux system itself is about 10 MB, and each course's packages (Python
about 10 MB, Node about 25 MB) download the first time the course is opened.

### GitHub Pages
1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages → Source** and choose **GitHub Actions**.
3. Every push to `main` builds and publishes the lab (`.github/workflows/pages.yml`).

### A zip for offline classrooms
```sh
npm run package        # writes terminal-lab.zip (about 65 MB)
```
The zip has the built site, `serve.mjs` (a zero-dependency web server), and
instructions. On any computer with Node.js: unzip it, run `node serve.mjs`, and give
students the "On the network" address it prints.

> The web server must support HTTP Range requests (all real web servers do).
> `python -m http.server` does not, and opening `index.html` as a file won't work.
> On a plain `http://` address that isn't `localhost` (a classroom LAN), browsers turn
> off service workers, so the Browser window falls back to showing single pages
> without their images, stylesheets or working links. Everything else works.

## Developing

```sh
npm install
npm run dev            # http://localhost:5173 (downloads the Alpine image and packages on first run)
npm run build          # static site in dist/
npm test               # boots Linux headlessly and checks every lesson (needs Deno 2)
npm test -- python     # one course (or python/03 for one lesson)
npm run try -- --pkgs "python3 strace" "strace -c python3 -c 1"   # see what a command prints in the guest
```

Downloaded files aren't committed:

- `scripts/fetch-distro.mjs` gets the Alpine disk image (4 MB) that matches the
  installed `unkernel` version from its GitHub release, and checks its SHA-256.
  Keep `unkernel` pinned to an exact version: changing it can make students'
  saved disks incompatible.
- `scripts/fetch-packages.mjs` builds the package mirror in `public/alpine/`: the
  packages each course lists in its `course.md`, plus their dependencies. They are
  Alpine's own signed index and packages, unmodified, so `apk` in the guest checks
  them against the keys it already trusts. `node scripts/fetch-packages.mjs --list`
  shows what's in it.

## Writing courses and lessons

Each course is a folder in `lessons/` with a `course.md`:

```markdown
---
title: Python
order: 3                      # position in the Courses window
level: Beginner
icon: python                  # terminal wrench cpu python node network palette
packages: python3             # Alpine packages installed when the course first opens
features:
---
One paragraph describing the course, shown on its card.
```

Add a package to a course's `packages:` and run `npm run fetch` to mirror it.

Lessons are Markdown files in the course folder, shown in file-name order
(`01-hello.md`, `02-…`). Each `## ` heading starts a task.

````markdown
---
title: Moving around
---
Intro text. Normal **Markdown**. Indented code blocks show as commands:

    cd ~/lab

```setup
# Runs once, as the student, when the lesson first opens (and again on "Restart lesson").
mkdir -p ~/lab/city/park
```

## Go to the park
Explain the task here.

```check
cwd: ~/lab/city/park
hint: Use cd with a path.
solution: cd ~/lab/city/park
```
````

Each `check` block needs at least one rule. A task passes when **all** of its rules hold:

| Rule | Passes when |
| --- | --- |
| `ran: REGEX` | the student ran a command matching REGEX (a whole line of shell history, POSIX extended regex) |
| `output: REGEX` | the terminal printed a line matching REGEX (JavaScript regex, `^`/`$` match line ends) |
| `cwd: PATH` | the student's shell is currently in PATH (`~` allowed) |
| `run: SHELL` | the shell command exits 0 (runs as the student in `$HOME`; `$LAB_PID` is the student's shell) |
| `answer: REGEX` | the student types a matching answer in the lesson panel (whole answer, case-insensitive) |
| `event: NAME` | since the lesson opened, a program has opened the screen (`display`), played sound (`sound`), or received a key from the Display window (`key`) |
| `pixel: X Y #RRGGBB` | the screen shows that color at X, Y (give or take a little) |

`hint:` lines are revealed one at a time. `solution:` lines are what a student
would type. They aren't shown to students, but `npm test` types them into a real
terminal and confirms every check passes. It also warns when a check passes
*before* the student has done anything. Special solution lines:

| Line | Does |
| --- | --- |
| `^C`, `^X`, `^O` … | a control key, without Enter |
| `type: TEXT` | types TEXT without Enter (for nano, less, REPLs) |
| (empty) | just Enter |
| `wait: MS` | waits (for slow programs like npm) |
| `tab: N` | switches to terminal tab N, opening it if needed |
| `key: CODE*N` | presses a key on the Display's keyboard (`KeyA`, `ArrowUp`, `Escape`), N times |

The guest is Alpine Linux 3.24 with busybox `ash`. The student is `user` in
`/home/user`, with passwordless `sudo`. A course's packages come from the lab's
mirror, and `apk add` works for anything in it (`public/alpine/<branch>/commands.txt`
lists the commands it provides). The practice internet's sites are in
`src/practice-net.ts`: plain HTTP, GET and HEAD only from the guest (the guest's network
can't send request bodies to them); POST works against servers the students run themselves.

## How it fits together

| File | What |
| --- | --- |
| `src/main.ts` | boots the kernel (`unkernel` SDK), courses, installs, the check loop, the windows |
| `src/lessons.ts` | the course and lesson parser and the check scripts (shared with the tester) |
| `src/terminals.ts` | the Terminal window's tabs (xterm.js, one guest shell each) |
| `src/editor.ts` | the Editor window and the guest's `edit` command (over vsock) |
| `src/display.ts` | the Display window: `/dev/fb0`, keyboard (evdev), sound (`/dev/dsp`, ALSA) |
| `src/preview.ts`, `public/preview-sw.js` | the Browser window: practice sites and guest web servers, through a service worker |
| `src/practice-net.ts` | the practice internet (`packages.lab`, `api.lab`, `www.lab`) and guest setup (`edit`, `man`, the auto-installer) |
| `src/wm.ts` | the small window manager and Dock |
| `src/style.css` | the look, after [unkernel.dev](https://unkernel.dev) |
| `lessons/<course>/*.md` | the curriculum: 7 courses, 60 lessons, 251 tasks |
| `scripts/` | download the Alpine image and build the package mirror |
| `test/lessons.test.ts`, `test/try.ts` | the headless lesson tester, and a quick way to run commands in the guest |
| `serve.mjs` | the Range-capable static server for offline use |

Students' Linux runs entirely on their own device; the site never sees what they type.

## License

MIT for this project. unkernel is MIT (SDK) and GPL-2.0 (kernel); see its
[license notes](https://github.com/pithings/unkernel/blob/main/THIRD-PARTY.md).
