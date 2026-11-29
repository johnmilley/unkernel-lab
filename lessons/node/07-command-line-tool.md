---
title: A command-line tool
---
Node is great for writing your own terminal commands. In this lesson you'll build `count`, a tool that counts the lines (or words) it's given, works in pipes like `wc`, and runs from anywhere.

    cd ~/node/tool

```setup
mkdir -p ~/node/tool
printf 'the quick brown fox\njumps over\nthe lazy dog\n' > ~/node/tool/fox.txt
```

## Run a script directly
Create `count.js`. The first line, the **shebang**, tells Linux which program runs this file:

```js
#!/usr/bin/env node
console.log("count: not counting anything yet");
```

Make it executable and run it like any program:

    chmod +x count.js
    ./count.js

```check
run: [ -x ~/node/tool/count.js ] && head -1 ~/node/tool/count.js | grep -q '^#!/usr/bin/env node'
ran: \./count\.js.*
solution: cd ~/node/tool
solution: printf '%s\n' '#!/usr/bin/env node' 'console.log("count: not counting anything yet");' > count.js
solution: chmod +x count.js
solution: ./count.js
```

## Read from a pipe
Programs in a pipe read **standard input**. In Node, `fs.readFileSync(0)` reads all of it (0 is standard input's number). Replace `count.js` with:

```js
#!/usr/bin/env node
const fs = require("fs");
const text = fs.readFileSync(0, "utf8");
const lines = text.split("\n").filter(line => line !== "");
console.log(lines.length);
```

Try it: `cat fox.txt | ./count.js` and `ls / | ./count.js`

```check
run: cd ~/node/tool && [ "$(printf 'a\nb\nc\n' | ./count.js)" = 3 ]
solution: printf '%s\n' '#!/usr/bin/env node' 'const fs = require("fs");' 'const text = fs.readFileSync(0, "utf8");' 'const lines = text.split("\n").filter(line => line !== "");' 'console.log(lines.length);' > count.js
solution: cat fox.txt | ./count.js
```

## Add an option
Make `--words` count words instead. The arguments are in `process.argv`, starting at index 2. Change the last line of `count.js` to:

```js
if (process.argv.includes("--words")) {
  console.log(text.split(/\s+/).filter(w => w !== "").length);
} else {
  console.log(lines.length);
}
```

(`/\s+/` is a regular expression: one or more spaces, tabs or newlines.) How many words are in `fox.txt`?

```check
answer: 9
run: cd ~/node/tool && [ "$(printf 'a b\nc\n' | ./count.js --words)" = 3 ] && [ "$(printf 'a b\nc\n' | ./count.js)" = 2 ]
solution: printf '%s\n' '#!/usr/bin/env node' 'const fs = require("fs");' 'const text = fs.readFileSync(0, "utf8");' 'const lines = text.split("\n").filter(line => line !== "");' 'if (process.argv.includes("--words")) {' '  console.log(text.split(/\s+/).filter(w => w !== "").length);' '} else {' '  console.log(lines.length);' '}' > count.js
solution: ./count.js --words < fox.txt
```

## Install it
To run `count` from any folder, put it in a folder that's on your `PATH`. `~/.local/bin` is one, made for your own programs:

    mkdir -p ~/.local/bin
    cp count.js ~/.local/bin/count

Now go somewhere else and use it: `cd ~` then `ls / | count`

```check
run: [ -x ~/.local/bin/count ] && [ "$(printf 'x\ny\n' | ~/.local/bin/count)" = 2 ]
ran: .*\| *count( .*)?
solution: mkdir -p ~/.local/bin
solution: cp count.js ~/.local/bin/count
solution: cd ~
solution: ls / | count
```
