---
title: Variables and quoting
---
The shell is also a programming language. Like any language, it has **variables**: names that hold values.

## Make a variable
Set a variable with `NAME=value`, **with no spaces around the `=`**. Use it by putting a `$` in front:

    name=Ada
    echo "Hello, $name"

```check
ran: [A-Za-z_][A-Za-z0-9_]*=.+
output: ^Hello, \S+
hint: name = Ada (with spaces) doesn't work: the shell would try to run a command called name.
solution: name=Ada
solution: echo "Hello, $name"
```

## Capture a command's output
`$(command)` runs a command and puts its output right there. Save today's day name in a variable:

    today=$(date +%A)
    echo "Today is $today"

```check
output: ^Today is [A-Z][a-z]+day$
solution: today=$(date +%A)
solution: echo "Today is $today"
```

## Single or double quotes?
Compare these two:

    echo "My home is $HOME"
    echo 'My home is $HOME'

Which kind of quotes keeps `$HOME` exactly as written, without replacing it? (single or double)

```check
answer: single|'|single quotes?
solution: echo "My home is $HOME"
solution: echo 'My home is $HOME'
```

## Environment variables
Normal variables stay in your shell. `export` puts a variable in the **environment**, so programs you start can see it too:

    export COLOR=blue
    sh -c 'echo $COLOR'

`env` lists everything in your environment. Try `env | grep COLOR`.

```check
ran: export +COLOR=.+
output: ^blue$
solution: export COLOR=blue
solution: sh -c 'echo $COLOR'
```
