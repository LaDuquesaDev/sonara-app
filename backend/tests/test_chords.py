import wave

import numpy as np
import pytest

from services.chord_detector import CHORD_INTERVALS, NOTES, ChordDetectionError, detect_chords
from services.fingerings import TUNINGS, get_fingering, parse_chord

ALL_CHORDS = [note + quality for note in NOTES for quality in CHORD_INTERVALS]


def _write(path, samples):
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(22050)
        f.writeframes((samples / max(np.abs(samples).max(), 1) * 30000).astype(np.int16).tobytes())
    return str(path)


def _synth(names, seconds=3.0, detune=0.0):
    """Plucked-like chords: decaying harmonics, re-struck every half second."""
    t = np.arange(int(22050 * seconds)) / 22050
    decay = np.exp(-3 * (t % 0.5))
    song = []
    for name in names:
        root, quality = parse_chord(name)
        notes = [36 + root] + [60 + root + step for step in CHORD_INTERVALS[quality]]
        song.append(sum(
            np.sin(2 * np.pi * 440 * 2 ** ((n + detune - 69) / 12) * h * t) / h**1.5
            for n in notes for h in range(1, 5)
        ) * decay)
    return np.concatenate(song)


@pytest.mark.parametrize("difficulty,names,detune", [
    ("intermediate", ["C", "G", "Am", "F", "C", "G"], 0),
    ("intermediate", ["Eb", "Bb", "Cm", "Ab"], 0),
    ("intermediate", ["D", "A", "Bm", "G"], 0.3),
    ("advanced", ["Dm7", "G7", "Cmaj7", "Am"], 0),
])
def test_detects_progression_with_timing(tmp_path, difficulty, names, detune):
    result = detect_chords(_write(tmp_path / "a.wav", _synth(names, detune=detune)), difficulty)
    assert [c for _, c in result] == names
    for i, (start, _) in enumerate(result):
        assert start == pytest.approx(i * 3.0, abs=0.35)


def test_silence_is_an_error(tmp_path):
    with pytest.raises(ChordDetectionError):
        detect_chords(_write(tmp_path / "s.wav", np.zeros(22050 * 3)), "intermediate")


def test_undecodable_file_is_an_error(tmp_path):
    bad = tmp_path / "bad.m4a"
    bad.write_text("not audio")
    with pytest.raises(ChordDetectionError):
        detect_chords(str(bad), "intermediate")


@pytest.mark.parametrize("instrument", ["guitar", "ukulele", "bass"])
@pytest.mark.parametrize("name", ALL_CHORDS)
def test_fingering_plays_the_chord(name, instrument):
    root, quality = parse_chord(name)
    tones = {(root + step) % 12 for step in CHORD_INTERVALS[quality]}
    frets = get_fingering(name, instrument)
    assert len(frets) == len(TUNINGS[instrument])

    played = {(s + f) % 12 for s, f in zip(TUNINGS[instrument], frets) if f >= 0}
    if instrument == "bass":
        assert played == {root}
    else:
        assert played <= tones
        assert tones - played <= {(root + 7) % 12}  # open C7 traditionally drops the fifth
    pressed = [f for f in frets if f > 0]
    assert not pressed or max(pressed) - min(pressed) <= 3  # fits the 4-fret diagram
