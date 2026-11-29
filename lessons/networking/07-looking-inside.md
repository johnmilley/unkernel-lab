---
title: Looking inside connections
---
When something on a network doesn't work, you need to see what's actually happening: what was sent, what came back, which programs are listening, and how long it all took. These tools show you.

## Watch a whole conversation
`curl -v` (**v**erbose) shows everything: finding the address, connecting, the request it sends (lines starting with `>`), and the response headers it gets back (`<`).

    curl -v http://www.lab/

Find the request line, `> GET / HTTP/1.1`, and the status line, `< HTTP/1.1 200 OK`.

```check
output: ^> GET / HTTP/1\.1
output: ^< HTTP/1\.[01] 200
solution: curl -v http://www.lab/
```

## Who's listening?
Start a web server in a **second** tab:

    python3 -m http.server 9000

Then, in your first tab, list the ports that programs are **l**istening on, for **t**CP, with **n**umbers instead of names:

    netstat -tln

The `Local Address` column shows `0.0.0.0:9000`: something is listening on port 9000, on every address the machine has.

```check
output: :9000\s
solution: tab: 2
solution: python3 -m http.server 9000
solution: wait: 1500
solution: tab: 1
solution: netstat -tln
```

## Which program is it?
`-p` adds the **p**rogram behind each port. It needs root to see other users' programs:

    sudo netstat -tlnp

What's the name of the program listening on port 9000?

```check
answer: python3?
solution: sudo netstat -tlnp
```

## Time a request
`curl -w` prints facts about the request after it's done. `-o /dev/null` throws the body away and `-s` hides the progress bar:

    curl -s -o /dev/null -w '%{http_code} %{time_total}\n' http://api.lab/users

That's the status code, then the total time in seconds. Run it a few times: the times vary a little.

```check
output: ^200 [0-9]+\.[0-9]+
solution: curl -s -o /dev/null -w '%{http_code} %{time_total}\n' http://api.lab/users
```
