---
title: Output, errors and /dev/null
---
Every program has two ways to print: **standard output** (stdout) for its results, and **standard error** (stderr) for problems. Both appear in your terminal, so they look the same, but the shell can send them to different places. That's what makes scripts tidy: results go into a file, errors stay on screen (or vanish).

    cd ~/tools/redir

```setup
rm -rf ~/tools/redir
mkdir -p ~/tools/redir
cd ~/tools/redir
echo "I exist" > real.txt
```

## Two kinds of output
`ls` prints the names it finds to stdout, and complains about missing ones on stderr. Save its output to a file:

    ls real.txt missing.txt > out.txt

The complaint still appeared on your screen, because `>` only redirects stdout. Look at the file with `cat out.txt`: only the good part is there.

```check
run: grep -qx real.txt ~/tools/redir/out.txt
solution: cd ~/tools/redir
solution: ls real.txt missing.txt > out.txt
solution: cat out.txt
```

## Catch the errors
Each output has a number: stdout is **1** and stderr is **2**. `2>` redirects stderr. Save just the errors:

    ls real.txt missing.txt 2> errors.txt

This time the good part shows on screen, and the complaint goes into `errors.txt`.

```check
run: grep -q missing ~/tools/redir/errors.txt
solution: ls real.txt missing.txt 2> errors.txt
```

## Everything in one file
`2>&1` means "send stderr wherever stdout is going". Put it **after** the `>`:

    ls real.txt missing.txt > all.txt 2>&1

Now `all.txt` has both lines.

```check
run: grep -q real.txt ~/tools/redir/all.txt && grep -q missing ~/tools/redir/all.txt
hint: The order matters: first > all.txt, then 2>&1.
solution: ls real.txt missing.txt > all.txt 2>&1
```

## Throw it away
`/dev/null` is a special file that swallows everything written to it. Searching the whole disk makes a lot of "Permission denied" noise. Hide it:

    find / -name passwd 2>/dev/null

Only the results are left.

```check
ran: find .*2> ?/dev/null.*
output: ^/etc/passwd$
solution: find / -name passwd 2>/dev/null
```

## See it and save it
`tee` copies its input to a file **and** passes it along, like a T-shaped pipe fitting. Save a list of `/etc` while counting it:

    ls /etc | tee etc-list.txt | wc -l

```check
ran: .*\| *tee .*
run: [ "$(wc -l < ~/tools/redir/etc-list.txt)" -gt 5 ]
solution: ls /etc | tee etc-list.txt | wc -l
```
