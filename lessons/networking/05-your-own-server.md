---
title: Your own web server
---
Time to run a website of your own. Python comes with a simple web server that shares the files in a folder.

Use **two terminal tabs** again: one runs the server, the other is for everything else.

```setup
mkdir -p ~/site
```

## Make a page
Create `~/site/index.html` with a heading and a sentence about yourself:

    cd ~/site
    edit index.html

```html
<!doctype html>
<h1>My first website</h1>
<p>Hello! This page is served from my own Linux machine.</p>
<p><a href="about.html">About me</a></p>
```

```check
run: grep -qi '<h1' ~/site/index.html
solution: cd ~/site
solution: printf '%s\n' '<!doctype html>' '<h1>My first website</h1>' '<p>Hello! This page is served from my own Linux machine.</p>' '<p><a href="about.html">About me</a></p>' > index.html
```

## Start the server
In your **second** tab, start the server in the `site` folder on port 8000:

    cd ~/site
    python3 -m http.server 8000

```check
run: wget -qO- http://localhost:8000/ | grep -qi '<h1'
solution: tab: 2
solution: cd ~/site
solution: python3 -m http.server 8000
solution: wait: 1500
```

## Visit it
Open the **Browser** window from the Dock and go to `localhost:8000/`. There's your website!

Look at the server's tab: it prints a line for every request, like `"GET / HTTP/1.1" 200`. That's the server's **log**.

Back in your first tab, you can fetch it with curl too: `curl localhost:8000`

```check
output: "GET / HTTP/1\.[01]" 200
solution: tab: 1
solution: curl -s localhost:8000
```

## Add a second page
Your home page links to `about.html`, which doesn't exist yet. Click the link in the Browser and you'll see a 404. Create `~/site/about.html` (the server is still running; it serves new files straight away), then click the link again.

```check
run: wget -qO- http://localhost:8000/about.html | grep -q .
solution: printf '%s\n' '<!doctype html>' '<h1>About me</h1>' '<p>I am learning about web servers.</p>' > ~/site/about.html
```
