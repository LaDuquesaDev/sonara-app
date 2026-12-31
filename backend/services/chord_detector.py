"""Estimate a song's chord progression from its audio.

Pipeline: ffmpeg decode -> spectrogram -> chroma (energy per pitch class) ->
chord templates scored per frame -> Viterbi smoothing into timed segments.
"""
import subprocess
from typing import List, Tuple

import numpy as np

SAMPLE_RATE = 22050
FRAME = 8192
HOP = 2048
BASS_FRAME = 16384  # low notes are close together in Hz and need finer resolution
MAX_FREQ = 2000
BLOCK_FRAMES = 512

NOTES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
CHORD_INTERVALS = {
    "": (0, 4, 7),
    "m": (0, 3, 7),
    "7": (0, 4, 7, 10),
    "maj7": (0, 4, 7, 11),
    "m7": (0, 3, 7, 10),
}
TRIADS = ("", "m")
MAJOR_SCALE = (0, 2, 4, 5, 7, 9, 11)

BASS_WEIGHT = 0.4
SEVENTH_PENALTY = 0.02
OUT_OF_KEY_PENALTY = 0.08
SCORE_SCALE = 12

# How each level hears the song: (show seventh chords, cost of changing chord).
# A higher cost keeps only the changes the audio supports strongly.
# Beginner has its own rules, in easy_chords.py.
LEVELS = {
    "intermediate": (False, 10),
    "advanced": (True, 10),
}


class ChordDetectionError(Exception):
    """The audio could not be decoded or has no usable harmonic content."""


def load_audio(path: str) -> np.ndarray:
    try:
        result = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1",
             "-ar", str(SAMPLE_RATE), "-f", "f32le", "-"],
            capture_output=True, check=True, timeout=120,
        )
    except (OSError, subprocess.SubprocessError) as e:
        raise ChordDetectionError(f"Could not decode audio: {e}") from e
    return np.frombuffer(result.stdout, np.float32)


