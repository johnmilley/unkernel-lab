---
title: Shell scripts
---
A **shell script** is a file of commands, with the same variables, `if` and loops you can type at the prompt. Scripts are how people automate boring jobs.

Write each script with `edit` (or nano) in `~/tools`, and run it with `sh NAME.sh`.

```setup
mkdir -p ~/tools
rm -rf ~/tools/photos
mkdir -p ~/tools/photos
for n in beach cat party sunset; do echo "photo of $n" > ~/tools/photos/$n.JPG; done
```

## Arguments
Inside a script, `$1` is the first argument, `$2` the second, and so on. Create `greet.sh`:

```sh
#!/bin/sh
echo "Hello, $1!"
```

Run it: `sh greet.sh Sam`

```check
run: sh ~/tools/greet.sh Sam | grep -qx 'Hello, Sam!'
solution: cd ~/tools
solution: printf '%s\n' '#!/bin/sh' 'echo "Hello, $1!"' > greet.sh
solution: sh greet.sh Sam
```

## Decisions with if
`[ -e FILE ]` tests whether a file exists. Create `checkfile.sh`, which prints `exists` or `missing` for the file it's given:

```sh
#!/bin/sh
if [ -e "$1" ]; then
    echo "exists"
else
    echo "missing"
fi
```

Try it on a file that exists and one that doesn't.

```check
run: cd ~/tools && sh checkfile.sh greet.sh | grep -qx exists && sh checkfile.sh nope.txt | grep -qx missing
hint: The spaces inside [ ] matter: [ -e "$1" ]
solution: printf '%s\n' '#!/bin/sh' 'if [ -e "$1" ]; then' '    echo "exists"' 'else' '    echo "missing"' 'fi' > checkfile.sh
solution: sh checkfile.sh greet.sh
```

## Repeat with for
Create `count.sh`, which prints the numbers 1 to 5, one per line, using a `for` loop:

```sh
#!/bin/sh
for i in 1 2 3 4 5; do
    echo "$i"
done
```

```check
run: [ "$(sh ~/tools/count.sh | tr '\n' ' ')" = "1 2 3 4 5 " ]
solution: printf '%s\n' '#!/bin/sh' 'for i in 1 2 3 4 5; do' '    echo "$i"' 'done' > count.sh
solution: sh count.sh
```

## Automate a boring job
`~/tools/photos` has photos ending in `.JPG` (capitals). Write `rename.sh` to rename all of them to end in `.jpg`, and run it **inside** the photos folder. `${f%.JPG}` is the file name with `.JPG` cut off the end:

```sh
#!/bin/sh
for f in *.JPG; do
    mv "$f" "${f%.JPG}.jpg"
    echo "renamed $f"
done
```

```check
run: cd ~/tools/photos && ! ls *.JPG && [ "$(ls *.jpg | wc -l)" -eq 4 ]
hint: cd ~/tools/photos, then sh ../rename.sh
solution: printf '%s\n' '#!/bin/sh' 'for f in *.JPG; do' '    mv "$f" "${f%.JPG}.jpg"' '    echo "renamed $f"' 'done' > rename.sh
solution: cd photos
solution: sh ../rename.sh
solution: cd ..
```
