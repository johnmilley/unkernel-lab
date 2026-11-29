---
title: Finding things
---
The `~/lab/archive` directory is huge and messy. Instead of looking through it by hand, let the computer search for you.

```setup
rm -rf ~/lab/archive
mkdir -p ~/lab/archive/2023/jan ~/lab/archive/2023/feb ~/lab/archive/2024/mar/backup ~/lab/archive/misc/very/deep/folder
cd ~/lab/archive
i=1; while [ $i -le 60 ]; do
  case $((i % 7)) in 0) echo "$i ERROR disk full";; 3) echo "$i WARNING slow response";; *) echo "$i INFO all good";; esac
  i=$((i+1))
done > server.log
for d in 2023/jan 2023/feb 2024/mar 2024/mar/backup misc; do
  for n in 1 2 3; do echo "ordinary notes number $n" > "$d/notes$n.txt"; done
done
echo "Meeting notes. Oh, and the secret code is FALCON-7. Don't tell anyone." > 2023/feb/meeting.txt
for f in 2023/jan/a.jpg 2023/feb/b.jpg 2024/mar/c.jpg 2024/mar/backup/d.jpg misc/e.jpg; do echo img > "$f"; done
echo "You found it! The treasure is a golden compass." > misc/very/deep/folder/treasure.txt
```

## Search inside a file
`grep` prints every line of a file that contains some text. Show the error lines in the server log:

    grep ERROR ~/lab/archive/server.log

Add `-c` to **c**ount matching lines instead of printing them. How many lines contain `ERROR`?

```check
answer: 8|eight
hint: grep -c ERROR ~/lab/archive/server.log
solution: grep -c ERROR ~/lab/archive/server.log
```

## Search inside every file
`grep -r` searches **r**ecursively through a directory and every file inside it. Somewhere in the archive there's a secret code. Find it!

    grep -r "secret" ~/lab/archive

What's the code?

```check
answer: falcon-?7
solution: grep -r "secret" ~/lab/archive
```

## Find files by name
`find` searches for files by their **name**, not their contents. List every `.jpg` file in the archive:

    find ~/lab/archive -name "*.jpg"

How many are there?

```check
answer: 5|five
solution: find ~/lab/archive -name "*.jpg"
```

## Find the treasure
A file called `treasure.txt` is buried deep inside the archive. Use `find` to locate it, then `cat` it. What's the treasure?

```check
answer: (a )?(golden )?compass
hint: find ~/lab/archive -name treasure.txt, then cat the path it prints
solution: find ~/lab/archive -name treasure.txt
solution: cat ~/lab/archive/misc/very/deep/folder/treasure.txt
```
