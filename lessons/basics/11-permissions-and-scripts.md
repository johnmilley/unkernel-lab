---
title: Permissions and scripts
---
A **script** is a file full of commands that run one after another. Before Linux will run a file as a program, the file needs **permission** to be executed.

    cd ~/lab/scripts

```setup
rm -rf ~/lab/scripts
mkdir -p ~/lab/scripts
cat > ~/lab/scripts/hello.sh <<'S'
#!/bin/sh
echo "Hello from a script!"
echo "Today is $(date +%A)."
S
chmod 644 ~/lab/scripts/hello.sh
```

## Try to run it
Run the script. `./` means "in this directory":

    ./hello.sh

It fails! Read the error message.

```check
output: [Pp]ermission denied
solution: cd ~/lab/scripts
solution: ./hello.sh
```

## Read the permissions
Run `ls -l`. The first column shows something like `-rw-r--r--`. After the first character, read it in three groups of three:

- `rw-` for the file's **owner** (you): read and write, but no `x`
- `r--` for the file's **group**: read only
- `r--` for **everyone else**: read only

`x` means e**x**ecute. Nobody has `x` yet, so nobody can run the file. Which letter means "execute"?

```check
answer: x
solution: ls -l
```

## Make it executable
`chmod` (**ch**ange **mod**e) changes permissions. `+x` adds execute permission:

    chmod +x hello.sh

Then run `ls -l` again and see what changed.

```check
run: test -x ~/lab/scripts/hello.sh
solution: chmod +x hello.sh
```

## Run it for real
Now `./hello.sh` works. Run it!

```check
output: ^Hello from a script!$
solution: ./hello.sh
```

## Write your own script
Create a script called `mine.sh` that prints a message, make it executable, and run it:

    echo 'echo I wrote a program!' > mine.sh
    chmod +x mine.sh
    ./mine.sh

```check
run: test -x ~/lab/scripts/mine.sh
ran: (\./|sh +)?(~/lab/scripts/)?mine\.sh
solution: echo 'echo I wrote a program!' > mine.sh
solution: chmod +x mine.sh
solution: ./mine.sh
```
