---
title: Making sound
---
Sound is a device too. `/dev/dsp` plays **samples**: numbers describing how far the speaker is pushed out, many thousands of times a second. By default it takes 8000 samples per second, each one byte from 0 to 255, with 128 as silence.

A sine wave that goes up and down 440 times a second sounds like the note A. Turn on your speakers or headphones (the page may ask you to click to turn sound on).

```setup
mkdir -p ~/gfx
```

## Beep
Create `~/gfx/beep.py`, which plays one second of a 440 Hz tone:

```python
import math

RATE = 8000                                   # samples per second
dsp = open("/dev/dsp", "wb")

samples = bytes(int(128 + 100 * math.sin(2 * math.pi * 440 * i / RATE)) for i in range(RATE))
dsp.write(samples)
dsp.close()
```

Run it with `python3 beep.py`. Try another frequency: 220 is lower, 880 is higher.

```check
event: sound
solution: cd ~/gfx
solution: printf '%s\n' 'import math' 'RATE = 8000' 'dsp = open("/dev/dsp", "wb")' 'samples = bytes(int(128 + 100 * math.sin(2 * math.pi * 440 * i / RATE)) for i in range(RATE))' 'dsp.write(samples)' 'dsp.close()' > beep.py
solution: python3 beep.py
solution: wait: 1500
```

## Play a tune
A tune is a list of notes. Create `tune.py`, with a function that makes a tone of any frequency and length:

```python
import math

RATE = 8000
dsp = open("/dev/dsp", "wb")

def tone(freq, seconds):
    n = int(RATE * seconds)
    return bytes(int(128 + 90 * math.sin(2 * math.pi * freq * i / RATE)) for i in range(n))

C, D, E, F, G = 262, 294, 330, 349, 392
for note in [C, D, E, F, G, G, E, C]:
    dsp.write(tone(note, 0.3))
dsp.close()
```

Change the list of notes to play a tune of your own.

```check
event: sound
run: grep -q 'def tone' ~/gfx/tune.py
solution: printf '%s\n' 'import math' 'RATE = 8000' 'dsp = open("/dev/dsp", "wb")' 'def tone(freq, seconds):' '    n = int(RATE * seconds)' '    return bytes(int(128 + 90 * math.sin(2 * math.pi * freq * i / RATE)) for i in range(n))' 'C, D, E, F, G = 262, 294, 330, 349, 392' 'for note in [C, D, E, F, G, G, E, C]:' '    dsp.write(tone(note, 0.3))' 'dsp.close()' > tune.py
solution: python3 tune.py
solution: wait: 3000
```

## A keyboard piano
Now combine sound with the keyboard from the last lesson. `piano.py` plays a note for each of the keys <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> <kbd>F</kbd> <kbd>G</kbd> <kbd>H</kbd> <kbd>J</kbd> <kbd>K</kbd>:

```python
import math, struct

RATE = 8000
EVENT = struct.Struct("llHHi")
NOTES = {30: 262, 31: 294, 32: 330, 33: 349, 34: 392, 35: 440, 36: 494, 37: 523}  # A S D F G H J K

def tone(freq, seconds=0.25):
    n = int(RATE * seconds)
    return bytes(int(128 + 90 * math.sin(2 * math.pi * freq * i / RATE)) for i in range(n))

kbd = open("/dev/input/event0", "rb")
dsp = open("/dev/dsp", "wb")
print("Click the Display window and play A S D F G H J K. Esc quits.")
while True:
    _, _, kind, code, value = EVENT.unpack(kbd.read(EVENT.size))
    if kind == 1 and value == 1:
        if code == 1:
            break
        if code in NOTES:
            dsp.write(tone(NOTES[code]))
            dsp.flush()
```

Run it, click the Display window, and play something!

```check
event: key
event: sound
ran: python3 +piano\.py
solution: printf '%s\n' 'import math, struct' 'RATE = 8000' 'EVENT = struct.Struct("llHHi")' 'NOTES = {30: 262, 31: 294, 32: 330, 33: 349, 34: 392, 35: 440, 36: 494, 37: 523}' 'def tone(freq, seconds=0.25):' '    n = int(RATE * seconds)' '    return bytes(int(128 + 90 * math.sin(2 * math.pi * freq * i / RATE)) for i in range(n))' 'kbd = open("/dev/input/event0", "rb")' 'dsp = open("/dev/dsp", "wb")' 'while True:' '    _, _, kind, code, value = EVENT.unpack(kbd.read(EVENT.size))' '    if kind == 1 and value == 1:' '        if code == 1:' '            break' '        if code in NOTES:' '            dsp.write(tone(NOTES[code]))' '            dsp.flush()' > piano.py
solution: python3 piano.py
solution: wait: 1000
solution: key: KeyA
solution: key: KeyD
solution: key: KeyG
solution: wait: 1500
solution: key: Escape
```
