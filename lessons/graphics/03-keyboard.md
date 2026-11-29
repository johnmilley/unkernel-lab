---
title: Reading the keyboard
---
The keyboard is a device too: `/dev/input/event0`. Every time a key goes down or up, the kernel puts an **event** there: 24 bytes holding the time, the event's type, the key's code, and whether it went down (1), up (0) or repeats (2).

Keys go to your program while the **Display** window is selected, so click on it before you type.

```setup
mkdir -p ~/gfx
```

## See key codes
Create `~/gfx/keys.py`:

```python
import struct

EVENT = struct.Struct("llHHi")            # time (2 numbers), type, code, value
kbd = open("/dev/input/event0", "rb")
print("Click the Display window, then press keys. Esc quits.")

while True:
    _, _, kind, code, value = EVENT.unpack(kbd.read(EVENT.size))
    if kind == 1 and value == 1:          # kind 1 = a key; value 1 = pressed down
        print("key", code)
        if code == 1:                     # 1 is Esc
            break
```

Run it, click the Display window, and press some keys. Their codes appear in the terminal. What's the code of the <kbd>A</kbd> key?

```check
answer: 30
solution: cd ~/gfx
solution: printf '%s\n' 'import struct' 'EVENT = struct.Struct("llHHi")' 'kbd = open("/dev/input/event0", "rb")' 'print("Click the Display window, then press keys. Esc quits.")' 'while True:' '    _, _, kind, code, value = EVENT.unpack(kbd.read(EVENT.size))' '    if kind == 1 and value == 1:' '        print("key", code)' '        if code == 1:' '            break' > keys.py
solution: python3 keys.py
solution: wait: 1000
solution: key: KeyA
solution: key: Escape
```

## Move a square
Put the screen and the keyboard together. `mover.py` draws a yellow square and moves it with the arrow keys:

```python
import struct

W, H, SIZE = 640, 480, 40
fb = open("/dev/fb0", "r+b")
kbd = open("/dev/input/event0", "rb")
EVENT = struct.Struct("llHHi")
BLACK = bytes([0, 0, 0, 0])
YELLOW = bytes([0, 220, 255, 0])                       # blue, green, red, unused

def square(x, y, color):
    for row in range(y, y + SIZE):
        fb.seek((row * W + x) * 4)
        fb.write(color * SIZE)
    fb.flush()

fb.write(BLACK * (W * H))
x, y = (W - SIZE) // 2, (H - SIZE) // 2
square(x, y, YELLOW)
print("Click the Display window. Arrow keys move, Esc quits.")

MOVES = {103: (0, -20), 108: (0, 20), 105: (-20, 0), 106: (20, 0)}   # up, down, left, right
while True:
    _, _, kind, code, value = EVENT.unpack(kbd.read(EVENT.size))
    if kind != 1 or value == 0:                        # only keys going down (or repeating)
        continue
    if code == 1:
        break
    if code in MOVES:
        square(x, y, BLACK)                            # erase...
        dx, dy = MOVES[code]
        x = min(max(x + dx, 0), W - SIZE)
        y = min(max(y + dy, 0), H - SIZE)
        square(x, y, YELLOW)                           # ...and draw in the new place
```

Run it and move the square all the way into the **top-left corner**.

```check
event: key
pixel: 10 10 #ffdc00
solution: printf '%s\n' 'import struct' 'W, H, SIZE = 640, 480, 40' 'fb = open("/dev/fb0", "r+b")' 'kbd = open("/dev/input/event0", "rb")' 'EVENT = struct.Struct("llHHi")' 'BLACK = bytes([0, 0, 0, 0])' 'YELLOW = bytes([0, 220, 255, 0])' 'def square(x, y, color):' '    for row in range(y, y + SIZE):' '        fb.seek((row * W + x) * 4)' '        fb.write(color * SIZE)' '    fb.flush()' 'fb.write(BLACK * (W * H))' 'x, y = (W - SIZE) // 2, (H - SIZE) // 2' 'square(x, y, YELLOW)' 'MOVES = {103: (0, -20), 108: (0, 20), 105: (-20, 0), 106: (20, 0)}' 'while True:' '    _, _, kind, code, value = EVENT.unpack(kbd.read(EVENT.size))' '    if kind != 1 or value == 0:' '        continue' '    if code == 1:' '        break' '    if code in MOVES:' '        square(x, y, BLACK)' '        dx, dy = MOVES[code]' '        x = min(max(x + dx, 0), W - SIZE)' '        y = min(max(y + dy, 0), H - SIZE)' '        square(x, y, YELLOW)' > mover.py
solution: python3 mover.py
solution: wait: 1000
solution: key: ArrowUp*12
solution: key: ArrowLeft*16
solution: wait: 1000
```

When you're done, press <kbd>Esc</kbd> (with the Display window selected) to quit. Ideas to try: change the colors, the speed, or make the square leave a trail by not erasing it.
