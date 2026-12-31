"""Find a song's beat and suggest a strumming pattern that fits it.

The beat (tempo, beat times, first beat of the bar) is measured from the audio.
The pattern is a teaching suggestion: of the ones suited to the player's level,
the one whose strums best match the song's accents. Assumes 4/4 time.
"""
from typing import Dict, List, Optional, Sequence

import numpy as np

from services.chord_detector import SAMPLE_RATE, load_audio

FRAME = 2048
HOP = 256
FPS = SAMPLE_RATE / HOP
BLOCK_FRAMES = 2048

MIN_BPM, MAX_BPM = 60, 180
PREFERRED_BPM = 115  # breaks ties between a tempo and its half or double
MIN_PULSE_STRENGTH = 0.08  # below this the song has no steady beat to follow
BEAT_STEADINESS = 400
BEATS_PER_BAR = 4

# One bar in eighth notes: D down, U up, X muted hit, - let it ring.
# The hand keeps swinging, so downs and hits fall on the beat and ups between beats.
PATTERNS = {
    "beginner": ["D-D-D-D-", "D-D-D-DU"],
    "intermediate": ["D-DU-UDU", "D-DUD-DU", "D-D-DUDU"],
    "advanced": ["D-XU-UXU", "D-XUD-XU", "DUXUDUXU"],
}
FAST_BPM = 140
BEGINNER_FAST = "D---D---"


def _onset_envelope(samples: np.ndarray) -> np.ndarray:
    """How strongly new sounds start at each frame."""
    window = np.hanning(FRAME)
    padded = np.pad(samples, FRAME // 2)
    frames = np.lib.stride_tricks.sliding_window_view(padded, FRAME)[::HOP]
    # Average neighbouring bins into ~40 bands so one noisy bin can't dominate
    edges = np.unique(np.geomspace(2, FRAME // 2, 41).astype(int))
    bands = np.concatenate([
        np.add.reduceat(np.abs(np.fft.rfft(frames[i:i + BLOCK_FRAMES] * window, axis=1)), edges[:-1], axis=1)
        for i in range(0, len(frames), BLOCK_FRAMES)
    ]) / np.diff(edges)
    level = np.log1p(100 * bands / bands.max())
    lag = 2
    rise = np.zeros(len(level))
    rise[lag:] = np.maximum(level[lag:] - level[:-lag], 0).mean(axis=1)
    # Remove the local average so loud and quiet sections count the same
    width = int(FPS) | 1
    local = np.convolve(np.pad(rise, width // 2, mode="edge"), np.ones(width) / width, "valid")
    envelope = np.maximum(rise - local, 0)
    return envelope / (envelope.std() + 1e-9)


def _beat_period(envelope: np.ndarray) -> Optional[float]:
    """Frames per beat, or None if nothing repeats steadily."""
    centred = envelope - envelope.mean()
    size = 2 ** int(np.ceil(np.log2(2 * len(centred))))
    auto = np.fft.irfft(np.abs(np.fft.rfft(centred, size)) ** 2)[:len(centred)]
    auto /= auto[0] + 1e-9

    bpms = np.arange(MIN_BPM, MAX_BPM, 0.25)
    lags = 60 * FPS / bpms
    # A real beat also repeats after two and four beats
    strength = sum(np.interp(lags * k, np.arange(len(auto)), auto) for k in (1, 2, 4)) / 3
    preference = np.exp(-0.5 * (np.log2(bpms / PREFERRED_BPM) / 0.7) ** 2)
    best = int((np.maximum(strength, 0) * preference).argmax())
    return float(lags[best]) if strength[best] >= MIN_PULSE_STRENGTH else None


def _track_beats(envelope: np.ndarray, period: float) -> np.ndarray:
    """Dynamic programming: beats on strong onsets, spaced close to the period."""
    smooth = np.convolve(envelope, np.hanning(9) / np.hanning(9).sum(), "same")
    gaps = np.arange(int(period * 0.7), int(period * 1.4) + 1)
    cost = BEAT_STEADINESS * np.log(gaps / period) ** 2
    score = smooth.copy()
    previous = np.full(len(smooth), -1)
    for t in range(gaps[-1], len(smooth)):
        options = score[t - gaps] - cost
        best = int(options.argmax())
        if options[best] > 0:
            score[t] += options[best]
            previous[t] = t - gaps[best]
    beat = len(score) - gaps[-1] + int(score[-gaps[-1]:].argmax())
    beats = []
    while beat >= 0:
        beats.append(beat)
        beat = previous[beat]
    return np.array(beats[::-1])


def _first_downbeat(beats: np.ndarray, changes: Sequence[float]) -> int:
    """Chords mostly change on the first beat of a bar: find which beat that is."""
    votes = np.zeros(BEATS_PER_BAR)
    gap = np.median(np.diff(beats))
    for change in changes:
        distance = np.abs(beats - change)
        nearest = int(distance.argmin())
        votes[nearest % BEATS_PER_BAR] += max(0, 1 - distance[nearest] / (gap / 2))
    return int(votes.argmax())


def _choose_pattern(envelope, beats, downbeat: int, bpm: float, difficulty: str) -> str:
    if difficulty == "beginner" and bpm >= FAST_BPM:
        return BEGINNER_FAST
    slots = np.interp(np.arange(2 * len(beats) - 1) / 2, np.arange(len(beats)), beats)[2 * downbeat:]
    reach = int(0.05 * FPS)
    centres = np.round(slots * FPS).astype(int)
    hits = np.array([envelope[max(0, c - reach):c + reach + 1].max(initial=0) for c in centres])
    bars = len(hits) // 8
    if not bars:
        return PATTERNS[difficulty][0]
    accents = hits[:bars * 8].reshape(bars, 8).mean(axis=0)
    accents = accents - accents.mean()

    def fit(pattern: str) -> float:
        strums = np.array([slot != "-" for slot in pattern], float)
        strums -= strums.mean()
        return float(strums @ accents / (np.linalg.norm(strums) + 1e-9))

    return max(PATTERNS[difficulty], key=fit)


def analyze_rhythm(path: str, chord_changes: Sequence[float], difficulty: str) -> Optional[Dict]:
    """Return {bpm, beats, downbeat, pattern}, or None without a steady beat.

    beats are in seconds; beats[downbeat] is the first beat of a bar.
    """
    envelope = _onset_envelope(load_audio(path))
    period = _beat_period(envelope)
    if period is None:
        return None
    beats = _track_beats(envelope, period) / FPS
    if len(beats) < 2 * BEATS_PER_BAR:
        return None

    bpm = 60 / float(np.polyfit(np.arange(len(beats)), beats, 1)[0])
    downbeat = _first_downbeat(beats, chord_changes)
    return {
        "bpm": round(bpm),
        "beats": [round(float(b), 3) for b in beats],
        "downbeat": downbeat,
        "pattern": _choose_pattern(envelope, beats, downbeat, bpm, difficulty),
    }
