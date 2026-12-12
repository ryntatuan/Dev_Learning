# Module 11: 2D Game Basics with PyGame

## The Core 2D Game Loop

Real-time 2D games follow a continuous **Event -> Update -> Render** frame loop at a fixed FPS (typically 60 FPS):

```python
# Local execution: pip install pygame
import pygame
import sys

pygame.init()
screen = pygame.display.set_mode((480, 320))
clock = pygame.time.Clock()

while True:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            pygame.quit()
            sys.exit()
    screen.fill((15, 23, 42))
    pygame.display.flip()
    clock.tick(60)
```

## Rotating Sprites & Analog Clock Math

When rotating an image (`pygame.transform.rotate(img, angle)`), always re-center its bounding `Rect` (`get_rect(center=(x, y))`) so the sprite rotates smoothly around its center without drifting:

```python
import math

def hand_endpoint(cx: float, cy: float, length: float, angle_deg: float):
    """Compute (x, y) endpoint for a clock hand (0 deg = 12 o'clock, clockwise)."""
    rad = math.radians(angle_deg - 90)
    return round(cx + length * math.cos(rad), 2), round(cy + length * math.sin(rad), 2)

print("12 o'clock:", hand_endpoint(100, 100, 50, 0))
print("3 o'clock:", hand_endpoint(100, 100, 50, 90))
```

## Exercises

### Exercise: Level 1

1. Compute clock angles for hour (`h % 12 * 30 + m * 0.5`), minute (`m * 6`), and second (`s * 6`) hands.
2. Build an `AABB` bounding-box collision check `rects_overlap(r1, r2)` where each rect is `(x, y, w, h)`.
3. Simulate a PyGame frame step moving `(x, y)` with velocity `(vx, vy)` and bouncing off wall bounds `[0, width]`.
