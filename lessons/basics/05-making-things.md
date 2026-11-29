---
title: Making things
---
Time to create your own directories and files. Start from your `lab` directory:

    cd ~/lab

## Make a directory
`mkdir` **m**a**k**es a **dir**ectory. Create one called `projects`:

    mkdir projects

```check
run: test -d ~/lab/projects
hint: Make sure you're in ~/lab first (check with pwd).
solution: cd ~/lab
solution: mkdir projects
```

## Make several levels at once
Try to make `projects/website/css` with plain `mkdir`. It fails, because `website` doesn't exist yet. Add `-p` (for **p**arents) and every missing directory along the way gets created:

    mkdir -p projects/website/css

```check
run: test -d ~/lab/projects/website/css
solution: mkdir -p projects/website/css
```

## Make an empty file
`touch` creates an empty file (or updates the date on one that already exists). Create `index.html` inside `website`:

    touch projects/website/index.html

Check it worked with `ls projects/website`.

```check
run: test -f ~/lab/projects/website/index.html
solution: touch projects/website/index.html
```

## Write text into a file
The `>` symbol sends a command's output into a file instead of the screen:

    echo "My first note" > projects/notes.txt

Then `cat projects/notes.txt` to see it. Be careful: `>` **replaces** whatever was in the file before.

```check
run: test -s ~/lab/projects/notes.txt
solution: echo "My first note" > projects/notes.txt
```

## Add to a file
`>>` **adds** to the end of a file instead of replacing it. Add a second line to `notes.txt`, then `cat` it to see both lines:

    echo "My second note" >> projects/notes.txt

```check
run: [ "$(wc -l < ~/lab/projects/notes.txt)" -ge 2 ]
hint: Use two > symbols: >>
solution: echo "My second note" >> projects/notes.txt
```
