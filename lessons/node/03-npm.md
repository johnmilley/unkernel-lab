---
title: npm and package.json
---
**npm** comes with Node. Every Node project has a `package.json` file describing it: its name, its version, and the **scripts** you use to run it.

npm is slow to start in this lab (several seconds per command), so give it time.

```setup
mkdir -p ~/node/myapp
```

## Create a project
Go into the `myapp` folder and create a `package.json` with npm's defaults:

    cd ~/node/myapp
    npm init -y

Then look at what it made: `cat package.json`

```check
run: test -f ~/node/myapp/package.json
solution: cd ~/node/myapp
solution: npm init -y
solution: wait: 15000
```

## Add a start script
Create `index.js` that prints `My app is running!`. Then add a `start` script to `package.json`. Either open `package.json` with `edit` and change the `"scripts"` section to:

```json
"scripts": {
  "start": "node index.js"
}
```

or let npm do it: `npm pkg set scripts.start="node index.js"`

Now run your app the standard way:

    npm start

```check
run: grep -q '"start"' ~/node/myapp/package.json
output: ^My app is running!$
hint: package.json must stay valid JSON: watch the commas and quotes.
solution: echo 'console.log("My app is running!");' > index.js
solution: npm pkg set scripts.start="node index.js"
solution: wait: 9000
solution: npm start
solution: wait: 9000
```

## Your own script
Scripts can run any command. Add a script called `hello` that runs `echo Hello from npm`, and run it with:

    npm run hello

```check
run: grep -q '"hello"' ~/node/myapp/package.json
output: ^Hello from npm$
solution: npm pkg set scripts.hello="echo Hello from npm"
solution: wait: 9000
solution: npm run hello
solution: wait: 9000
```
