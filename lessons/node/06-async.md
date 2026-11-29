---
title: "Waiting for things: async and fetch"
---
Some work takes time: a timer, reading a big file, a request over the network. JavaScript doesn't stop and wait. It starts the work, carries on, and comes back when the result is ready. A **Promise** stands for a result that isn't ready yet, and `await` waits for it.

Files ending in `.mjs` can use `await` at the top level, so this lesson uses them.

    cd ~/node

```setup
mkdir -p ~/node
```

## Who goes first?
Create `order.js`:

```js
console.log("one");
setTimeout(() => console.log("two"), 1000);   // run this in 1 second
console.log("three");
```

Before you run it, guess the order. Then run `node order.js`. Which word is printed **last**?

```check
answer: two
solution: cd ~/node
solution: printf '%s\n' 'console.log("one");' 'setTimeout(() => console.log("two"), 1000);' 'console.log("three");' > order.js
solution: node order.js
solution: wait: 1500
```

## Fetch from an API
`fetch()` makes a web request and returns a Promise. `await` waits for the answer, and `.json()` reads the body as JSON (that takes time too, so it's awaited as well). Create `joke.mjs`:

```js
const response = await fetch("http://api.lab/jokes/3");
const data = await response.json();
console.log(data.joke);
```

```check
output: UDP joke
solution: printf '%s\n' 'const response = await fetch("http://api.lab/jokes/3");' 'const data = await response.json();' 'console.log(data.joke);' > joke.mjs
solution: node joke.mjs
solution: wait: 2500
```

## Many requests at once
To fetch several things, don't wait for each one in turn: start them all, then wait for all of them with `Promise.all()`. Create `team.mjs`:

```js
const ids = [1, 2, 3, 4, 5];
const users = await Promise.all(
  ids.map(id => fetch(`http://api.lab/users/${id}`).then(r => r.json()))
);
for (const user of users) console.log(user.name, "-", user.city);
```

```check
run: cd ~/node && [ "$(node team.mjs | grep -c ' - ')" -eq 5 ]
solution: printf '%s\n' 'const ids = [1, 2, 3, 4, 5];' 'const users = await Promise.all(' '  ids.map(id => fetch(`http://api.lab/users/${id}`).then(r => r.json()))' ');' 'for (const user of users) console.log(user.name, "-", user.city);' > team.mjs
solution: node team.mjs
solution: wait: 2500
```

## When it goes wrong
A request can "work" and still bring bad news: `response.ok` is `false` when the status is an error like 404. Create `user.mjs`, which looks up the user whose id you give it:

```js
const id = process.argv[2];
const response = await fetch(`http://api.lab/users/${id}`);
if (!response.ok) {
  console.log(`User ${id} not found (status ${response.status})`);
  process.exit(1);
}
const user = await response.json();
console.log(user.name);
```

Try `node user.mjs 3` and `node user.mjs 99`.

```check
run: cd ~/node && node user.mjs 3 | grep -q Robin && node user.mjs 99 | grep -qi 'not found'
solution: printf '%s\n' 'const id = process.argv[2];' 'const response = await fetch(`http://api.lab/users/${id}`);' 'if (!response.ok) {' '  console.log(`User ${id} not found (status ${response.status})`);' '  process.exit(1);' '}' 'const user = await response.json();' 'console.log(user.name);' > user.mjs
solution: node user.mjs 3
solution: node user.mjs 99
```
