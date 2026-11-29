---
title: Version control with git
---
**git** records snapshots of a project over time, called **commits**. You can see what changed, when and why, and get back anything you broke or deleted. Almost every software project uses it.

```setup
rm -rf ~/tools/project
mkdir -p ~/tools/project
printf '%s\n' "# My project" "" "A small project to learn git." > ~/tools/project/README.md
printf '%s\n' '#!/bin/sh' 'echo "Hello from my project"' > ~/tools/project/hello.sh
```

## Start a repository
Turn the `project` folder into a git **repository**:

    cd ~/tools/project
    git init

git creates a hidden `.git` folder where it keeps the history. (See it with `ls -a`.)

```check
run: test -d ~/tools/project/.git
solution: cd ~/tools/project
solution: git init
```

## Tell git who you are
Every commit records who made it. Set your name and email (any email is fine here):

    git config --global user.name "Your Name"
    git config --global user.email "you@example.com"

```check
run: [ -n "$(git config --global user.name)" ] && [ -n "$(git config --global user.email)" ]
solution: git config --global user.name "Ada Student"
solution: git config --global user.email "ada@example.com"
```

## Your first commit
`git status` shows what's changed. Commits are made in two steps: `git add` picks the files, then `git commit` saves the snapshot with a message:

    git status
    git add README.md hello.sh
    git commit -m "First version"

```check
run: [ "$(git -C ~/tools/project rev-list --count HEAD 2>/dev/null)" -ge 1 ]
solution: git status
solution: git add README.md hello.sh
solution: git commit -m "First version"
```

## See a change, commit it
Change the project: add a line to `README.md`, for example with `echo "Now with more words." >> README.md`. Then see exactly what changed, and commit it:

    git diff
    git commit -am "Describe the project better"

(`-a` adds every file git already knows about.) Then look at your history with `git log --oneline`.

```check
run: [ "$(git -C ~/tools/project rev-list --count HEAD 2>/dev/null)" -ge 2 ]
ran: git +diff.*
solution: echo "Now with more words." >> README.md
solution: git diff
solution: git commit -am "Describe the project better"
solution: git log --oneline
```

## Undo a disaster
Delete `README.md` "by accident":

    rm README.md

`git status` notices it's gone. Get it back from the last commit:

    git restore README.md

```check
run: cd ~/tools/project && test -f README.md && [ "$(git rev-list --count HEAD 2>/dev/null)" -ge 2 ] && [ -z "$(git status --porcelain README.md)" ]
ran: git +(restore|checkout).*
solution: rm README.md
solution: git status
solution: git restore README.md
```
