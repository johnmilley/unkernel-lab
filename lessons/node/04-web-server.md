---
title: A web server
---
Node is popular for building web servers. In this lesson you'll write one, run it, and visit it.

A server keeps running until you stop it, so you'll want **two terminals**: press the **+** in the Terminal window's title bar to open a second tab.

```setup
mkdir -p ~/node
```

## Write and start a server
Create `~/node/server.js`:

```js
const http = require("http");

const server = http.createServer((req, res) => {
  res.end("Hello from my server!\n");
});

server.listen(3000, () => console.log("Listening on port 3000"));
```

Start it with `node server.js`. It prints `Listening on port 3000` and keeps running. That's what servers do: they wait for requests.

```check
run: wget -qO- http://localhost:3000/ | grep -q 'Hello from my server'
solution: cd ~/node
solution: printf '%s\n' 'const http = require("http");' 'const server = http.createServer((req, res) => {' '  res.end("Hello from my server!\n");' '});' 'server.listen(3000, () => console.log("Listening on port 3000"));' > server.js
solution: node server.js
solution: wait: 2500
```

## Visit your server
Switch to your **second** terminal tab and ask your server for a page:

    wget -qO- http://localhost:3000/

You can also open the **Browser** window from the Dock and go to `localhost:3000/`.

```check
output: ^Hello from my server!$
solution: tab: 2
solution: wget -qO- http://localhost:3000/
```

## Answer with JSON
Servers behind web apps usually answer with JSON. Stop your server (go to its tab and press <kbd>Ctrl</kbd>+<kbd>C</kbd>), and change it so that the address `/api/time` answers with the current time as JSON. Everything else should still say hello:

```js
const http = require("http");

const server = http.createServer((req, res) => {
  if (req.url === "/api/time") {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ time: new Date().toISOString() }));
  } else {
    res.end("Hello from my server!\n");
  }
});

server.listen(3000, () => console.log("Listening on port 3000"));
```

Start it again, then visit `http://localhost:3000/api/time` from the other tab.

```check
run: wget -qO- http://localhost:3000/api/time | grep -q '"time"'
hint: After changing server.js you must stop the old server (Ctrl+C) and start it again.
solution: tab: 1
solution: ^C
solution: printf '%s\n' 'const http = require("http");' 'const server = http.createServer((req, res) => {' '  if (req.url === "/api/time") {' '    res.setHeader("Content-Type", "application/json");' '    res.end(JSON.stringify({ time: new Date().toISOString() }));' '  } else {' '    res.end("Hello from my server!\n");' '  }' '});' 'server.listen(3000, () => console.log("Listening on port 3000"));' > server.js
solution: node server.js
solution: wait: 2500
solution: tab: 2
solution: wget -qO- http://localhost:3000/api/time
```
