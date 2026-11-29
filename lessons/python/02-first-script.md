---
title: Your first script
---
Typing into `>>>` is great for experiments, but it's forgotten when you leave. Real programs are saved in **files** (scripts) that you can run again and again.

To write a file, type `edit` and a file name. The file opens in the **Editor** window:

    edit hello.py

Type your code there, press <kbd>Ctrl</kbd>+<kbd>S</kbd> to save, then come back to the terminal to run it. (If you know `nano`, that works too.)

```setup
mkdir -p ~/python
cat > ~/python/broken.py <<'P'
pirnt("I am fixed!"
P
```

## Write hello.py
Go to your Python folder and open a new file:

    cd ~/python
    edit hello.py

Write this line in the Editor and save it with <kbd>Ctrl</kbd>+<kbd>S</kbd>:

```python
print("Hello, world!")
```

```check
run: grep -q 'print' ~/python/hello.py
hint: Don't forget to save (Ctrl+S). The title of the Editor shows a dot while there are unsaved changes.
solution: cd ~/python
solution: echo 'print("Hello, world!")' > hello.py
```

## Run it
Back in the terminal, ask Python to run your file:

    python3 hello.py

```check
output: ^Hello, world!$
solution: python3 hello.py
```

## Make it longer
Add two more lines to `hello.py`: one that prints your name, and one that prints the answer to a sum, like `print(12 * 12)`. Save and run it again. A script runs from top to bottom, one line at a time.

```check
run: [ "$(python3 ~/python/hello.py | wc -l)" -ge 3 ]
solution: echo 'print("My name is Ada")' >> hello.py
solution: echo 'print(12 * 12)' >> hello.py
solution: python3 hello.py
```

## Fix a broken program
Someone wrote `broken.py`, but it doesn't work. Run it and read the error message:

    python3 broken.py

Error messages tell you *where* the problem is (the line number) and *what* kind of problem it is. Open it with `edit broken.py`, fix it, and run it until it prints `I am fixed!`

```check
run: python3 ~/python/broken.py 2>/dev/null | grep -qx 'I am fixed!'
hint: There are two mistakes: a misspelled function name, and a missing bracket.
solution: python3 broken.py
solution: echo 'print("I am fixed!")' > broken.py
solution: python3 broken.py
```
