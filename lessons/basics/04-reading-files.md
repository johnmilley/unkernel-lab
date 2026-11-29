---
title: Reading files
---
Now that you can move around, let's look *inside* files. Go to the books directory first:

    cd ~/lab/books

```setup
mkdir -p ~/lab/books
cat > ~/lab/books/poem.txt <<'P'
The orange fox jumped over the fence,
then sat down to think about the sense
of jumping fences all day long,
and wrote this rather silly song.
P
i=1; while [ $i -le 99 ]; do echo "line $i: nothing to see here" ; i=$((i+1)); done > ~/lab/books/long.txt
echo "line 100: the password is mango" >> ~/lab/books/long.txt
i=1; while [ $i -le 37 ]; do echo "mystery line $i"; i=$((i+1)); done > ~/lab/books/mystery.txt
```

## Print a whole file
`cat` prints a file's contents. (The name comes from "con**cat**enate", which means joining files together.)

    cat poem.txt

What color is the fox?

```check
answer: orange
solution: cd ~/lab/books
solution: cat poem.txt
```

## Just the beginning
`long.txt` has 100 lines, too many to read comfortably with `cat`. `head` shows only the first few lines:

    head -n 5 long.txt

```check
ran: head .*long\.txt.*
solution: head -n 5 long.txt
```

## Just the end
`tail` shows the last lines of a file. Use it on `long.txt`. What's the password on the last line?

```check
answer: mango
hint: tail long.txt
solution: tail long.txt
```

## Count the lines
`wc` (**w**ord **c**ount) counts lines, words and characters. `wc -l` counts only **l**ines. How many lines are in `mystery.txt`?

```check
answer: 37
hint: wc -l mystery.txt
solution: wc -l mystery.txt
```

## Scroll through a file
`less` opens a file in a viewer you can scroll:

    less long.txt

Use the <kbd>↑</kbd> <kbd>↓</kbd> arrow keys or <kbd>Space</kbd> to move around. Press <kbd>q</kbd> to **q**uit and get back to your prompt.

```check
ran: less .+
hint: If you get stuck in any program, try q, then Ctrl+C.
solution: less long.txt
solution: q
```
