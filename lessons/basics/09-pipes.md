---
title: Pipes
---
The real power of the terminal is combining small commands. The **pipe** symbol `|` sends one command's output straight into the next command as its input.

    cd ~/lab/data

```setup
rm -rf ~/lab/data
mkdir -p ~/lab/data
printf '%s\n' banana apple cherry banana grape apple banana cherry banana apple fig banana > ~/lab/data/fruits.txt
```

## Sort a file
`sort` prints a file's lines in alphabetical order. (The file itself doesn't change.)

    sort fruits.txt

```check
ran: sort .*fruits\.txt.*
solution: cd ~/lab/data
solution: sort fruits.txt
```

## Save the result
Combine `sort` with `>` to save the sorted list in a new file called `sorted.txt`:

    sort fruits.txt > sorted.txt

```check
run: cd ~/lab/data && test -s sorted.txt && sort -c sorted.txt
solution: sort fruits.txt > sorted.txt
```

## Your first pipe
`uniq` removes repeated lines, but only when they sit next to each other, so it needs sorted input. Pipe `sort` into `uniq`:

    sort fruits.txt | uniq

How many **different** fruits are there?

```check
answer: 5|five
solution: sort fruits.txt | uniq
```

## A longer pipe
`uniq -c` **c**ounts how many times each line appears. `sort -n` sorts by **n**umber. Chain all three:

    sort fruits.txt | uniq -c | sort -n

Which fruit appears most often?

```check
answer: bananas?
solution: sort fruits.txt | uniq -c | sort -n
```

## Count anything
Pipes work with any command. Count how many files and directories are in `/etc` by piping `ls` into `wc -l`:

    ls /etc | wc -l

```check
ran: ls .*\| *wc .*-l.*
solution: ls /etc | wc -l
```
