---
title: Looking inside with /proc
---
`/proc` isn't a real folder on a disk. The kernel makes it up on the spot: every file in it is a live view of the kernel's own information. Reading these files is how tools like `ps` and `htop` work.

```setup
mkdir -p ~/os
```

## What kind of CPU?
`uname -m` prints the machine's architecture, the kind of CPU its programs are built for. (`/proc/cpuinfo` has the details.) Which architecture is it?

```check
answer: aarch64|arm64
solution: uname -m
```

The programs here are real ARM programs from Alpine Linux. unkernel runs them on an emulated ARM CPU, while the kernel itself runs as WebAssembly.

## Which kernel?
`uname -r` prints the kernel's **release** (its version). Save it into a file:

    uname -r > ~/os/kernel.txt

```check
run: [ "$(cat ~/os/kernel.txt)" = "$(uname -r)" ]
solution: uname -r > ~/os/kernel.txt
```

## How much memory?
`/proc/meminfo` shows the kernel's memory accounting. Save just the line with the machine's total memory into `~/os/mem.txt`:

    grep MemTotal /proc/meminfo > ~/os/mem.txt

```check
run: grep -q '^MemTotal:' ~/os/mem.txt
solution: grep MemTotal /proc/meminfo > ~/os/mem.txt
```

## A process's own folder
Each process has a folder named after its PID, like `/proc/1234`. Look at your shell's status:

    cat /proc/$$/status

How many **threads** does your shell have?

```check
answer: 1|one
hint: grep Threads /proc/$$/status
solution: cat /proc/$$/status
```

## Where is a process?
`/proc/PID/cwd` is a link to a process's current directory. Go into `~/os`, then ask the kernel where your shell is:

    cd ~/os
    ls -l /proc/$$/cwd

This is how the lab checks which folder you're in!

```check
cwd: ~/os
ran: (ls|readlink).*/proc/.*/cwd.*
solution: cd ~/os
solution: ls -l /proc/$$/cwd
```
