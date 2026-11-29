---
title: Functions, arrays and modules
---
JavaScript has a short way to write small functions, the **arrow function**: `n => n * 2` takes `n` and gives back `n * 2`. Arrays come with methods that take such functions, and they let you transform data without writing loops. Then you'll split a program into **modules**.

    cd ~/node

```setup
mkdir -p ~/node
cat > ~/node/pets.json <<'EOF'
[
  { "name": "Biscuit", "kind": "dog", "age": 4 },
  { "name": "Mochi", "kind": "cat", "age": 2 },
  { "name": "Pepper", "kind": "dog", "age": 9 },
  { "name": "Nori", "kind": "cat", "age": 11 },
  { "name": "Sprout", "kind": "hamster", "age": 1 }
]
EOF
```

## Transform with map
`map()` runs a function on every item and makes a new array of the results. Create `nums.js`:

```js
const nums = [3, 1, 4, 1, 5, 9, 2, 6];
const doubled = nums.map(n => n * 2);
console.log(doubled);
```

Run it with `node nums.js`.

```check
run: cd ~/node && node nums.js | tr -d ' \n' | grep -q '\[6,2,8,2,10,18,4,12\]'
solution: cd ~/node
solution: printf '%s\n' 'const nums = [3, 1, 4, 1, 5, 9, 2, 6];' 'const doubled = nums.map(n => n * 2);' 'console.log(doubled);' > nums.js
solution: node nums.js
```

## Keep some with filter, add up with reduce
`filter()` keeps the items for which the function returns `true`. `reduce()` combines all items into one value. Add to `nums.js`:

```js
const even = nums.filter(n => n % 2 === 0);
const total = even.reduce((sum, n) => sum + n, 0);
console.log(even, total);
```

(`n % 2` is the remainder after dividing by 2, so even numbers give 0.) What's the total of the even numbers?

```check
answer: 12
solution: printf '%s\n' 'const even = nums.filter(n => n % 2 === 0);' 'const total = even.reduce((sum, n) => sum + n, 0);' 'console.log(even, total);' >> nums.js
solution: node nums.js
```

## Sort a list of objects
`pets.json` has a list of pets. `sort()` takes a function that compares two items: a negative answer puts `a` first. Create `pets.js`:

```js
const pets = require("./pets.json");     // require() reads JSON files too
pets.sort((a, b) => b.age - a.age);       // oldest first
for (const pet of pets) {
  console.log(`${pet.name} the ${pet.kind} is ${pet.age}`);
}
```

The backticks make a **template string**: `${...}` puts a value inside. Which pet is the oldest?

```check
answer: Nori
solution: printf '%s\n' 'const pets = require("./pets.json");' 'pets.sort((a, b) => b.age - a.age);' 'for (const pet of pets) {' '  console.log(`${pet.name} the ${pet.kind} is ${pet.age}`);' '}' > pets.js
solution: node pets.js
```

## Make a module
Put reusable functions in their own file and **export** them. Create `geometry.js`:

```js
const square = n => n * n;
const circleArea = r => Math.PI * r * r;
module.exports = { square, circleArea };
```

Then use it from `app.js`:

```js
const { square, circleArea } = require("./geometry");
console.log(square(7));
console.log(circleArea(2).toFixed(2));
```

Run `node app.js`. You should see 49 and 12.57.

```check
run: cd ~/node && node -e 'const g = require("./geometry"); if (g.square(4) !== 16 || Math.abs(g.circleArea(1) - Math.PI) > 1e-9) process.exit(1)' && node app.js | grep -qx 49
solution: printf '%s\n' 'const square = n => n * n;' 'const circleArea = r => Math.PI * r * r;' 'module.exports = { square, circleArea };' > geometry.js
solution: printf '%s\n' 'const { square, circleArea } = require("./geometry");' 'console.log(square(7));' 'console.log(circleArea(2).toFixed(2));' > app.js
solution: node app.js
```
