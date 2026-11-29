---
title: Functions and errors
---
A **function** packs up a piece of work under a name, so you can use it again and test it on its own. And when things go wrong, Python raises an **exception**: you'll learn to read the error report it prints, and to catch errors you expect.

    cd ~/python

```setup
mkdir -p ~/python
cat > ~/python/broken.py <<'EOF'
def average(numbers):
    total = sum(numbers)
    return total / len(numbers)

print(average([4, 8, 6]))
print(average([]))
print("done")
EOF
```

## Write a function
`def` defines a function, and `return` hands back its answer. Create `shapes.py`:

```python
def area(width, height):
    return width * height

def perimeter(width, height):
    return 2 * (width + height)

print(area(3, 4))
print(perimeter(3, 4))
```

Run it. You should see 12 and 14.

```check
run: cd ~/python && python3 -c 'import shapes; assert shapes.area(5, 2) == 10 and shapes.perimeter(5, 2) == 14'
solution: cd ~/python
solution: printf '%s\n' 'def area(width, height):' '    return width * height' 'def perimeter(width, height):' '    return 2 * (width + height)' 'print(area(3, 4))' 'print(perimeter(3, 4))' > shapes.py
solution: python3 shapes.py
```

## Arguments with defaults
An argument can have a **default** value, used when the caller leaves it out. Create `greet.py`:

```python
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"

print(greet("Sam"))
print(greet("Sam", "Good morning"))
```

`f"..."` is an **f-string**: the parts in `{}` are filled in with values.

```check
run: cd ~/python && python3 -c 'import greet; assert greet.greet("Ana") == "Hello, Ana!" and greet.greet("Ana", "Hi") == "Hi, Ana!"'
solution: printf '%s\n' 'def greet(name, greeting="Hello"):' '    return f"{greeting}, {name}!"' 'print(greet("Sam"))' 'print(greet("Sam", "Good morning"))' > greet.py
solution: python3 greet.py
```

## Read an error report
`broken.py` crashes. Run it:

    python3 broken.py

Python prints a **traceback**: the chain of calls that led to the crash, with the most recent call **last**. The very last line names the kind of error. What kind of error is it?

```check
answer: ZeroDivisionError
hint: The last line of the traceback starts with the error's name, before the colon.
solution: python3 broken.py
```

## Catch an error you expect
Some errors are normal: a person types `abc` when you asked for a number. `try` runs code, and `except` catches a specific error instead of crashing. Create `double.py`:

```python
text = input("Give me a number: ")
try:
    number = int(text)
    print("Double that is", number * 2)
except ValueError:
    print("That's not a number!")
```

Run it twice: once with a number, once with a word.

```check
run: cd ~/python && echo abc | python3 double.py 2>&1 | grep -qi 'not a number' && echo 21 | python3 double.py | grep -q 42
solution: printf '%s\n' 'text = input("Give me a number: ")' 'try:' '    number = int(text)' '    print("Double that is", number * 2)' 'except ValueError:' '    print("That'"'"'s not a number!")' > double.py
solution: python3 double.py
solution: 21
solution: python3 double.py
solution: abc
```
