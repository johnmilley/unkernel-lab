---
title: Moving around
---
`cd` (**c**hange **d**irectory) moves you into another directory. Your prompt shows where you are: `~` is short for your home directory.

```setup
mkdir -p ~/lab/city/park ~/lab/city/cafe ~/lab/city/library/fiction ~/lab/city/library/science
echo "Ducks: 4" > ~/lab/city/park/ducks.txt
echo "Today's special: tomato soup" > ~/lab/city/cafe/menu.txt
echo "Black holes are regions where gravity is so strong that nothing escapes." > ~/lab/city/library/science/space.txt
echo "Once upon a time..." > ~/lab/city/library/fiction/story.txt
```

## Go to the city
Move into the `city` directory, which is inside `lab`:

    cd lab/city

Then run `ls` to look around.

```check
cwd: ~/lab/city
hint: Make sure you're starting from home (~). Run cd on its own to get back home at any time.
solution: cd ~/lab/city
```

## Go deeper
From `city`, go into the `science` section of the `library`, using a path that starts where you are now (a **relative path**):

    cd library/science

```check
cwd: ~/lab/city/library/science
hint: Directory names are separated by /
solution: cd library/science
```

## Go up one level
`..` means "the directory above this one", called the **parent**. Move up one level:

    cd ..

Where are you now? Check with `pwd`.

```check
cwd: ~/lab/city/library
solution: cd ..
```

## Use Tab to finish names
Type `cd fi` and then press the <kbd>Tab</kbd> key instead of typing the rest. The terminal finishes the name for you! Press <kbd>Enter</kbd> to go into `fiction`.

Professionals press <kbd>Tab</kbd> all the time. It saves typing and prevents typos.

```check
cwd: ~/lab/city/library/fiction
solution: cd fiction
```

## Jump with an absolute path
A path that starts with `/` is an **absolute path**: it starts at the root, so it works from anywhere. Jump to the system's settings directory:

    cd /etc

```check
cwd: /etc
solution: cd /etc
```

## Go home
Run `cd` with nothing after it (or `cd ~`) to return to your home directory from anywhere.

```check
cwd: ~
ran: cd( +~/?)?
solution: cd
```
