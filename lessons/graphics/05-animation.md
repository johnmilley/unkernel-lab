---
title: Animation
---
Movies, games and every moving thing on a screen work the same way: draw a picture, wait a moment, draw a slightly different one. Do it fast enough (around 30 times a second) and your eyes see motion. Each picture is a **frame**.

    cd ~/gfx

```setup
mkdir -p ~/gfx
```

## A bouncing square
Create `bounce.py`. Each time round the loop, it **erases** the square, moves it, bounces it off the edges, and **draws** it again:

```python
import time

W, H, SIZE = 640, 480, 30
fb = open("/dev/fb0", "r+b")
BLACK = bytes([0, 0, 0, 0])
ORANGE = bytes([0, 140, 255, 0])              # blue, green, red, unused

def square(x, y, color):
    for row in range(y, y + SIZE):
        fb.seek((row * W + x) * 4)
        fb.write(color * SIZE)

fb.write(BLACK * (W * H))
x, y = 50, 80          # where the square is
dx, dy = 6, 4          # how far it moves each frame

while True:
    square(x, y, BLACK)                       # erase
    x, y = x + dx, y + dy                     # move
    if x <= 0 or x >= W - SIZE:               # hit the left or right edge
        dx = -dx
    if y <= 0 or y >= H - SIZE:               # hit the top or bottom
        dy = -dy
    x = max(0, min(x, W - SIZE))              # stay on the screen
    y = max(0, min(y, H - SIZE))
    square(x, y, ORANGE)                      # draw
    fb.flush()
    time.sleep(1 / 30)                        # about 30 frames a second
```

Run it with `python3 bounce.py` and watch the Display. Press <kbd>Ctrl</kbd>+<kbd>C</kbd> in the terminal to stop it.

```check
event: display
ran: python3 +bounce\.py
run: grep -q 'time.sleep' ~/gfx/bounce.py
solution: cd ~/gfx
solution: printf '%s\n' 'import time' 'W, H, SIZE = 640, 480, 30' 'fb = open("/dev/fb0", "r+b")' 'BLACK = bytes([0, 0, 0, 0])' 'ORANGE = bytes([0, 140, 255, 0])' 'def square(x, y, color):' '    for row in range(y, y + SIZE):' '        fb.seek((row * W + x) * 4)' '        fb.write(color * SIZE)' 'fb.write(BLACK * (W * H))' 'x, y = 50, 80' 'dx, dy = 6, 4' 'while True:' '    square(x, y, BLACK)' '    x, y = x + dx, y + dy' '    if x <= 0 or x >= W - SIZE:' '        dx = -dx' '    if y <= 0 or y >= H - SIZE:' '        dy = -dy' '    x = max(0, min(x, W - SIZE))' '    y = max(0, min(y, H - SIZE))' '    square(x, y, ORANGE)' '    fb.flush()' '    time.sleep(1 / 30)' > bounce.py
solution: python3 bounce.py
solution: wait: 2000
solution: ^C
```

## Count the frames
How fast is it really? Count frames, and once a second print how many there were. Add two lines **before** the loop:

```python
frames = 0
last = time.time()
```

and these at the **end** of the loop, indented like the other lines in it:

```python
    frames += 1
    if time.time() - last >= 1:
        print("fps:", frames)
        frames = 0
        last = time.time()
```

Run it again. **fps** means frames per second. It will be a bit under 30, because drawing takes time too.

```check
output: ^fps: [0-9]+
solution: sed -i 's/^while True:$/frames = 0\nlast = time.time()\nwhile True:/' bounce.py
solution: printf '%s\n' '    frames += 1' '    if time.time() - last >= 1:' '        print("fps:", frames)' '        frames = 0' '        last = time.time()' >> bounce.py
solution: python3 bounce.py
solution: wait: 2500
solution: ^C
```

## Add gravity
Real balls fall. **Gravity** makes the downward speed grow a little every frame. Add one line inside the loop, right after the `# move` line:

```python
    dy += 1
```

Run it. Now the square falls and bounces like a ball. Try changing `dy += 1` to `dy += 2`, or the starting `dx`.

```check
run: grep -qE '^ +dy \+= *[0-9]' ~/gfx/bounce.py
solution: sed -i 's/^    x, y = x + dx, y + dy$/&\n    dy += 1/' bounce.py
solution: python3 bounce.py
solution: wait: 1500
solution: ^C
```
