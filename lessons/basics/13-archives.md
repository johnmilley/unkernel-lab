---
title: Archives and compression
---
To send a whole folder to someone, or back it up, you pack it into one file, an **archive**. On Linux that's usually a `.tar.gz` file: `tar` packs many files into one, and `gzip` squeezes it smaller.

    cd ~/lab/pack

```setup
rm -rf ~/lab/pack
mkdir -p ~/lab/pack/project/data ~/lab/pack/project/images
cd ~/lab/pack
printf 'Project report\n==============\nEverything is going well.\n' > project/report.txt
printf 'day,visitors\nmon,120\ntue,98\nwed,143\n' > project/data/visitors.csv
printf '<svg xmlns="http://www.w3.org/2000/svg"><circle cx="5" cy="5" r="4"/></svg>\n' > project/images/logo.svg
i=0; while [ $i -lt 4000 ]; do echo "12:00:00 INFO all systems normal"; i=$((i+1)); done > big.log
```

## Pack a folder
`tar` options are letters: **c**reate, g**z**ip, **f**ile name. Pack the `project` folder into `project.tar.gz`:

    tar -czf project.tar.gz project

Then `ls -lh` to see your new archive.

```check
run: tar -tzf ~/lab/pack/project.tar.gz 2>/dev/null | grep -q 'project/report.txt'
hint: The name of the archive comes right after -f, then what to put in it.
solution: cd ~/lab/pack
solution: tar -czf project.tar.gz project
```

## Look inside
To list what's in an archive without unpacking it, swap `c` (create) for `t` (**t**able of contents):

    tar -tzf project.tar.gz

```check
ran: tar +-?[a-zA-Z]*t[a-zA-Z]* .*
solution: tar -tzf project.tar.gz
```

## Unpack it somewhere else
`x` e**x**tracts. `-C` picks the folder to unpack into. Make a `restore` folder and unpack the archive there:

    mkdir restore
    tar -xzf project.tar.gz -C restore

Then look around with `ls -R restore` (`-R` lists folders inside folders).

```check
run: [ -f ~/lab/pack/restore/project/report.txt ] && [ -f ~/lab/pack/restore/project/data/visitors.csv ]
solution: mkdir -p restore
solution: tar -xzf project.tar.gz -C restore
solution: ls -R restore
```

## Squeeze one file
`gzip` compresses a single file and adds `.gz` to its name. `big.log` repeats the same line thousands of times, so it shrinks a lot. Check its size, compress it, and check again:

    ls -lh big.log
    gzip big.log
    ls -lh big.log.gz

You can still read it without unpacking: `zcat big.log.gz | head -3`

```check
run: [ -f ~/lab/pack/big.log.gz ] && [ ! -e ~/lab/pack/big.log ]
solution: ls -lh big.log
solution: gzip big.log
solution: ls -lh big.log.gz
```

## Unsqueeze it
`gunzip` turns `big.log.gz` back into `big.log`. Do that.

```check
ran: (gunzip|gzip +-d) .*
run: [ -f ~/lab/pack/big.log ] && [ ! -e ~/lab/pack/big.log.gz ] && [ "$(wc -l < ~/lab/pack/big.log)" -eq 4000 ]
solution: gunzip big.log.gz
```
