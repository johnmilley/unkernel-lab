---
title: The screen
---
On Linux, the screen is a **device**, and devices look like files in `/dev`. `/dev/fb0` is the **framebuffer**: a block of memory where every pixel of the screen is stored. A program that writes bytes into it changes what you see. Graphics systems are built on devices like this one.

Whatever a program draws appears in the **Display** window.

## Run a demo
`glimmer` is a little demo with graphics and sound. Run it:

    glimmer

The Display window opens. Click on it to play, and turn on the sound if it asks. When you're done, come back to the terminal and press <kbd>Ctrl</kbd>+<kbd>C</kbd> to stop it.

```check
ran: glimmer
event: display
solution: glimmer
solution: wait: 2500
solution: ^C
```

## How big is the screen?
The kernel describes the framebuffer in files under `/sys/class/graphics/fb0/`. Read its size, in pixels:

    cat /sys/class/graphics/fb0/virtual_size

What are the width and height?

```check
answer: 640\s*[,x× ]\s*480
solution: cat /sys/class/graphics/fb0/virtual_size
```

## How many bits per pixel?
Each pixel takes some bits of memory: how many?

    cat /sys/class/graphics/fb0/bits_per_pixel

```check
answer: 32
solution: cat /sys/class/graphics/fb0/bits_per_pixel
```

32 bits is **4 bytes** per pixel: blue, green, red, and one unused byte, in that order.

## Bytes per row
The screen is stored one row after another. How many **bytes** does one row of the screen take? (Width × bytes per pixel. Check your answer with `cat /sys/class/graphics/fb0/stride`.)

```check
answer: 2560
solution: cat /sys/class/graphics/fb0/stride
```
