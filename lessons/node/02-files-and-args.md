---
title: Arguments, files and JSON
---
Command-line programs read arguments and files. In Node, arguments are in `process.argv`, and the `fs` (file system) module reads and writes files.

    cd ~/node

```setup
mkdir -p ~/node
printf '%s\n' "buy milk" "walk the dog" "finish homework" "call grandma" "water plants" "practice guitar" > ~/node/todo.txt
cat > ~/node/pets.json <<'P'
[
  { "name": "Biscuit", "kind": "dog", "age": 4 },
  { "name": "Pixel", "kind": "cat", "age": 2 },
  { "name": "Nibbles", "kind": "hamster", "age": 1 },
  { "name": "Captain", "kind": "parrot", "age": 11 }
]
P
```

## Read an argument
`process.argv` is a list: `[path to node, path to your script, first argument, ...]`. Write `greet.js` so that `node greet.js Sam` prints `Hello, Sam!`:

```js
const name = process.argv[2];
console.log(`Hello, ${name}!`);
```

```check
run: node ~/node/greet.js Sam | grep -qx 'Hello, Sam!'
solution: cd ~/node
solution: printf '%s\n' 'const name = process.argv[2];' 'console.log(`Hello, ${name}!`);' > greet.js
solution: node greet.js Sam
```

## Count lines in a file
Write `count.js`, which prints how many lines `todo.txt` has. `fs.readFileSync` gives you the whole file as text:

```js
const fs = require("fs");
const text = fs.readFileSync("todo.txt", "utf8");
const lines = text.split("\n").filter((line) => line !== "");
console.log(lines.length);
```

`.filter()` keeps only the non-empty lines (the file ends with a newline, which would otherwise count as an extra empty line).

```check
run: cd ~/node && [ "$(node count.js)" = "$(grep -c . todo.txt)" ]
solution: printf '%s\n' 'const fs = require("fs");' 'const text = fs.readFileSync("todo.txt", "utf8");' 'const lines = text.split("\n").filter((line) => line !== "");' 'console.log(lines.length);' > count.js
solution: node count.js
```

## Read JSON
**JSON** is the most common format for data on the web, and JavaScript reads it directly. Write `pets.js` that prints each pet's name and kind from `pets.json`:

```js
const fs = require("fs");
const pets = JSON.parse(fs.readFileSync("pets.json", "utf8"));
for (const pet of pets) {
  console.log(`${pet.name} is a ${pet.kind}`);
}
```

Which pet is the oldest?

```check
answer: captain
run: cd ~/node && node pets.js | grep -q 'Captain is a parrot'
solution: printf '%s\n' 'const fs = require("fs");' 'const pets = JSON.parse(fs.readFileSync("pets.json", "utf8"));' 'for (const pet of pets) {' '  console.log(`${pet.name} is a ${pet.kind}, age ${pet.age}`);' '}' > pets.js
solution: node pets.js
```
