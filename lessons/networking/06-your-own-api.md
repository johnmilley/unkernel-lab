---
title: Your own API
---
`python3 -m http.server` can only hand out files. A real web app runs **code** for each request: it reads what the client sent, decides what to do, and builds an answer. In this lesson you'll run a small notes API that remembers what you send it with **POST**.

`~/api/server.py` is ready for you. Read it with `cat` (or `edit`) before you start: each `do_GET` and `do_POST` call handles one request.

```setup
mkdir -p ~/api
cat > ~/api/server.py <<'P'
# A tiny notes API: GET /notes lists them, POST /notes adds one.
import html, json
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs

notes = []

class Handler(BaseHTTPRequestHandler):
    def send(self, status, body, kind="application/json"):
        if kind == "application/json":
            body = json.dumps(body, indent=2) + "\n"
        data = body.encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/notes":
            self.send(200, notes)
        elif self.path == "/":
            items = "".join(f"<li>{html.escape(n)}</li>" for n in notes)
            self.send(200, f"""<!doctype html><title>Notes</title>
<h1>Notes</h1><ul>{items}</ul>
<form method="post" action="/notes"><input name="note" placeholder="A new note"> <button>Add</button></form>""", "text/html")
        else:
            self.send(404, {"error": "nothing at " + self.path})

    def do_POST(self):
        if self.path != "/notes":
            return self.send(404, {"error": "nothing at " + self.path})
        length = int(self.headers.get("Content-Length", 0))
        text = self.rfile.read(length).decode()
        form = parse_qs(text)
        if "note" in form:                                  # sent by the HTML form: note=...
            notes.append(form["note"][0])
            self.send_response(303)                         # go back to the page
            self.send_header("Location", "/")
            self.end_headers()
            return
        notes.append(text)
        self.send(201, {"saved": text, "count": len(notes)})

print("Notes API on port 8080. Ctrl+C stops it.")
HTTPServer(("", 8080), Handler).serve_forever()
P
```

## Start the API
In a **second** terminal tab (click **+**), start the server:

    cd ~/api
    python3 server.py

```check
run: wget -qO- http://localhost:8080/notes | grep -q '\['
solution: tab: 2
solution: cd ~/api
solution: python3 server.py
solution: wait: 2000
```

## Ask for the notes
Back in your **first** tab, ask for the list. It's empty for now: `[]` is an empty JSON list.

    curl localhost:8080/notes

```check
ran: curl .*localhost:8080/notes.*
solution: tab: 1
solution: curl localhost:8080/notes
```

## Send a note with POST
**GET** asks for something; **POST** sends something. `curl -d` sends data, and switches to POST by itself:

    curl -d 'buy milk' localhost:8080/notes
    curl -d 'feed the cat' localhost:8080/notes
    curl localhost:8080/notes

The server answers with status **201 Created**. Look at the server's tab: it logged each request.

```check
run: wget -qO- http://localhost:8080/notes | grep -q 'buy milk'
solution: curl -d 'buy milk' localhost:8080/notes
solution: curl -d 'feed the cat' localhost:8080/notes
solution: curl localhost:8080/notes
```

## Ask for something that isn't there
A good API says clearly when something's wrong. Look at the status line with `-i`:

    curl -i localhost:8080/shopping

```check
output: ^HTTP/1\.[01] 404
solution: curl -i localhost:8080/shopping
```

## Use it from a web page
Open the **Browser** window and go to `localhost:8080`. The page lists your notes and has a form. Type a note and press **Add**: the browser sends a POST, just like `curl -d` did, and the server sends it back to the list.

You'll have at least three notes afterwards. Check with `curl localhost:8080/notes`.

```check
run: [ "$(wget -qO- http://localhost:8080/notes | grep -c '^  "')" -ge 3 ]
hint: The form sends the note as note=..., which the server decodes with parse_qs. Find it in server.py.
solution: curl -d 'note=from+the+form' localhost:8080/notes
solution: curl localhost:8080/notes
```
