---
title: Loops, functions and case
---
Three more tools make shell scripts much more capable: reading a file **line by line**, **functions** you can reuse, and **case** for choosing between many options.

Write each script with `edit` (or nano), then run it with `sh`.

    cd ~/tools/more

```setup
rm -rf ~/tools/more
mkdir -p ~/tools/more
cd ~/tools/more
printf '%s\n' Ana Ben Cleo Dev Eli > names.txt
touch NOTES.TXT TODO.TXT README.TXT
```

## Read a file line by line
`while read` runs its loop once for each line, with the line in a variable. Create `greet.sh`:

```sh
while read -r name; do
    echo "Hello, $name!"
done < names.txt
```

The `< names.txt` at the end feeds the file into the loop. Run it: `sh greet.sh`

```check
run: cd ~/tools/more && [ "$(sh greet.sh | grep -c '^Hello, ')" -eq 5 ]
solution: cd ~/tools/more
solution: printf '%s\n' 'while read -r name; do' '    echo "Hello, $name!"' 'done < names.txt' > greet.sh
solution: sh greet.sh
```

## Write a function
A function is a name for a few commands. Inside it, `$1` is its first argument, just like in a script. `$(( ))` does arithmetic. Create `math.sh`:

```sh
square() {
    echo $(( $1 * $1 ))
}

square 7
square 12
```

Run it. It should print 49 and 144.

```check
run: cd ~/tools/more && sh math.sh | grep -qx 49 && sh math.sh | grep -qx 144
solution: printf '%s\n' 'square() {' '    echo $(( $1 * $1 ))' '}' 'square 7' 'square 12' > math.sh
solution: sh math.sh
```

## Choose with case
`case` compares a value against patterns (with wildcards) and runs the first branch that matches. `*)` catches everything else. Create `kind.sh`:

```sh
case "$1" in
    *.jpg|*.png) echo "image" ;;
    *.txt|*.md)  echo "text" ;;
    *)           echo "something else" ;;
esac
```

Try it: `sh kind.sh cat.png`, `sh kind.sh notes.txt`, `sh kind.sh song.mp3`

```check
run: cd ~/tools/more && [ "$(sh kind.sh a.png)" = image ] && [ "$(sh kind.sh b.txt)" = text ] && [ "$(sh kind.sh c.zip)" = "something else" ]
solution: printf '%s\n' 'case "$1" in' '    *.jpg|*.png) echo "image" ;;' '    *.txt|*.md)  echo "text" ;;' '    *)           echo "something else" ;;' 'esac' > kind.sh
solution: sh kind.sh cat.png
```

## Rename many files
Three files have shouting names ending in `.TXT`. `${f%.TXT}` is the value of `f` with `.TXT` cut off the end. Rename them all to end in `.txt`:

    for f in *.TXT; do mv "$f" "${f%.TXT}.txt"; done

Check with `ls`.

```check
run: cd ~/tools/more && ! ls *.TXT >/dev/null 2>&1 && [ -e NOTES.txt ] && [ -e TODO.txt ] && [ -e README.txt ]
hint: The quotes around "$f" keep names with spaces in one piece. A good habit.
solution: for f in *.TXT; do mv "$f" "${f%.TXT}.txt"; done
solution: ls
```
