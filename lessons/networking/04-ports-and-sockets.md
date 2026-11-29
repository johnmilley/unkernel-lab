---
title: Ports and connections
---
One machine can run many servers at once. Each one listens on a different **port**, a number from 1 to 65535. Web servers usually use port 80; your own servers can pick numbers like 8000 or 9000.

In this lesson you'll make two programs talk over a network connection. You need **two terminal tabs**: press **+** in the Terminal window's title bar.

## Listen on a port
In your **second** tab, start `nc` (netcat) **l**istening on **p**ort 9000:

    nc -l -p 9000

It waits quietly for someone to connect. Leave it running.

```check
run: netstat -tln | grep -q ':9000 '
solution: tab: 2
solution: nc -l -p 9000
```

## Connect to it
In your **first** tab, connect to that port on this same machine:

    nc localhost 9000

```check
run: netstat -tn | grep ':9000 ' | grep -q ESTABLISHED
solution: tab: 1
solution: nc localhost 9000
```

## Send a message
Type `hello over the network` in the first tab and press Enter. Switch to the second tab: the message arrived! Type a reply there and it appears in the first tab. You've built a tiny chat.

Press <kbd>Ctrl</kbd>+<kbd>C</kbd> in either tab to hang up.

```check
output: ^hello over the network$
solution: hello over the network
solution: ^C
```

## Speak HTTP yourself
HTTP is just text sent over a connection like the one you just made. Send a request to `www.lab` on port 80 by hand:

    printf 'GET /about.html HTTP/1.0\r\nHost: www.lab\r\n\r\n' | nc www.lab 80

The reply starts with a status line. What status code did you get?

```check
answer: 200
ran: printf .*GET.*\| *nc +www\.lab +80
solution: printf 'GET /about.html HTTP/1.0\r\nHost: www.lab\r\n\r\n' | nc www.lab 80
```
