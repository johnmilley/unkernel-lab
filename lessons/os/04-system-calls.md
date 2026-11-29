---
title: System calls
---
Programs can't touch files, the screen or the network directly. They ask the kernel to do it for them, using **system calls**: `open` a file, `read` from it, `write` to it, and so on. `strace` shows every system call a program makes.

This lesson also introduces **C**, the language Linux itself is written in. `tcc` is a small, fast C compiler.

```setup
mkdir -p ~/os
```

## Watch a program's system calls
Trace `cat` while it reads a file:

    strace cat /etc/hostname

Each line is one system call: its name, its arguments, and after `=` the kernel's answer. You'll see `openat` open the file (the kernel answers with a file number, like `3`), then `close`.

Which system call copies the file's contents to the terminal? (It's not `read`: this `cat` asks the kernel to copy straight from the file to the terminal, without the data ever passing through the program.)

```check
answer: sendfile
hint: Look at the lines just before close(3).
solution: strace cat /etc/hostname
```

## Count them
`strace -c` counts the calls instead of listing them:

    strace -c ls /

```check
output: total$
solution: strace -c ls /
```

## Talk to the kernel from C
Create `~/os/hello.c`. It calls `write` directly: file number 1 is the terminal (standard output), followed by the text and its length in bytes.

```c
#include <unistd.h>

int main(void) {
    write(1, "Hello, kernel!\n", 15);
    return 0;
}
```

Compile it into a program called `hello`, and run it:

    cd ~/os
    tcc -o hello hello.c
    ./hello

```check
output: ^Hello, kernel!$
run: test -x ~/os/hello
solution: cd ~/os
solution: printf '%s\n' '#include <unistd.h>' '' 'int main(void) {' '    write(1, "Hello, kernel!\n", 15);' '    return 0;' '}' > hello.c
solution: tcc -o hello hello.c
solution: ./hello
```

## Trace your own program
Now trace your program. Find the `write` call you wrote!

    strace ./hello

Your program's own output may appear in the middle of strace's line, because both are printing to the same terminal at once.

```check
output: write\(1, "Hello, kernel!\\n", 15
solution: strace ./hello
```
