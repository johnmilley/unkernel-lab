---
title: Editing with nano, help with man
---
Sooner or later you'll need to edit a file on a machine with no mouse and no editor window, like a server. **nano** is a small editor that runs inside the terminal. The keys it uses are listed at the bottom of its screen: `^O` means <kbd>Ctrl</kbd>+<kbd>O</kbd>.

```setup
rm -rf ~/tools
mkdir -p ~/tools
printf '%s\n' "Roses are red," "violets are bleu," "the terminal is fun," "and so are you." > ~/tools/poem.txt
```

## Write a file with nano
Open a new file:

    cd ~/tools
    nano shopping.txt

Type three things to buy, one per line. Then:

1. Press <kbd>Ctrl</kbd>+<kbd>O</kbd> ("Write Out") to save, then <kbd>Enter</kbd> to accept the file name.
2. Press <kbd>Ctrl</kbd>+<kbd>X</kbd> to exit.

Check your file with `cat shopping.txt`.

```check
run: [ "$(grep -c . ~/tools/shopping.txt)" -ge 3 ]
hint: If nano asks "Save modified buffer?" when you exit, press Y and then Enter.
solution: cd ~/tools
solution: nano shopping.txt
solution: wait: 800
solution: type: milk
solution:
solution: type: bread
solution:
solution: type: apples
solution: ^O
solution:
solution: ^X
```

## Fix a typo
`poem.txt` has a spelling mistake. Open it in nano, move with the arrow keys, fix it, save and exit.

Tip: <kbd>Ctrl</kbd>+<kbd>W</kbd> searches ("Where is").

```check
run: grep -q 'violets are blue' ~/tools/poem.txt && ! grep -q bleu ~/tools/poem.txt
solution: sed -i 's/bleu/blue/' poem.txt
```

## The lab's Editor
nano works everywhere, but this lab also has a friendlier editor. Type `edit` and a file name to open it in the **Editor** window:

    edit notes.txt

Write a sentence, save with <kbd>Ctrl</kbd>+<kbd>S</kbd>, and come back to the terminal.

```check
run: test -s ~/tools/notes.txt
solution: echo "The Editor window is handy." > notes.txt
```

## Read the manual
Many commands have a **manual page**. `man` shows it in a viewer like `less`: arrow keys scroll, <kbd>/</kbd> searches, <kbd>q</kbd> quits. Read the manual for `jq`, a tool you'll use later in this course:

    man jq

Search for the word `compact` (type `/compact` and press Enter). Which option makes jq print its output compactly, on one line? (Its short form, starting with `-`.)

```check
answer: -c|--compact-output
ran: man +.+
hint: Look for an option whose long name is --compact-output.
solution: man jq
solution: wait: 800
solution: type: q
```

Sections matter: `man 1 printf` is the shell command, and `man 3 printf` is the C function with the same name. For BusyBox commands with no page of their own, `man` shows their `--help` instead.
