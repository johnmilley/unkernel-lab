---
title: Processes
---
Every running program is a **process**. The Linux kernel (running for real in this lab, compiled to WebAssembly) keeps a list of them, gives each one a number called a **PID** (process ID), and decides which one runs when.

```setup
mkdir -p ~/os
```

## Your shell is a process
Your shell is a process too. `$$` is its own PID. Print it, then save it into a file:

    echo $$
    echo $$ > ~/os/mypid.txt

```check
run: [ "$(cat ~/os/mypid.txt)" = "$LAB_PID" ]
hint: Run this in the same terminal tab you're using for the lesson.
solution: echo $$ > ~/os/mypid.txt
```

## List processes
`ps` lists processes. On its own it's terse; `ps -ef` shows **e**very process in **f**ull. The first column is the user, then the PID, then the **PPID**: the parent's PID. Every process was started by another one.

    ps -ef

Process number 1 is special: the kernel starts it first, and it starts everything else. What is the command of PID 1? (Just the program's name, without the path.)

```check
answer: (\S*/)?(init|kwinit)
hint: Find the row whose PID column is 1, and read the last column.
solution: ps -ef
```

## Run something in the background
Add `&` to the end of a command to run it in the **background**: you get your prompt back straight away while it keeps running.

    sleep 300 &
    jobs

```check
run: pgrep -x sleep
solution: sleep 300 &
solution: jobs
```

## Stop it with kill
`kill` sends a signal to a process, and by default the signal asks it to end. Stop your `sleep` using its job number (`kill %1`) or its PID (`kill 1234`, using the number from `jobs -l` or `ps`).

```check
ran: kill .+
run: ! ps -C sleep -o stat= | grep -qv Z
solution: kill %1
```

## Watch processes live
`htop` shows processes live, with their memory and CPU use. Run it, look around (arrow keys scroll), and press <kbd>q</kbd> to quit.

```check
ran: htop
solution: htop
solution: wait: 1500
solution: type: q
```
