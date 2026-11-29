---
title: Where am I?
---
Files on a computer live in **folders**, which the terminal calls **directories**. Directories can contain other directories, like boxes inside boxes.

Your terminal is always *inside* one directory, called the **working directory**. When you first open a terminal, you start in your **home directory**.

```setup
mkdir -p ~/lab/music ~/lab/photos ~/lab/school
echo "You found the hidden file! The magic word is: pineapple" > ~/lab/.secret
echo "Remember to practice!" > ~/lab/todo.txt
```

## Print your working directory
`pwd` stands for **p**rint **w**orking **d**irectory. Run it to see where you are.

```check
output: ^/home/user$
solution: pwd
```

The answer, `/home/user`, is a **path**. Read it from left to right: start at the very top (`/`, called the **root**), go into `home`, then into `user`.

## List what's here
`ls` **l**i**s**ts the contents of a directory. Run `ls` by itself to see what's in your home directory.

You can also list a different directory by naming it, without going there: `ls lab`

```check
ran: ls lab/?
hint: Type ls, a space, then lab
solution: ls lab
```

## Find the hidden file
Files whose names start with a dot (`.`) are **hidden**, so `ls` skips them. Add the **option** `-a` (for **a**ll) to see them:

    ls -a lab

Options change how a command behaves. They usually start with `-`.

What is the name of the hidden file in `lab`?

```check
answer: \.?secret
hint: Look for a name starting with a dot. (Ignore . and .. for now; they're special.)
solution: ls -a lab
```

## The long listing
`ls -l` shows a **l**ong listing with extra detail: permissions, owner, size and date. Try it:

    ls -l lab

Lines starting with `d` are directories; lines starting with `-` are regular files.

```check
ran: ls +(-[a-zA-Z]*l[a-zA-Z]*)( .*)?
solution: ls -l lab
```
