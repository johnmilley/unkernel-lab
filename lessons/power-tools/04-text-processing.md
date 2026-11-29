---
title: Slicing text
---
Lots of data is plain text with one record per line, like **CSV** files (comma-separated values). A few small tools can slice it any way you like. Look at the data first:

    cd ~/tools/data
    cat grades.csv

```setup
mkdir -p ~/tools/data
cat > ~/tools/data/grades.csv <<'P'
name,subject,score
Alex,math,90
Alex,art,75
Sam,math,62
Sam,art,88
Robin,math,71
Robin,art,95
Jordan,math,84
Jordan,art,67
P
```

## Cut out a column
`cut -d, -f1` splits each line at commas (**d**elimiter) and keeps **f**ield 1. `tail -n +2` skips the first line (the header). Save just the names, without the header, into `names.txt`:

    tail -n +2 grades.csv | cut -d, -f1 > names.txt

```check
run: cd ~/tools/data && [ "$(cat names.txt)" = "$(tail -n +2 grades.csv | cut -d, -f1)" ]
solution: cd ~/tools/data
solution: tail -n +2 grades.csv | cut -d, -f1 > names.txt
```

## Translate characters
`tr` replaces characters. Shout the whole file in capitals:

    tr a-z A-Z < grades.csv

(`<` feeds a file into a command's input.)

```check
output: ^NAME,SUBJECT,SCORE$
solution: tr a-z A-Z < grades.csv
```

## Search and replace with sed
`sed 's/OLD/NEW/'` replaces text on each line. Your school calls it "maths". Make a copy called `fixed.csv` with every `math` changed to `maths`:

    sed 's/,math,/,maths,/' grades.csv > fixed.csv

```check
run: cd ~/tools/data && [ "$(grep -c ',maths,' fixed.csv)" -eq 4 ] && ! grep -q ',math,' fixed.csv
solution: sed 's/,math,/,maths,/' grades.csv > fixed.csv
```

## Calculate with awk
`awk` is a little language for columns. `-F,` splits at commas, `$3` is the third field, `NR > 1` skips the header, and the `END` block runs after the last line. What's the **average** score?

    awk -F, 'NR > 1 { total += $3; n++ } END { print total / n }' grades.csv

```check
answer: 79(\.0+)?
solution: awk -F, 'NR > 1 { total += $3; n++ } END { print total / n }' grades.csv
```

## Your turn: who did best in art?
Combine what you've learned: show only the `art` lines, sorted by score with the highest first. Who has the top art score?

    grep ',art,' grades.csv | sort -t, -k3 -n -r

```check
answer: robin
solution: grep ',art,' grades.csv | sort -t, -k3 -n -r
```
