---
title: "A game: how fast are you?"
---
Time to make a game! The screen turns **red**. After a random wait, it turns **green**, and you press <kbd>Space</kbd> as fast as you can. Press too early and you lose the round.

A game needs to do two things at once: keep time **and** watch the keyboard. `select()` helps here: it waits for a key, but only up to a time limit you choose.

As before, click the **Display** window so your keys go to the game.

    cd ~/gfx

```setup
mkdir -p ~/gfx
```

## One round
Create `reaction.py`:

```python
import os, random, select, struct, time

W, H = 640, 480
fb = open("/dev/fb0", "r+b")
kbd = os.open("/dev/input/event0", os.O_RDONLY | os.O_NONBLOCK)
EVENT = struct.Struct("llHHi")

def fill(r, g, b):
    fb.seek(0)
    fb.write(bytes([b, g, r, 0]) * (W * H))
    fb.flush()

def wait_for_key(seconds):
    # The code of the next key pressed, or None if none in time.
    end = time.time() + seconds
    while time.time() < end:
        ready, _, _ = select.select([kbd], [], [], end - time.time())
        if not ready:
            break
        _, _, kind, code, value = EVENT.unpack(os.read(kbd, EVENT.size))
        if kind == 1 and value == 1:
            return code
    return None

def play_round():
    fill(200, 0, 0)                                    # red: wait...
    if wait_for_key(random.uniform(1.5, 3.0)) is not None:
        print("Too soon! Wait for green.")
        return None
    fill(0, 200, 0)                                    # green: go!
    start = time.time()
    if wait_for_key(5) is None:
        print("Too slow!")
        return None
    ms = round((time.time() - start) * 1000)
    print(f"Reaction time: {ms} ms")
    return ms

print("Click the Display. Press Space when it turns green!")
play_round()
fill(0, 0, 0)
```

Run `python3 reaction.py`, click the Display, and play. Most people take 200 to 300 ms.

```check
event: key
output: Reaction time: [0-9]+ ms
solution: cd ~/gfx
solution: printf '%s\n' 'import os, random, select, struct, time' 'W, H = 640, 480' 'fb = open("/dev/fb0", "r+b")' 'kbd = os.open("/dev/input/event0", os.O_RDONLY | os.O_NONBLOCK)' 'EVENT = struct.Struct("llHHi")' 'def fill(r, g, b):' '    fb.seek(0)' '    fb.write(bytes([b, g, r, 0]) * (W * H))' '    fb.flush()' 'def wait_for_key(seconds):' '    end = time.time() + seconds' '    while time.time() < end:' '        ready, _, _ = select.select([kbd], [], [], end - time.time())' '        if not ready:' '            break' '        _, _, kind, code, value = EVENT.unpack(os.read(kbd, EVENT.size))' '        if kind == 1 and value == 1:' '            return code' '    return None' 'def play_round():' '    fill(200, 0, 0)' '    if wait_for_key(random.uniform(1.5, 3.0)) is not None:' '        print("Too soon! Wait for green.")' '        return None' '    fill(0, 200, 0)' '    start = time.time()' '    if wait_for_key(5) is None:' '        print("Too slow!")' '        return None' '    ms = round((time.time() - start) * 1000)' '    print(f"Reaction time: {ms} ms")' '    return ms' 'print("Click the Display. Press Space when it turns green!")' 'play_round()' 'fill(0, 0, 0)' > reaction.py
solution: python3 reaction.py
solution: wait: 3500
solution: key: Space
solution: wait: 500
```

## Best of three
One round is luck. Replace the last two lines of `reaction.py` (`play_round()` and `fill(0, 0, 0)`) with a loop that plays three rounds and keeps the good times in a list:

```python
times = []
for n in range(3):
    print("Round", n + 1)
    ms = play_round()
    if ms is not None:
        times.append(ms)
fill(0, 0, 0)
if times:
    print(f"Best: {min(times)} ms, average: {sum(times) // len(times)} ms")
else:
    print("No good rounds. Try again!")
```

```check
output: Best: [0-9]+ ms
solution: sed -i '/^play_round()$/d; /^fill(0, 0, 0)$/d' reaction.py
solution: printf '%s\n' 'times = []' 'for n in range(3):' '    print("Round", n + 1)' '    ms = play_round()' '    if ms is not None:' '        times.append(ms)' 'fill(0, 0, 0)' 'if times:' '    print(f"Best: {min(times)} ms, average: {sum(times) // len(times)} ms")' 'else:' '    print("No good rounds. Try again!")' >> reaction.py
solution: python3 reaction.py
solution: wait: 3500
solution: key: Space
solution: wait: 3500
solution: key: Space
solution: wait: 3500
solution: key: Space
solution: wait: 500
```

## Make it yours
Change the game. Some ideas:

- show a **blue** screen for "too soon" (change `fill` calls)
- make the wait between 1 and 5 seconds
- play 5 rounds instead of 3

When you've changed something, run it again and play a round.

```check
run: ! grep -q 'random.uniform(1.5, 3.0)' ~/gfx/reaction.py || ! grep -q 'range(3)' ~/gfx/reaction.py || [ "$(grep -c 'fill(' ~/gfx/reaction.py)" -gt 4 ]
ran: python3 +reaction\.py
hint: Any change counts: the waiting time, the number of rounds, or the colors.
solution: sed -i 's/range(3)/range(5)/' reaction.py
solution: python3 reaction.py
solution: wait: 3500
solution: key: Space
solution: wait: 3500
solution: key: Space
solution: wait: 3500
solution: key: Space
solution: wait: 3500
solution: key: Space
solution: wait: 3500
solution: key: Space
solution: wait: 500
```
