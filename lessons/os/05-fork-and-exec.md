---
title: fork and exec
---
How does a new process start? On Linux it takes two system calls. **fork** makes an exact copy of the running process, and **exec** replaces a process's program with a different one. Your shell does both every time you run a command.

The kernel in this lab is the real Linux kernel, so `fork` copies memory with the real copy-on-write mechanism, just like on a server.

```setup
mkdir -p ~/os
cat > ~/os/fork.c <<'P'
#include <stdio.h>
#include <unistd.h>
#include <sys/wait.h>

int main(void) {
    printf("Before fork: I am process %d\n", getpid());
    fflush(stdout);
    pid_t child = fork();
    if (child == 0) {
        printf("I am the child: my PID is %d, my parent is %d\n", getpid(), getppid());
        return 0;
    }
    waitpid(child, NULL, 0);
    printf("I am the parent: my child was %d\n", child);
    return 0;
}
P
cat > ~/os/zombie.c <<'P'
#include <stdio.h>
#include <unistd.h>

int main(void) {
    if (fork() == 0) return 0;      /* the child ends at once */
    printf("Parent %d: not waiting for my child for 60 seconds...\n", getpid());
    sleep(60);                      /* ...but the parent never calls wait() */
    return 0;
}
P
```

## One process becomes two
Read `fork.c`, then compile and run it:

    cd ~/os
    tcc -o fork fork.c
    ./fork

After `fork()`, **both** processes continue from the same line. `fork()` returns 0 in the child and the child's PID in the parent, which is how each one knows which it is.

```check
output: ^I am the child
output: ^I am the parent
solution: cd ~/os
solution: tcc -o fork fork.c
solution: ./fork
```

## Exit codes
When a process ends, it hands an **exit code** to its parent. 0 means success. The shell keeps the last one in `$?`. Write `code.c`:

```c
int main(void) {
    return 42;
}
```

Compile and run it, then print the exit code it left behind:

    tcc -o code code.c
    ./code
    echo $?

```check
output: ^42$
run: test -x ~/os/code
solution: printf '%s\n' 'int main(void) {' '    return 42;' '}' > code.c
solution: tcc -o code code.c
solution: ./code
solution: echo $?
```

## Replace a program with exec
Write `exec.c`, which replaces itself with the `uname` program. Nothing after a successful `exec` runs, because the old program is gone:

```c
#include <stdio.h>
#include <unistd.h>

int main(void) {
    printf("About to become uname...\n");
    fflush(stdout);
    execlp("uname", "uname", "-a", NULL);
    printf("You will never see this line.\n");
    return 1;
}
```

```check
output: ^Linux
output: ^About to become uname
solution: printf '%s\n' '#include <stdio.h>' '#include <unistd.h>' '' 'int main(void) {' '    printf("About to become uname...\n");' '    fflush(stdout);' '    execlp("uname", "uname", "-a", NULL);' '    printf("You will never see this line.\n");' '    return 1;' '}' > exec.c
solution: tcc -o exec exec.c
solution: ./exec
```

## Make a zombie
A child that has ended but whose parent hasn't collected its exit code (with `wait`) becomes a **zombie**. Compile `zombie.c` and run it in the background, then look at the process list:

    tcc -o zombie zombie.c
    ./zombie &
    ps -o pid,ppid,stat,comm

A `Z` in the `STAT` column marks the zombie. It disappears when its parent ends.

```check
run: ps -eo stat= | grep -q '^Z'
solution: tcc -o zombie zombie.c
solution: ./zombie &
solution: ps -o pid,ppid,stat,comm
```
