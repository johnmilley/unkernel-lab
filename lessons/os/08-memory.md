---
title: Memory
---
Every process thinks it has a huge, private stretch of memory all to itself. That's an illusion the kernel maintains: **virtual memory**. The kernel hands out real memory (RAM) in small **pages** of 4 KB, only when a process actually uses them.

    cd ~/os/mem

```setup
mkdir -p ~/os/mem
cat > ~/os/mem/alloc.c <<'P'
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Print this process's resident memory (VmRSS: the RAM it really uses). */
void show(const char *when) {
    char line[256];
    FILE *f = fopen("/proc/self/status", "r");
    while (fgets(line, sizeof line, f))
        if (strncmp(line, "VmRSS:", 6) == 0) printf("%-17s %s", when, line);
    fclose(f);
}

int main(void) {
    size_t size = 100 * 1024 * 1024;         /* 100 MB */
    show("at the start:");
    char *p = malloc(size);                  /* ask for memory */
    if (!p) { printf("malloc failed\n"); return 1; }
    show("after malloc:");
    memset(p, 1, size);                      /* write to every byte */
    show("after using it:");
    return 0;
}
P
```

## A process's memory map
Every process has a **memory map**: which addresses it may use, and what's there. `/proc/self` is always the process that's reading it, so this shows `cat`'s own map:

    cat /proc/self/maps

Each line is a region: an address range, permissions (`r`ead, `w`rite, e`x`ecute), and what's in it. The first lines are the program's own code. Which file is that? (Look at the end of the first line.)

```check
answer: (/bin/)?busybox
hint: On this machine, cat and most small commands are all one program.
solution: cat /proc/self/maps
```

## Ask for memory
`alloc.c` asks for 100 MB with `malloc()`, then writes to all of it. After each step, it prints **VmRSS**, the real memory it's using, from `/proc/self/status`. Read it, then compile and run it:

    tcc -o alloc alloc.c
    ./alloc

Right after `malloc()` returned 100 MB, did the real memory use go up by 100 MB? (yes or no)

```check
answer: no
run: [ -x ~/os/mem/alloc ]
hint: Compare the "after malloc" line with "at the start".
solution: cd ~/os/mem
solution: tcc -o alloc alloc.c
solution: ./alloc
solution: wait: 1500
```

`malloc` only reserved **addresses**. The kernel gave the process real pages one at a time, the first time it wrote to each one, during `memset`. That's called **demand paging**.

## Run out of memory
`ulimit -v` limits how much memory (in KB) a shell and the programs it starts may reserve. Run `alloc` with a 50 MB limit. The parentheses run it in a **subshell**, so the limit doesn't stick to your terminal:

    (ulimit -v 50000; ./alloc)

```check
output: malloc failed
solution: (ulimit -v 50000; ./alloc)
```

## The whole machine
`free -m` shows the machine's memory in MB: `total`, `used` by programs, and `buff/cache`, which the kernel fills with recently used files to make them faster to read again. It gives that back when programs need it.

    free -m

Run `./alloc` again, and run `free -m` before and after. The memory comes back the moment the process ends.

```check
ran: free( .*)?
solution: free -m
```
