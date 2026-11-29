---
title: Files and loops
---
Programs often read data from files, work through it line by line, and write results to another file. `scores.csv` in your Python folder has a list of names and test scores. Look at it first:

    cd ~/python
    cat scores.csv

```setup
mkdir -p ~/python
cat > ~/python/scores.csv <<'P'
Alex,95
Sam,82
Robin,77
Jordan,88
Kai,91
Mia,64
Noah,70
Lena,79
Omar,85
Zoe,54
P
```

## Read a file line by line
A `for` loop repeats its indented lines once for each item. Looping over an open file gives you one line at a time. Write `read_scores.py`:

```python
for line in open("scores.csv"):
    name, score = line.strip().split(",")
    print(name, "scored", score)
```

`strip()` removes the newline at the end of the line, and `split(",")` cuts the line at the comma.

```check
run: cd ~/python && python3 read_scores.py | grep -q 'Robin scored 77'
solution: cd ~/python
solution: printf '%s\n' 'for line in open("scores.csv"):' '    name, score = line.strip().split(",")' '    print(name, "scored", score)' > read_scores.py
solution: python3 read_scores.py
```

## Add things up
Write `average.py` that prints the **average** score. Keep a running total and a count as you loop, then divide at the end:

```python
total = 0
count = 0
for line in open("scores.csv"):
    name, score = line.strip().split(",")
    total = total + int(score)
    count = count + 1
print("Average:", total / count)
```

What's the average?

```check
answer: 78\.5
run: cd ~/python && python3 average.py | grep -q '78\.5'
solution: printf '%s\n' 'total = 0' 'count = 0' 'for line in open("scores.csv"):' '    name, score = line.strip().split(",")' '    total = total + int(score)' '    count = count + 1' 'print("Average:", total / count)' > average.py
solution: python3 average.py
```

## Write a file
Now write a program that creates `passed.txt`, containing the names of everyone who scored **80 or more**, one per line. Open a file for writing with `open("passed.txt", "w")` and use its `write()` method:

```python
out = open("passed.txt", "w")
for line in open("scores.csv"):
    name, score = line.strip().split(",")
    if int(score) >= 80:
        out.write(name + "\n")
out.close()
```

Run it, then check the result with `cat passed.txt`.

```check
run: [ "$(sort ~/python/passed.txt | tr '\n' ' ')" = "Alex Jordan Kai Omar Sam " ]
hint: The "\n" adds a new line after each name.
solution: printf '%s\n' 'out = open("passed.txt", "w")' 'for line in open("scores.csv"):' '    name, score = line.strip().split(",")' '    if int(score) >= 80:' '        out.write(name + "\n")' 'out.close()' > passed.py
solution: python3 passed.py
solution: cat passed.txt
```
