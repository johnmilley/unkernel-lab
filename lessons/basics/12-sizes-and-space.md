---
title: Sizes and space
---
Disks fill up. When they do, you need to answer two questions fast: **how much space is left**, and **what is using it**. A few commands answer both.

Sizes are counted in **bytes**. A kilobyte (`K`) is about a thousand bytes, a megabyte (`M`) about a million, a gigabyte (`G`) about a billion.

    cd ~/lab/space

```setup
rm -rf ~/lab/space
mkdir -p ~/lab/space/photos ~/lab/space/music ~/lab/space/notes/.cache
cd ~/lab/space
head -c 2400000 /dev/zero > photos/beach.jpg
head -c 1800000 /dev/zero > photos/forest.jpg
head -c 5200000 /dev/zero > music/song.mp3
head -c 700000 /dev/zero > music/jingle.mp3
printf 'buy milk\ncall Sam\n' > notes/todo.txt
printf 'a robot that waters plants\n' > notes/ideas.txt
head -c 6500000 /dev/zero > notes/.cache/thumbs.db
```

## Sizes people can read
`ls -l` shows each file's size in bytes, which is hard to read when numbers get big. Add `-h` (**h**uman-readable) to see `K`, `M` and `G` instead:

    ls -l music
    ls -lh music

```check
ran: ls +-[a-zA-Z]*h[a-zA-Z]*( .*)?
hint: Options can be combined: -lh is the same as -l -h.
solution: cd ~/lab/space
solution: ls -lh music
```

## How big is each folder?
`ls` shows the size of files, not of everything inside a folder. `du` (**d**isk **u**sage) adds it all up. `-s` gives one **s**ummary line per folder, and `-h` makes it readable:

    du -sh *

Which folder uses the most space: `photos`, `music` or `notes`?

```check
answer: notes
ran: du .*
hint: Look at the first column of du -sh *. Is it the folder you expected?
solution: du -sh *
```

## Find what's hiding
`notes` only has two tiny text files, so why is it the biggest? Something hidden is in there. `du -a` lists **a**ll files, and `sort -n` sorts numbers, so the biggest ends up last:

    du -a | sort -n | tail -3

What's the name of the biggest file? (Just the file name, without the folders.)

```check
answer: thumbs\.db
hint: Hidden folders start with a dot. ls -a notes shows them.
solution: du -a | sort -n | tail -3
```

## Clean it up
That file is a cache: a program made it to save time, and can make it again. Delete it, then check the folder sizes again with `du -sh *`.

```check
run: [ ! -e ~/lab/space/notes/.cache/thumbs.db ]
solution: rm notes/.cache/thumbs.db
solution: du -sh *
```

## How much room is left?
`df` (**d**isk **f**ree) shows every disk the computer has, how big it is, and how much is free:

    df -h

The line that ends in `/` is the main disk. The `Use%` column says how full it is.

```check
ran: df( .*)?
solution: df -h
```
