---
title: Make the shell yours
---
The shell remembers settings in **variables**, finds programs in a list of folders, and reads a settings file each time it starts. Knowing these three things lets you set it up the way you like.

## The shell's variables
The shell keeps some settings in variables with capital-letter names. `echo` shows one if you put `$` in front:

    echo $HOME
    echo $USER
    echo $PATH

`PATH` is a list of folders, separated by `:`. When you type a command, the shell looks for a program with that name in each of these folders, in order.

```check
ran: echo .*\$PATH.*
solution: echo $HOME
solution: echo $PATH
```

## Where does a command live?
`which` searches the `PATH` the same way the shell does and tells you where it found the program. Where does `ls` live?

    which ls

```check
answer: /bin/ls
hint: The answer is a path that starts with /.
solution: which ls
```

## Make a shortcut
An **alias** is a short name for a longer command. Make `ll` mean `ls -l`, then try it:

    alias ll='ls -l'
    ll

`alias` on its own lists every alias you have.

```check
ran: alias +ll=.*
ran: ll( .*)?
solution: alias ll='ls -l'
solution: ll
```

## Keep it for next time
Aliases disappear when the shell closes. To keep one, add it to `~/.profile`, a file the shell reads every time it starts:

    echo "alias ll='ls -l'" >> ~/.profile

Open a new terminal tab with **+** and try `ll` there.

```check
run: grep -q "alias ll=" ~/.profile
hint: Use >> (add to the end), not > (which would replace the whole file).
solution: echo "alias ll='ls -l'" >> ~/.profile
```
