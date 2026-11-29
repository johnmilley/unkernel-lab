---
title: Drawing pixels
---
Time to draw! You'll write Python programs that write straight into `/dev/fb0`.

Two facts from the last lesson are all you need:

- each pixel is 4 bytes: **blue, green, red**, unused
- the pixel at column `x`, row `y` starts at byte `(y * 640 + x) * 4`

Each program ends with `input()`, so the picture stays on screen until you press Enter in the terminal.

```setup
mkdir -p ~/gfx
```

## Fill the screen
Create `~/gfx/fill.py`:

```python
W, H = 640, 480
fb = open("/dev/fb0", "r+b")

blue = bytes([255, 0, 0, 0])      # blue, green, red, unused
fb.write(blue * (W * H))          # one blue pixel, repeated for every pixel
fb.flush()

input("Press Enter to finish ")
```

Run it with `python3 fill.py`. The Display window turns blue. Leave it running until the task is ticked, then press Enter.

```check
event: display
pixel: 10 10 #0000ff
solution: cd ~/gfx
solution: printf '%s\n' 'W, H = 640, 480' 'fb = open("/dev/fb0", "r+b")' 'blue = bytes([255, 0, 0, 0])' 'fb.write(blue * (W * H))' 'fb.flush()' 'input("Press Enter to finish ")' > fill.py
solution: python3 fill.py
solution: wait: 1500
```

## Draw a rectangle
To draw a shape, jump to the right place with `seek()` before writing. Create `rect.py`, which clears the screen to black and draws a red rectangle 200 pixels wide and 100 tall, with its corner at (100, 100):

```python
W, H = 640, 480
fb = open("/dev/fb0", "r+b")

def color(r, g, b):
    return bytes([b, g, r, 0])

fb.write(color(0, 0, 0) * (W * H))            # clear to black
for y in range(100, 200):                     # each row of the rectangle
    fb.seek((y * W + 100) * 4)                # jump to (100, y)
    fb.write(color(255, 0, 0) * 200)          # 200 red pixels
fb.flush()

input("Press Enter to finish ")
```

```check
pixel: 200 150 #ff0000
pixel: 50 50 #000000
solution:
solution: printf '%s\n' 'W, H = 640, 480' 'fb = open("/dev/fb0", "r+b")' 'def color(r, g, b):' '    return bytes([b, g, r, 0])' 'fb.write(color(0, 0, 0) * (W * H))' 'for y in range(100, 200):' '    fb.seek((y * W + 100) * 4)' '    fb.write(color(255, 0, 0) * 200)' 'fb.flush()' 'input("Press Enter to finish ")' > rect.py
solution: python3 rect.py
solution: wait: 1500
```

## A gradient
Colors are just numbers from 0 to 255, so you can calculate them. Create `gradient.py`, where each column's red goes from 0 at the left edge to 255 at the right:

```python
W, H = 640, 480
fb = open("/dev/fb0", "r+b")

def color(r, g, b):
    return bytes([b, g, r, 0])

row = b"".join(color(x * 255 // (W - 1), 0, 0) for x in range(W))
fb.write(row * H)                             # the same row, H times
fb.flush()

input("Press Enter to finish ")
```

Try changing it: put `x * 255 // (W - 1)` in the green or blue position too.

```check
pixel: 2 240 #000000
pixel: 637 240 #ff0000
pixel: 320 240 #800000
solution:
solution: printf '%s\n' 'W, H = 640, 480' 'fb = open("/dev/fb0", "r+b")' 'def color(r, g, b):' '    return bytes([b, g, r, 0])' 'row = b"".join(color(x * 255 // (W - 1), 0, 0) for x in range(W))' 'fb.write(row * H)' 'fb.flush()' 'input("Press Enter to finish ")' > gradient.py
solution: python3 gradient.py
solution: wait: 2500
```

## Your own picture
Draw anything you like: a flag, a target, a smiley. The only rule: the pixel in the very **center** of the screen (320, 240) must be **white** (red, green and blue all 255).

```check
pixel: 320 240 #ffffff
hint: Start from rect.py and change the colors and positions.
solution:
solution: printf '%s\n' 'W, H = 640, 480' 'fb = open("/dev/fb0", "r+b")' 'def color(r, g, b):' '    return bytes([b, g, r, 0])' 'fb.write(color(0, 0, 80) * (W * H))' 'for y in range(200, 280):' '    fb.seek((y * W + 280) * 4)' '    fb.write(color(255, 255, 255) * 80)' 'fb.flush()' 'input("Press Enter to finish ")' > picture.py
solution: python3 picture.py
solution: wait: 1500
solution:
```
