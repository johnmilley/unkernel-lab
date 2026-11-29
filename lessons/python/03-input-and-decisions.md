---
title: Input and decisions
---
Programs get more interesting when they react to the person using them. In this lesson your programs ask questions and make decisions.

Work in your Python folder: `cd ~/python`

```setup
mkdir -p ~/python
```

## Ask a question
`input()` shows a question, waits for the user to type an answer, and gives you what they typed. Create `greet.py`:

```python
name = input("What's your name? ")
print("Nice to meet you,", name)
```

Run it with `python3 greet.py` and answer the question.

```check
run: echo Kai | python3 ~/python/greet.py | grep -q 'Kai'
solution: cd ~/python
solution: printf '%s\n' 'name = input("What'"'"'s your name? ")' 'print("Nice to meet you,", name)' > greet.py
solution: python3 greet.py
solution: Kai
```

## Numbers from input
`input()` always gives you **text**. To do maths, turn it into a whole number with `int()`. Create `age.py`, which asks for an age and prints how old the person will be next year:

```python
age = int(input("How old are you? "))
print("Next year you will be", age + 1)
```

```check
run: echo 14 | python3 ~/python/age.py | grep -q 15
hint: What happens if you leave out int()? Try it and read the error.
solution: printf '%s\n' 'age = int(input("How old are you? "))' 'print("Next year you will be", age + 1)' > age.py
solution: python3 age.py
solution: 14
```

## Make a decision
`if` runs code only when something is true; `else` runs when it isn't. The indented lines belong to the `if` or `else` above them. Write `guess.py`: the secret number is 7. Print `Correct!` if the user guesses 7, and `Wrong!` otherwise.

```python
guess = int(input("Guess my number: "))
if guess == 7:
    print("Correct!")
else:
    print("Wrong!")
```

Note the **two** equals signs: `=` stores a value, `==` compares two values.

```check
run: echo 7 | python3 ~/python/guess.py | grep -q 'Correct!' && echo 3 | python3 ~/python/guess.py | grep -q 'Wrong!'
solution: printf '%s\n' 'guess = int(input("Guess my number: "))' 'if guess == 7:' '    print("Correct!")' 'else:' '    print("Wrong!")' > guess.py
solution: python3 guess.py
solution: 7
```

## Arguments from the command line
Programs can also take **arguments**, like `ls` does. They arrive in the list `sys.argv`; `sys.argv[1]` is the first one. Write `shout.py` so that `python3 shout.py hello` prints `HELLO`:

```python
import sys
print(sys.argv[1].upper())
```

```check
run: python3 ~/python/shout.py quiet | grep -qx QUIET
solution: printf '%s\n' 'import sys' 'print(sys.argv[1].upper())' > shout.py
solution: python3 shout.py hello
```