def _spectrogram(samples: np.ndarray, frame: int, max_freq: float) -> Tuple[np.ndarray, np.ndarray]:
    freqs = np.fft.rfftfreq(frame, 1 / SAMPLE_RATE)
    keep = int(np.searchsorted(freqs, max_freq))
    window = np.hanning(frame)
    # Centre frame i on sample i * HOP
    padded = np.pad(samples, frame // 2)
    frames = np.lib.stride_tricks.sliding_window_view(padded, frame)[::HOP]
    # Work in blocks: a full-length FFT of a long song would take gigabytes
    blocks = [
        np.abs(np.fft.rfft(frames[i:i + BLOCK_FRAMES] * window, axis=1))[:, :keep]
        for i in range(0, len(frames), BLOCK_FRAMES)
    ]
    return np.concatenate(blocks), freqs[:keep]


def _tuning_offset(spec: np.ndarray, freqs: np.ndarray) -> float:
    """How far the recording is from A=440, in semitones (-0.5 to 0.5)."""
    bins = np.where((freqs > 200) & (freqs < MAX_FREQ * 0.75))[0]
    is_peak = (spec[:, bins] > spec[:, bins - 1]) & (spec[:, bins] > spec[:, bins + 1])
    frame, col = np.where(is_peak)
    peak = bins[col]
    left, mid, right = (np.log(spec[frame, peak + d] + 1e-9) for d in (-1, 0, 1))
    curve = left - 2 * mid + right
    shift = np.where(curve < -1e-9, 0.5 * (left - right) / np.minimum(curve, -1e-9), 0)
    midi = 69 + 12 * np.log2((peak + shift) * SAMPLE_RATE / FRAME / 440)
    return float(np.angle(np.sum(spec[frame, peak] * np.exp(2j * np.pi * midi))) / (2 * np.pi))


def _chroma(spec, freqs, tuning: float, low: float, high: float, compression: float = 0) -> np.ndarray:
    bins = np.where((freqs > low) & (freqs < high))[0]
    pitch = 69 + 12 * np.log2(freqs[bins] / 440) - tuning
    nearest = np.round(pitch)
    weights = np.zeros((len(bins), 12))
    weights[np.arange(len(bins)), nearest.astype(int) % 12] = np.exp(-(((pitch - nearest) / 0.2) ** 2) / 2)
    # einsum rather than @: numpy's Accelerate matmul emits spurious warnings on macOS
    energy = spec[:, bins]
    if compression:
        energy = np.log1p(compression * energy / spec.max())
    chroma = np.einsum("tb,bp->tp", energy, weights)
    return chroma / (np.linalg.norm(chroma, axis=1, keepdims=True) + 1e-9)


def _fold_sevenths(scores: np.ndarray) -> np.ndarray:
    """Collapse seventh chords into their triads: Fmaj7 counts as F, not as Am."""
    major, minor, dom7, maj7, min7 = np.split(scores, len(CHORD_INTERVALS), axis=1)
    return np.hstack([np.maximum.reduce([major, dom7, maj7]), np.maximum(minor, min7)])


def _smooth_path(scores: np.ndarray, change_cost: float) -> List[int]:
    """Viterbi: best chord per frame, paying change_cost for every change."""
    n_chords = scores.shape[1]
    stay = np.arange(n_chords)
    total = scores[0].copy()
    back = []
    for row in scores[1:]:
        best = int(total.argmax())
        switched = total[best] - change_cost
        back.append(np.where(total >= switched, stay, best))
        total = np.maximum(total, switched) + row
    path = [int(total.argmax())]
    for pointers in reversed(back):
        path.append(int(pointers[path[-1]]))
    return path[::-1]


def _best_path(path: str, show_sevenths: bool, change_cost: float) -> Tuple[np.ndarray, List[int]]:
    """Score every chord on every frame, and the smoothest path through them."""
    samples = load_audio(path)
    if len(samples) < SAMPLE_RATE or np.abs(samples).max() < 1e-4:
        raise ChordDetectionError("Audio is too short or silent")

    spec, freqs = _spectrogram(samples, FRAME, MAX_FREQ)
    tuning = _tuning_offset(spec, freqs)
    chroma = _chroma(spec, freqs, tuning, 130, 1000, compression=20)
    bass = _chroma(*_spectrogram(samples, BASS_FRAME, 200), tuning, 38, 180)

    chords = [(root, quality) for quality in CHORD_INTERVALS for root in range(12)]
    tones = np.zeros((len(chords), 12))
    for i, (root, quality) in enumerate(chords):
        tones[i, [(root + step) % 12 for step in CHORD_INTERVALS[quality]]] = 1
    templates = tones / np.linalg.norm(tones, axis=1, keepdims=True)

    scores = np.einsum("tp,cp->tc", chroma, templates)
    scores += BASS_WEIGHT * bass[:, [root for root, _ in chords]]
    scores[:, 12 * len(TRIADS):] -= SEVENTH_PENALTY

    # Chords with notes outside the song's key are rarer. The key is unknown,
    # so solve for all twelve and keep the one that explains the audio best.
    best_total, best_scores, path_idx = -np.inf, scores, []
    for key in range(12):
        outside = np.ones(12)
        outside[[(key + step) % 12 for step in MAJOR_SCALE]] = 0
        in_key = (scores - OUT_OF_KEY_PENALTY * np.einsum("cp,p->c", tones, outside)) * SCORE_SCALE
        if not show_sevenths:
            in_key = _fold_sevenths(in_key)
        path = _smooth_path(in_key, change_cost)
        total = in_key[np.arange(len(path)), path].sum() - change_cost * np.count_nonzero(np.diff(path))
        if total > best_total:
            best_total, best_scores, path_idx = total, in_key, path

    return best_scores, path_idx


def score_triads(path: str) -> np.ndarray:
    """Frames x 24 (C..B major, then minor): how well each triad fits each frame."""
    return _best_path(path, False, LEVELS["intermediate"][1])[0]


def detect_chords(path: str, difficulty: str) -> List[Tuple[float, str]]:
    """Return [(start_seconds, chord_name), ...] covering the whole song."""
    _, path_idx = _best_path(path, *LEVELS[difficulty])
    segments: List[Tuple[float, str]] = []
    for i, idx in enumerate(path_idx):
        name = NOTES[idx % 12] + list(CHORD_INTERVALS)[idx // 12]
        if not segments or segments[-1][1] != name:
            segments.append((round(i * HOP / SAMPLE_RATE, 2), name))
    return segments
