"""Reduce a song to a few easy chords a beginner can play along with.

Guaranteed for every song: at most MAIN_CHORDS chords, plus up to EXTRA_CHORDS
that a section really needs; and a capo position where all of them are open
shapes, with F as the only harder one. Chords change at the start of a bar, or
also halfway through in songs that make no sense otherwise (La Bamba).
"""
from itertools import combinations
from typing import Dict, List, Optional, Sequence, Tuple

import numpy as np

from services.chord_detector import HOP, NOTES, SAMPLE_RATE, score_triads

MAIN_CHORDS = 4
EXTRA_CHORDS = 2
CANDIDATES = 9
CHANGE_COST = 10
MIN_EXTRA_BARS = 4
MIN_EXTRA_GAIN = 10  # per bar where it is played
MIN_SHARE = 0.05  # of the song, for a main chord to be worth learning
BEATS_PER_BAR = 4
HALF_BAR_GAIN = 0.5  # how much better half-bar changes must fit, per frame
BAR_WITHOUT_BEAT = 2.0  # seconds, for songs with no steady beat

TRIAD_NAMES = NOTES + [note + "m" for note in NOTES]

# Effort of each shape per instrument; anything missing needs a barre
SHAPE_EFFORT = {
    "guitar": {"G": 0, "C": 0, "D": 0, "Em": 0, "Am": 0, "E": 0, "A": 0, "Dm": 0.5, "F": 2},
    "ukulele": {"C": 0, "Am": 0, "F": 0, "G": 0.5, "A": 0, "Dm": 0.5, "Em": 1, "D": 1, "E": 3},
}
BARRE_EFFORT = 10
MAX_CAPO = 7
# Per fret: use a capo only when it clearly helps. Small ukuleles have less room for one.
CAPO_EFFORT = {"guitar": 0.2, "ukulele": 0.4}


def transpose(name: str, semitones: int) -> str:
    root = name[:-1] if name.endswith("m") else name
    return NOTES[(NOTES.index(root) + semitones) % 12] + ("m" if name.endswith("m") else "")


def _effort(names: Sequence[str], capo: int, instrument: str) -> float:
    shapes = SHAPE_EFFORT[instrument]
    return capo * CAPO_EFFORT[instrument] + sum(shapes.get(transpose(n, -capo), BARRE_EFFORT) for n in names)


def best_capo(names: Sequence[str], instrument: str) -> int:
    """Capo fret where these chords are easiest to play."""
    if instrument not in SHAPE_EFFORT:
        return 0
    return min(range(MAX_CAPO + 1), key=lambda capo: _effort(names, capo, instrument))


def needs_barre(names: Sequence[str], instrument: str) -> bool:
    """Whether any of these chords has no open shape. Never for bass, played note by note."""
    return instrument in SHAPE_EFFORT and any(name not in SHAPE_EFFORT[instrument] for name in names)


def _is_easy(names: Sequence[str]) -> bool:
    return _effort(names, best_capo(names, "guitar"), "guitar") < BARRE_EFFORT


def _decode(scores: np.ndarray, allowed: Sequence[int]) -> Tuple[float, List[int]]:
    """Best chord for each bar using only the allowed ones."""
    total, back = scores[0, allowed].copy(), []
    stay = np.arange(len(allowed))
    for row in scores[1:, allowed]:
        best = int(total.argmax())
        switched = total[best] - CHANGE_COST
        back.append(np.where(total >= switched, stay, best))
        total = np.maximum(total, switched) + row
    path = [int(total.argmax())]
    for pointers in reversed(back):
        path.append(int(pointers[path[-1]]))
    return float(total.max()), [allowed[i] for i in reversed(path)]


def _section_starts(rhythm: Optional[Dict], duration: float, beats: int) -> np.ndarray:
    """Where chords may change: every `beats` beats, counting from the start of a bar."""
    if rhythm:
        starts = np.array(rhythm["beats"][rhythm["downbeat"] % beats::beats])
    else:
        starts = np.arange(BAR_WITHOUT_BEAT, duration, BAR_WITHOUT_BEAT)
    return np.concatenate([[0.0], starts[(starts > 0.1) & (starts < duration - 0.1)]])


def _worth_it(gain: float, count: int, per_bar: int) -> bool:
    return count >= MIN_EXTRA_BARS * per_bar and gain * per_bar >= MIN_EXTRA_GAIN * count


def _choose_chords(sections: np.ndarray, per_bar: int) -> List[int]:
    """Pick the few easy chords that best explain the song; return one per section."""
    candidates = [int(i) for i in np.argsort(-_usefulness(sections))[:CANDIDATES]]
    options = [
        list(group) for group in combinations(candidates, MAIN_CHORDS)
        if _is_easy([TRIAD_NAMES[i] for i in group])
    ] or [candidates[:1]]
    chosen = max(options, key=lambda group: _decode(sections, group)[0])
    total, played = _decode(sections, chosen)

    # Not every song needs all four: drop the ones that hardly sound
    for chord in list(chosen):
        if len(chosen) > 1 and played.count(chord) < MIN_SHARE * len(sections):
            chosen.remove(chord)
            total, played = _decode(sections, chosen)

    for _ in range(MAIN_CHORDS + EXTRA_CHORDS - len(chosen)):
        best = None
        for extra in candidates:
            group = chosen + [extra]
            if extra in chosen or not _is_easy([TRIAD_NAMES[i] for i in group]):
                continue
            new_total, new_played = _decode(sections, group)
            if not _worth_it(new_total - total, new_played.count(extra), per_bar):
                continue
            if best is None or new_total > best[0]:
                best = (new_total, new_played, group)
        if best is None:
            break
        total, played, chosen = best
    return played


def simplify_chords(path: str, rhythm: Optional[Dict]) -> List[Tuple[float, str]]:
    """Return [(start_seconds, chord_name), ...] with as few, easy chords as possible."""
    frames = score_triads(path)
    fps = SAMPLE_RATE / HOP

    def arrange(per_bar: int) -> Tuple[float, np.ndarray, List[int]]:
        starts = _section_starts(rhythm, len(frames) / fps, BEATS_PER_BAR // per_bar)
        sections = np.add.reduceat(frames, np.round(starts * fps).astype(int), axis=0)
        played = _choose_chords(sections, per_bar)
        fit = sections[np.arange(len(played)), played].sum() / len(frames)
        return fit, starts, played

    fit, starts, played = arrange(per_bar=1)
    if rhythm:
        half = arrange(per_bar=2)
        if half[0] - fit > HALF_BAR_GAIN:
            _, starts, played = half

    segments: List[Tuple[float, str]] = []
    for start, chord in zip(starts, played):
        name = TRIAD_NAMES[chord]
        if not segments or segments[-1][1] != name:
            segments.append((round(float(start), 2), name))
    return segments


def _usefulness(sections: np.ndarray) -> np.ndarray:
    """How much of the song each chord explains, relative to the best chord of each section."""
    gap = sections - sections.max(axis=1, keepdims=True)
    scale = np.median(np.abs(gap)) + 1e-9
    return np.exp(gap / (0.25 * scale)).sum(axis=0)
