---
title: Modules and a small project
---
Python comes with many **modules**: ready-made code you can `import`. You can also split your own programs into modules.

    cd ~/python

```setup
mkdir -p ~/python
cat > ~/python/story.txt <<'P'
Once upon a time a dragon lived on a hill. The dragon was lonely, so the dragon
wrote letters. A dragon writes slowly, because a dragon has claws.
One day a knight read a letter from the dragon and laughed. The knight wrote back.
Now the dragon and the knight write every week, and the dragon is never lonely.
P
```

## Roll a die
The `random` module makes random choices. Write `dice.py` that prints a random whole number from 1 to 6:

```python
import random
print(random.randint(1, 6))
```

Run it a few times. Press <kbd>↑</kbd> and <kbd>Enter</kbd> to repeat quickly.

```check
run: cd ~/python && for i in 1 2 3 4 5 6 7 8 9 10; do python3 dice.py; done | grep -qvxE '[1-6]' && exit 1; [ "$(for i in 1 2 3 4 5 6 7 8 9 10; do python3 dice.py; done | sort -u | wc -l)" -ge 2 ]
solution: cd ~/python
solution: printf '%s\n' 'import random' 'print(random.randint(1, 6))' > dice.py
solution: python3 dice.py
```

## Make your own module
A **function** is a named piece of code you can reuse. Put one in `helpers.py`:

```python
def shout(text):
    return text.upper() + "!"
```

Then use it from another file, `main.py`:

```python
import helpers
print(helpers.shout("modules work"))
```

Run `python3 main.py`.

```check
run: cd ~/python && python3 main.py | grep -qx 'MODULES WORK!'
solution: printf '%s\n' 'def shout(text):' '    return text.upper() + "!"' > helpers.py
solution: printf '%s\n' 'import helpers' 'print(helpers.shout("modules work"))' > main.py
solution: python3 main.py
```

## Count the words
`story.txt` is a short story. Write `wordcount.py` that finds the **most common word**. The `collections` module has a `Counter` that does the counting for you:

```python
from collections import Counter
words = open("story.txt").read().lower().replace(".", "").replace(",", "").split()
print(Counter(words).most_common(3))
```

Which word appears most often?

```check
answer: dragon
solution: printf '%s\n' 'from collections import Counter' 'words = open("story.txt").read().lower().replace(".", "").replace(",", "").split()' 'print(Counter(words).most_common(3))' > wordcount.py
solution: python3 wordcount.py
```
