---
title: Copy, move, delete
---
Someone left a mess in `~/lab/messy`. Let's tidy it up. Go there and look around:

    cd ~/lab/messy
    ls

```setup
rm -rf ~/lab/messy
mkdir -p ~/lab/messy/old/older
echo "first draft of my essay" > ~/lab/messy/draft.txt
echo "the final report" > ~/lab/messy/report-final.txt
echo "junk" > ~/lab/messy/junk1.tmp
echo "more junk" > ~/lab/messy/junk2.tmp
echo "(pretend this is a photo)" > ~/lab/messy/photo.jpg
echo "ancient stuff" > ~/lab/messy/old/stuff.txt
echo "even older stuff" > ~/lab/messy/old/older/stuff.txt
```

## Make a backup copy
`cp` **c**o**p**ies a file: `cp SOURCE DESTINATION`. Make a backup of the draft:

    cp draft.txt draft-backup.txt

```check
run: cd ~/lab/messy && test -f draft.txt && test -f draft-backup.txt
solution: cd ~/lab/messy
solution: cp draft.txt draft-backup.txt
```

## Rename a file
There's no rename command. Instead, `mv` (**m**o**v**e) a file to a new name. Rename `report-final.txt` to `report.txt`.

```check
run: cd ~/lab/messy && test -f report.txt && ! test -e report-final.txt
hint: mv OLDNAME NEWNAME
solution: mv report-final.txt report.txt
```

## Move a file into a directory
Make a directory called `pictures`, then move `photo.jpg` into it:

    mkdir pictures
    mv photo.jpg pictures/

```check
run: cd ~/lab/messy && test -f pictures/photo.jpg && ! test -e photo.jpg
solution: mkdir pictures
solution: mv photo.jpg pictures/
```

## Delete files
`rm` **r**e**m**oves files. **There is no trash can in the terminal**: removed files are gone for good. Delete both junk files (you can name several at once):

    rm junk1.tmp junk2.tmp

```check
run: cd ~/lab/messy && ! test -e junk1.tmp && ! test -e junk2.tmp
solution: rm junk1.tmp junk2.tmp
```

## Delete a directory
`rm` refuses to delete a directory by itself. `rm -r` removes a directory **r**ecursively, meaning everything inside it too. Delete `old`:

    rm -r old

Double-check commands like this before you press Enter!

```check
run: ! test -e ~/lab/messy/old
solution: rm -r old
```
