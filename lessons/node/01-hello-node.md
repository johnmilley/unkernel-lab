---
title: Hello, Node
---
JavaScript started as the language of web pages. **Node.js** (`node`) runs JavaScript outside the browser, so you can write command-line tools and web servers with it.

Node takes a second or two to start in this lab, so be patient after pressing Enter.

```setup
mkdir -p ~/node
```

## Run one line of JavaScript
`node -e` runs the JavaScript you give it. `console.log()` prints:

    node -e 'console.log(6 * 7)'

```check
output: ^42$
solution: node -e 'console.log(6 * 7)'
```

## The Node REPL
Run `node` on its own to get an interactive prompt (`>`), just like Python's. Try `1 + 1`, `"hello".toUpperCase()` and `Math.max(4, 9, 2)`.

Leave with `.exit` or by pressing <kbd>Ctrl</kbd>+<kbd>D</kbd> twice.

```check
ran: node
output: Welcome to Node\.js
solution: node
solution: wait: 1500
solution: "hello".toUpperCase()
solution: .exit
```

## Your first script
Create `hello.js` in `~/node` and run it with `node hello.js`:

    cd ~/node
    edit hello.js

```js
const name = "Node";
console.log(`Hello from ${name}!`);
```

The backticks (`` ` ``) make a **template string**: `${...}` puts a value into the text.

```check
output: ^Hello from Node!$
run: test -f ~/node/hello.js
solution: cd ~/node
solution: printf '%s\n' 'const name = "Node";' 'console.log(`Hello from ${name}!`);' > hello.js
solution: node hello.js
```
