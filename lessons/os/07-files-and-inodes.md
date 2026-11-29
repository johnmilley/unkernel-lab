---
title: Files, names and inodes
---
A file isn't really its name. On disk, a file is an **inode**: a numbered record that holds the file's size, owner, permissions, and where its data is. A **name** in a directory is just a label pointing at an inode number. That's why one file can have several names, and why "deleting" a file really means removing a name.

    cd ~/os/links

```setup
rm -rf ~/os/links
mkdir -p ~/os/links
echo "This is the original text." > ~/os/links/original.txt
```

## See the inode numbers
`ls -i` shows each name's inode number:

    ls -i

`stat original.txt` shows everything the inode records about the file.

```check
ran: (ls +-[a-zA-Z]*i[a-zA-Z]*( .*)?|stat .*)
solution: cd ~/os/links
solution: ls -i
solution: stat original.txt
```

## Give a file a second name
`ln` (without options) makes a **hard link**: a second name for the same inode.

    ln original.txt twin.txt
    ls -li

Both names show the same inode number. The number after the permissions is the **link count**: how many names the inode has. What is it now?

```check
answer: 2
run: [ "$(stat -c %i ~/os/links/original.txt)" = "$(stat -c %i ~/os/links/twin.txt)" ]
solution: ln original.txt twin.txt
solution: ls -li
```

## Change one, change both
Add a line through one name, and read it through the other:

    echo "Added through the twin." >> twin.txt
    cat original.txt

It's one file, so both names see the change.

```check
run: grep -q twin ~/os/links/original.txt
solution: echo "Added through the twin." >> twin.txt
solution: cat original.txt
```

## A symbolic link
`ln -s` makes a **symbolic link** (a symlink): a tiny file of its own that holds a *path* to another name, like a shortcut.

    ln -s original.txt shortcut.txt
    ls -li

The symlink has its own inode, and `ls -l` shows where it points: `shortcut.txt -> original.txt`.

```check
run: [ -L ~/os/links/shortcut.txt ] && [ "$(readlink ~/os/links/shortcut.txt)" = original.txt ]
solution: ln -s original.txt shortcut.txt
solution: ls -li
```

## Remove the original name
Delete `original.txt`, then read the file through the other two names:

    rm original.txt
    cat twin.txt
    cat shortcut.txt

The inode still has one name, `twin.txt`, so the data is safe. The kernel only frees a file when its last name is gone. Does `cat shortcut.txt` still work? (yes or no)

```check
answer: no
run: [ ! -e ~/os/links/original.txt ] && [ -f ~/os/links/twin.txt ]
hint: The symlink points at the name original.txt, and that name no longer exists.
solution: rm original.txt
solution: cat twin.txt
solution: cat shortcut.txt
```
