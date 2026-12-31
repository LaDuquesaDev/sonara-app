"""Finger positions for every chord the detector can return.

Positions go from the lowest-named string to the highest (guitar E-A-D-G-B-e,
ukulele G-C-E-A, bass E-A-D-G). -1 is muted, 0 is open.
"""
from functools import lru_cache
from itertools import product
from typing import List, Tuple

from services.chord_detector import CHORD_INTERVALS, NOTES

# Pitch class of each open string
TUNINGS = {
    "guitar": (4, 9, 2, 7, 11, 4),
    "ukulele": (7, 0, 4, 9),
    "bass": (4, 9, 2, 7),
}

GUITAR_OPEN = {
    "C": [-1, 3, 2, 0, 1, 0], "G": [3, 2, 0, 0, 0, 3], "D": [-1, -1, 0, 2, 3, 2],
    "A": [-1, 0, 2, 2, 2, 0], "E": [0, 2, 2, 1, 0, 0], "Am": [-1, 0, 2, 2, 1, 0],
    "Em": [0, 2, 2, 0, 0, 0], "Dm": [-1, -1, 0, 2, 3, 1],
    "C7": [-1, 3, 2, 3, 1, 0], "G7": [3, 2, 0, 0, 0, 1], "D7": [-1, -1, 0, 2, 1, 2],
    "A7": [-1, 0, 2, 0, 2, 0], "E7": [0, 2, 0, 1, 0, 0], "B7": [-1, 2, 1, 2, 0, 2],
    "Cmaj7": [-1, 3, 2, 0, 0, 0], "Gmaj7": [3, 2, 0, 0, 0, 2], "Dmaj7": [-1, -1, 0, 2, 2, 2],
    "Amaj7": [-1, 0, 2, 1, 2, 0], "Fmaj7": [-1, -1, 3, 2, 1, 0],
    "Am7": [-1, 0, 2, 0, 1, 0], "Em7": [0, 2, 0, 0, 0, 0], "Dm7": [-1, -1, 0, 2, 1, 1],
}

# Movable barre shapes, relative to the barre fret; None is a muted string
E_SHAPES = {
    "": (0, 2, 2, 1, 0, 0), "m": (0, 2, 2, 0, 0, 0), "7": (0, 2, 0, 1, 0, 0),
    "maj7": (0, None, 1, 1, 0, None), "m7": (0, 2, 0, 0, 0, 0),
}
A_SHAPES = {
    "": (None, 0, 2, 2, 2, 0), "m": (None, 0, 2, 2, 1, 0), "7": (None, 0, 2, 0, 2, 0),
    "maj7": (None, 0, 2, 1, 2, 0), "m7": (None, 0, 2, 0, 1, 0),
}

# Easier versions for beginners, without a full barre
BEGINNER_SHAPES = {"guitar": {"F": [-1, -1, 3, 2, 1, 1]}}

UKULELE_COMMON = {"Em": [0, 4, 3, 2], "E": [1, 4, 0, 2]}


def parse_chord(name: str) -> Tuple[int, str]:
    """'F#m7' -> (6, 'm7')"""
    split = 2 if name[1:2] in ("#", "b") else 1
    root, quality = name[:split], name[split:]
    if root not in NOTES or quality not in CHORD_INTERVALS:
        raise ValueError(f"Unknown chord: {name}")
    return NOTES.index(root), quality


def _guitar(name: str) -> List[int]:
    if name in GUITAR_OPEN:
        return GUITAR_OPEN[name]
    root, quality = parse_chord(name)
    # Barre with the root on the low E or the A string, whichever is lower on the neck
    e_fret = (root - 4) % 12 or 12
    a_fret = (root - 9) % 12 or 12
    fret, shape = (e_fret, E_SHAPES[quality]) if e_fret <= a_fret else (a_fret, A_SHAPES[quality])
    return [-1 if step is None else fret + step for step in shape]


def _ukulele(name: str) -> List[int]:
    if name in UKULELE_COMMON:
        return UKULELE_COMMON[name]
    root, quality = parse_chord(name)
    tones = {(root + step) % 12 for step in CHORD_INTERVALS[quality]}
    # Every string sounds a chord tone and every tone is present: take the easiest
    options = []
    for frets in product(range(8), repeat=4):
        pressed = [f for f in frets if f > 0]
        if {(s + f) % 12 for s, f in zip(TUNINGS["ukulele"], frets)} != tones:
            continue
        if pressed and max(pressed) - min(pressed) > 3:
            continue
        options.append((max(frets), sum(frets), frets))
    return list(min(options)[2])


def _bass(name: str) -> List[int]:
    root, _ = parse_chord(name)
    # Root note at the lowest fret available
    fret, string = min(((root - open_note) % 12, i) for i, open_note in enumerate(TUNINGS["bass"][:3]))
    return [fret if i == string else -1 for i in range(4)]


@lru_cache(maxsize=None)
def _fingering(name: str, instrument: str) -> Tuple[int, ...]:
    return tuple({"ukulele": _ukulele, "bass": _bass}.get(instrument, _guitar)(name))


def get_fingering(name: str, instrument: str, beginner: bool = False) -> List[int]:
    if beginner and name in BEGINNER_SHAPES.get(instrument, {}):
        return list(BEGINNER_SHAPES[instrument][name])
    return list(_fingering(name, instrument))
