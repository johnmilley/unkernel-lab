---
title: Lists and dictionaries
---
Real programs juggle lots of values. Python has two containers you'll use constantly:

- a **list** keeps values in order: `["pear", "apple", "fig"]`
- a **dictionary** (dict) looks values up by a key: `{"France": "Paris", "Japan": "Tokyo"}`

    cd ~/python

```setup
mkdir -p ~/python
cd ~/python
for f in pizza tacos sushi tacos pizza sushi tacos pizza sushi tacos pizza tacos sushi pizza tacos sushi tacos sushi pizza tacos sushi pizza tacos sushi; do echo $f; done > votes.txt
```

## Make a list
Create `fruits.py`:

```python
fruits = ["pear", "apple", "fig"]
fruits.append("kiwi")          # add to the end
print(len(fruits), "fruits")
print(sorted(fruits))
for fruit in fruits:
    print("I like", fruit)
```

Run it with `python3 fruits.py`.

```check
run: cd ~/python && python3 fruits.py | grep -q '^4 fruits$' && python3 fruits.py | grep -q "I like kiwi"
solution: cd ~/python
solution: printf '%s\n' 'fruits = ["pear", "apple", "fig"]' 'fruits.append("kiwi")' 'print(len(fruits), "fruits")' 'print(sorted(fruits))' 'for fruit in fruits:' '    print("I like", fruit)' > fruits.py
solution: python3 fruits.py
```

## Pick items by position
Items are numbered from **0**. Negative numbers count from the end, and `[1:3]` takes a **slice**. Try these in the interpreter (`python3`, then `exit()` to leave):

```python
fruits = ["pear", "apple", "fig", "kiwi"]
fruits[0]
fruits[-1]
fruits[1:3]
```

Which fruit is `fruits[2]`?

```check
answer: fig
hint: Count from zero: fruits[0] is pear.
solution: python3
solution: type: fruits = ["pear", "apple", "fig", "kiwi"]
solution:
solution: type: fruits[2]
solution:
solution: type: exit()
solution:
```

## Look things up in a dictionary
Create `capitals.py`:

```python
capitals = {"France": "Paris", "Japan": "Tokyo", "Kenya": "Nairobi"}
capitals["Peru"] = "Lima"                 # add a new key
print(capitals["Japan"])
for country, city in capitals.items():
    print(country + ":", city)
```

```check
run: cd ~/python && python3 capitals.py | grep -qx 'Peru: Lima' && python3 capitals.py | grep -qx Tokyo
solution: printf '%s\n' 'capitals = {"France": "Paris", "Japan": "Tokyo", "Kenya": "Nairobi"}' 'capitals["Peru"] = "Lima"' 'print(capitals["Japan"])' 'for country, city in capitals.items():' '    print(country + ":", city)' > capitals.py
solution: python3 capitals.py
```

## Count the votes
The class voted for a lunch, one vote per line in `votes.txt`. A dict is perfect for counting: the key is the food, the value is how many votes it has. Create `votes.py`:

```python
counts = {}
for line in open("votes.txt"):
    food = line.strip()
    counts[food] = counts.get(food, 0) + 1   # 0 if it's not there yet
print(counts)
```

Which food won?

```check
answer: tacos
solution: printf '%s\n' 'counts = {}' 'for line in open("votes.txt"):' '    food = line.strip()' '    counts[food] = counts.get(food, 0) + 1' 'print(counts)' > votes.py
solution: python3 votes.py
```
