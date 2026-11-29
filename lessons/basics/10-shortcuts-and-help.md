---
title: Help and shortcuts
---
You don't have to memorize every option. Here's how to get help, and a few shortcuts that make life easier.

```setup
mkdir -p ~/lab/a-very-long-directory-name-nobody-wants-to-type
```

## Ask a command for help
Most commands print a short manual when you add `--help`:

    ls --help

Try `--help` on any command you've learned.

```check
ran: [a-z]+ .*--help.*
solution: ls --help
```

## See your history
`history` lists the commands you've run. Try it.

```check
ran: history.*
solution: history
```

## Let Tab do the typing
Go into the directory with the very long name in `~/lab`. Type `cd ~/lab/a-` and press <kbd>Tab</kbd>.

```check
cwd: ~/lab/a-very-long-directory-name-nobody-wants-to-type
solution: cd ~/lab/a-very-long-directory-name-nobody-wants-to-type
```

## Stop a running program
`sleep 1000` waits for 1000 seconds, which is far too long! Run it, then press <kbd>Ctrl</kbd>+<kbd>C</kbd> to cancel it and get your prompt back.

<kbd>Ctrl</kbd>+<kbd>C</kbd> stops almost any program that's stuck or taking too long.

```check
ran: sleep +1000
run: ! pgrep -x sleep
solution: sleep 1000
solution: ^C
```

## Edit a command line
Type `echo this is a long line` but **don't** press Enter. Instead, try these:

- <kbd>Ctrl</kbd>+<kbd>A</kbd> jumps to the start of the line
- <kbd>Ctrl</kbd>+<kbd>E</kbd> jumps to the end
- <kbd>Ctrl</kbd>+<kbd>U</kbd> deletes everything before the cursor

Then run `echo done` to finish.

```check
ran: echo +done
solution: echo done
```
