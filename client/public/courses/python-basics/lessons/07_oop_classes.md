# Module 07: Classes, Inheritance, Polymorphism & Composition

## Classes & Instances

A `class` bundles data attributes (`self.*`) and behavior methods inside an object blueprint:

```python
class Learner:
    def __init__(self, name: str, xp: int = 0):
        self.name = name
        self.xp = xp

    def gain_xp(self, amount: int):
        self.xp += amount
        return f"{self.name} now has {self.xp} XP"

u = Learner("An", 50)
print(u.gain_xp(30))
```

## Multiple Inheritance (`Car` + `Canoe` -> `Amphibian`)

Python supports inheriting from multiple base classes when an object genuinely combines distinct capabilities:

```python
class Car:
    def drive(self):
        return "Driving on highway"

class Canoe:
    def sail(self):
        return "Sailing on water"

class Amphibian(Car, Canoe):
    pass

vehicle = Amphibian()
print(vehicle.drive(), "|", vehicle.sail())
```

## Polymorphism (`Shape` & `Animal` Hierarchies)

Polymorphism lets unified loop code call the same method (`.area()` or `.speak()`) across different subclasses:

```python
import math

class Shape:
    def area(self):
        raise NotImplementedError

class Rectangle(Shape):
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Circle(Shape):
    def __init__(self, radius):
        self.radius = radius

    def area(self):
        return round(math.pi * self.radius ** 2, 2)

for s in [Rectangle(4, 5), Circle(3)]:
    print(type(s).__name__, "area =", s.area())
```

## Inheritance (`is-a`) vs Composition (`has-a`)

Prefer **Composition (`has-a`)** when modeling collections or modular parts—for example, a `Playlist` *has* `Song`s and an `Artist`, rather than inheriting from `Song`:

```python
class Artist:
    def __init__(self, name):
        self.name = name

class Song:
    def __init__(self, title, artist: Artist):
        self.title = title
        self.artist = artist

class Playlist:
    def __init__(self, title):
        self.title = title
        self.songs = []

    def add(self, song: Song):
        self.songs.append(song)

pl = Playlist("Focus Coding")
pl.add(Song("Lo-Fi Beats", Artist("Nujabes")))
print(pl.title, "tracks:", [(s.title, s.artist.name) for s in pl.songs])
```

## Exercises

### Exercise: Level 1

1. Create `Animal` with subclasses `Dog`, `Cat`, and `Tiger`, overriding `speak()` and calling them in one loop.
2. Design a music library (`Artist`, `Song`, `Album`, `Playlist`) linked purely via composition (`has-a`).
3. Add `Square(width)` and `Rectangle(width, height)` implementing both `.area()` and `.perimeter()`.
