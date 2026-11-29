---
title: Signals
---
**Signals** are short messages the kernel delivers to processes. When you press <kbd>Ctrl</kbd>+<kbd>C</kbd>, the terminal asks the kernel to send the foreground process the signal `SIGINT` (interrupt). Programs can choose how to react to most signals.

```setup
mkdir -p ~/os
cat > ~/os/stubborn.sh <<'P'
#!/bin/sh
trap 'echo "Not so fast! (I caught SIGINT)"' INT
echo "I will run for 6 seconds. Try pressing Ctrl+C..."
i=0
while [ $i -lt 6 ]; do sleep 1; i=$((i+1)); done
echo "Done, on my own terms."
P
chmod +x ~/os/stubborn.sh
```

## List the signals
`kill -l` lists every signal. What **number** is `KILL`, the signal no process can catch or ignore?

```check
answer: 9|nine
solution: kill -l
```

## Pause a program
Run `sleep 500`, then press <kbd>Ctrl</kbd>+<kbd>Z</kbd>. That sends `SIGTSTP`, which **pauses** the process (it isn't ended). Check with `jobs`: it says *Stopped*.

```check
run: ps -o stat= -C sleep | grep -q T
solution: sleep 500
solution: ^Z
solution: jobs
```

## Resume and end it
`fg` brings the paused job back to the **f**ore**g**round, and it continues running. Then press <kbd>Ctrl</kbd>+<kbd>C</kbd> to end it.

```check
ran: fg( +%?1)?
run: ! pgrep -x sleep
solution: fg
solution: ^C
```

## A program that ignores Ctrl+C
`stubborn.sh` **traps** `SIGINT`: it runs its own code when the signal arrives instead of ending. Run it and press <kbd>Ctrl</kbd>+<kbd>C</kbd> while it's running:

    cd ~/os
    ./stubborn.sh

Then read the script with `cat stubborn.sh` to see the `trap` line.

```check
output: Not so fast!
solution: cd ~/os
solution: ./stubborn.sh
solution: wait: 1000
solution: ^C
solution: wait: 7000
```
