---
title: Wildcards
---
Typing file names one at a time gets slow. **Wildcards** let you describe many names at once:

- `*` matches any number of any characters, so `*.txt` means every name ending in `.txt`
- `?` matches exactly one character, so `file?.txt` matches `file1.txt` but not `file10.txt`

```
cd ~/lab/wild
```

```setup
rm -rf ~/lab/wild
mkdir -p ~/lab/wild
cd ~/lab/wild
for n in alpha beta gamma delta; do echo "$n" > "$n.txt"; done
for n in mon tue wed thu fri sat; do echo "log for $n" > "$n.log"; done
for n in cat dog fish; do echo "$n picture" > "$n.jpg"; done
i=1; while [ $i -le 10 ]; do echo "data $i" > "report$i.csv"; i=$((i+1)); done
echo "summary" > report-summary.csv
```

## List only text files
Run `ls` to see everything in `~/lab/wild`. Then list just the `.txt` files:

    ls *.txt

```check
ran: ls .*\*\.txt.*
solution: cd ~/lab/wild
solution: ls *.txt
```

## Count the logs
How many `.log` files are in `~/lab/wild`?

```check
answer: 6|six
hint: ls *.log
solution: ls *.log
```

## Move many files at once
Make a directory called `logs` and move **all** the `.log` files into it with one `mv` command.

```check
run: cd ~/lab/wild && [ "$(ls logs/*.log | wc -l)" -eq 6 ] && ! ls *.log
hint: mkdir logs, then mv *.log logs/
solution: mkdir logs
solution: mv *.log logs/
```

## Be precise with ?
Delete `report1.csv` through `report9.csv` with a single `rm` command, but **keep** `report10.csv` and `report-summary.csv`.

Tip: run `ls` with your pattern first to preview exactly what will match, *then* use `rm`.

```check
run: cd ~/lab/wild && ! ls report?.csv && test -f report10.csv && test -f report-summary.csv
hint: report?.csv matches "report", then exactly one character, then ".csv"
solution: ls report?.csv
solution: rm report?.csv
```
