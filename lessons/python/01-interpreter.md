---
title: Meet Python
---
Python is a programming language, and `python3` is the program that runs it. Started on its own, it opens the **interactive interpreter**: you type one line of Python, and it answers straight away.

The Python prompt is `>>>`, not `⇒`. When you see `>>>`, you're talking to Python, not the shell.

## Start Python
Run:

    python3

```check
ran: python3
solution: python3
```

## Use it as a calculator
At the `>>>` prompt, type a sum and press Enter:

    7 * 6

Python works out the answer and prints it. Try a few more: `100 / 8`, `2 ** 10` (that means 2 to the power 10).

```check
output: ^42$
solution: 7 * 6
```

## Print a message
`print()` shows text. Text in Python goes inside quotes:

    print("Hello from Python")

```check
output: ^Hello from Python$
hint: Watch the quotes and the brackets: print("...")
solution: print("Hello from Python")
```

## Store something in a variable
A **variable** is a name for a value. Make one, then use it:

    name = "Ada"
    print("Hi", name)

Use your own name if you like!

```check
output: ^Hi \S+
solution: name = "Ada"
solution: print("Hi", name)
```

## Leave Python
Type `exit()` (or press <kbd>Ctrl</kbd>+<kbd>D</kbd>) to go back to the shell. You'll see the `⇒` prompt again.

```check
ran: python3
run: ! pgrep -x python3
solution: exit()
```
