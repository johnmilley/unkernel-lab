---
title: "Final mission: the inbox"
---
Time to put everything together. `~/lab/inbox` has a heap of files dumped into it. Organize them using what you've learned. There's only one hint per task, so use `ls`, `cat`, `grep` and `find` to investigate.

```setup
rm -rf ~/lab/inbox ~/lab/organized
mkdir -p ~/lab/inbox/stuff/more
cd ~/lab/inbox
for n in essay letter recipe list poem; do echo "a $n" > "$n.txt"; done
for n in beach sunset dog cake; do echo "pixels" > "$n.png"; done
echo "notes" > stuff/journal.txt
echo "The launch code is 4-8-15-16." > stuff/more/memo.txt
echo "boring" > stuff/more/memo2.txt
```

## Create the structure
Create a directory `~/lab/organized` with two directories inside it: `documents` and `images`.

```check
run: test -d ~/lab/organized/documents && test -d ~/lab/organized/images
hint: mkdir -p can make several directories at once: mkdir -p a/b a/c
solution: mkdir -p ~/lab/organized/documents ~/lab/organized/images
```

## Sort the images
Move every `.png` file from the top level of `~/lab/inbox` into `~/lab/organized/images`.

```check
run: [ "$(ls ~/lab/organized/images/*.png | wc -l)" -eq 4 ] && ! ls ~/lab/inbox/*.png
hint: A wildcard and mv will do it in one command.
solution: mv ~/lab/inbox/*.png ~/lab/organized/images/
```

## Sort the documents
Move every `.txt` file from the top level of `~/lab/inbox` into `~/lab/organized/documents`. Leave the `stuff` directory alone for now.

```check
run: [ "$(ls ~/lab/organized/documents/*.txt | wc -l)" -ge 5 ] && ! ls ~/lab/inbox/*.txt
hint: Same as before, with *.txt
solution: mv ~/lab/inbox/*.txt ~/lab/organized/documents/
```

## Find the launch code
One file hidden somewhere in the inbox mentions a "launch code". Copy that file to `~/lab/organized/found.txt`.

```check
run: grep -q "launch code" ~/lab/organized/found.txt
hint: grep -r tells you which file it's in; then use cp
solution: grep -r "launch code" ~/lab/inbox
solution: cp ~/lab/inbox/stuff/more/memo.txt ~/lab/organized/found.txt
```

## Report
How many files are in `~/lab/organized`, counting everything inside its directories too? (Count only files, not directories.)

```check
answer: 10|ten
hint: find ~/lab/organized -type f | wc -l
solution: find ~/lab/organized -type f | wc -l
```

## Clean up
The inbox is no longer needed. Delete `~/lab/inbox` and everything in it.

🎉 Once this is done, you've finished the lab and know the basics of the terminal!

```check
run: ! test -e ~/lab/inbox
solution: rm -r ~/lab/inbox
```
