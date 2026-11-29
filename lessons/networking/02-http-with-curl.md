---
title: The web with curl
---
Web browsers talk to web servers in a language called **HTTP**. `curl` speaks HTTP from the terminal, which shows you exactly what a browser sees before it draws the page.

```setup
mkdir -p ~/net
```

## Fetch a web page
Ask the practice web server for its home page:

    curl http://www.lab/

You get the page's raw **HTML**, the text a browser turns into a page. What's the secret word on the page?

```check
answer: lighthouse
solution: curl http://www.lab/
```

## Look at the headers
Every HTTP response starts with a **status line** and **headers**: information about the page. `curl -i` **i**ncludes them:

    curl -i http://www.lab/

What's the `Content-Type` of the page? (The part before the `;`.)

```check
answer: text/html(;.*)?
solution: curl -i http://www.lab/
```

## Download a file
`curl -o NAME` saves what it fetches into a file instead of printing it. Download `hello.txt` into your `~/net` folder:

    cd ~/net
    curl -o hello.txt http://www.lab/files/hello.txt

```check
run: grep -q 'downloaded' ~/net/hello.txt
hint: curl -o needs a file name right after -o
solution: cd ~/net
solution: curl -o hello.txt http://www.lab/files/hello.txt
```

## When pages don't exist
Ask for a page that isn't there, and include the headers:

    curl -i http://www.lab/no-such-page

What **status code** (the number on the first line) does the server send?

```check
answer: 404
solution: curl -i http://www.lab/no-such-page
```

200 means OK, 404 means not found, and 500 means the server broke. You'll see these numbers everywhere on the web.
