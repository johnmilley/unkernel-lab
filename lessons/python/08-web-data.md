---
title: Data from the web
---
Programs often get their data from the web. Python's `urllib.request` fetches URLs, and the `json` module turns JSON text into lists and dictionaries you already know how to use.

Your machine can reach the lab's practice API, `api.lab`. Open `api.lab` in the **Browser** window to see what it offers.

    cd ~/python

```setup
mkdir -p ~/python
```

## Fetch a page
Create `fetch.py`:

```python
from urllib.request import urlopen

with urlopen("http://api.lab/hello") as response:
    text = response.read().decode()
print(text)
```

`read()` gives raw **bytes**, and `.decode()` turns them into text. Run it.

```check
output: Hello from api\.lab!
solution: cd ~/python
solution: printf '%s\n' 'from urllib.request import urlopen' 'with urlopen("http://api.lab/hello") as response:' '    text = response.read().decode()' 'print(text)' > fetch.py
solution: python3 fetch.py
```

## Read JSON
`http://api.lab/users` answers with a JSON list of users. `json.load()` turns it into a Python list of dicts. Create `users.py`:

```python
import json
from urllib.request import urlopen

with urlopen("http://api.lab/users") as response:
    users = json.load(response)

for user in users:
    print(user["name"], "scored", user["score"])
```

```check
output: Alex Chen scored 95
solution: printf '%s\n' 'import json' 'from urllib.request import urlopen' 'with urlopen("http://api.lab/users") as response:' '    users = json.load(response)' 'for user in users:' '    print(user["name"], "scored", user["score"])' > users.py
solution: python3 users.py
```

## Find the lowest score
`min()` finds the smallest item. With `key=`, you tell it **what** to compare. Add this to the end of `users.py`:

```python
lowest = min(users, key=lambda user: user["score"])
print("Lowest:", lowest["name"], "from", lowest["city"])
```

(`lambda user: user["score"]` is a tiny function without a name.) Which **city** is the user with the lowest score from?

```check
answer: Lagos
solution: printf '%s\n' 'lowest = min(users, key=lambda user: user["score"])' 'print("Lowest:", lowest["name"], "from", lowest["city"])' >> users.py
solution: python3 users.py
```

## A weather report
`http://api.lab/weather?city=Paris` gives (made-up) weather for any city. Write `weather.py` that prints a line for **Paris**, **Tokyo** and **Lima**:

```python
import json
from urllib.request import urlopen

for city in ["Paris", "Tokyo", "Lima"]:
    with urlopen("http://api.lab/weather?city=" + city) as response:
        w = json.load(response)
    print(f"{city}: {w['condition']}, {w['temperature_c']}°C")
```

```check
run: cd ~/python && out=$(python3 weather.py) && echo "$out" | grep -q '^Paris: snowy' && echo "$out" | grep -q '^Tokyo' && echo "$out" | grep -q '^Lima'
solution: printf '%s\n' 'import json' 'from urllib.request import urlopen' 'for city in ["Paris", "Tokyo", "Lima"]:' '    with urlopen("http://api.lab/weather?city=" + city) as response:' '        w = json.load(response)' '    print(f"{city}: {w['"'"'condition'"'"']}, {w['"'"'temperature_c'"'"']}°C")' > weather.py
solution: python3 weather.py
```
