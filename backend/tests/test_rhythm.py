import numpy as np
import pytest

from services.rhythm import BEGINNER_FAST, PATTERNS, analyze_rhythm
from tests.test_chords import _write

SR = 22050


def _drums(bpm, bars=16, start=0.4, pattern="D-D-D-D-"):
    """Noise bursts on the pattern's strums, over a quiet chord."""
    rng = np.random.default_rng(0)
    eighth = 30 / bpm
    song = np.zeros(int(SR * (start + bars * 8 * eighth + 1)))
    burst = rng.normal(size=int(SR * 0.06)) * np.exp(-np.linspace(0, 6, int(SR * 0.06)))
    for i in range(bars * 8):
        if pattern[i % 8] != "-":
            at = int(SR * (start + i * eighth))
            song[at:at + len(burst)] += burst * (1.0 if i % 2 == 0 else 0.6)
    downbeats = [start + bar * 8 * eighth for bar in range(bars)]
    return song, downbeats


@pytest.mark.parametrize("bpm", [75, 92, 113, 130])
def test_finds_tempo_beats_and_bar_start(tmp_path, bpm):
    song, downbeats = _drums(bpm)
    rhythm = analyze_rhythm(_write(tmp_path / "a.wav", song), downbeats, "beginner")
    assert rhythm["bpm"] == pytest.approx(bpm, abs=1)
    beats = np.array(rhythm["beats"])
    for downbeat in downbeats[1:-1]:
        nearest = int(np.abs(beats - downbeat).argmin())
        assert beats[nearest] == pytest.approx(downbeat, abs=0.04)
        assert nearest % 4 == rhythm["downbeat"]


@pytest.mark.parametrize("pattern", PATTERNS["intermediate"])
def test_picks_the_pattern_the_song_plays(tmp_path, pattern):
    song, downbeats = _drums(100, pattern=pattern)
    rhythm = analyze_rhythm(_write(tmp_path / "a.wav", song), downbeats, "intermediate")
    assert rhythm["pattern"] == pattern


def test_fast_songs_are_simplified_for_beginners(tmp_path):
    song, downbeats = _drums(160)
    path = _write(tmp_path / "a.wav", song)
    assert analyze_rhythm(path, downbeats, "beginner")["pattern"] == BEGINNER_FAST


def test_no_rhythm_without_a_beat(tmp_path):
    t = np.arange(SR * 20) / SR
    assert analyze_rhythm(_write(tmp_path / "a.wav", np.sin(2 * np.pi * 220 * t)), [], "beginner") is None
    noise = np.random.default_rng(1).normal(size=SR * 20)
    assert analyze_rhythm(_write(tmp_path / "b.wav", noise), [], "beginner") is None


@pytest.mark.parametrize("pattern", [p for group in PATTERNS.values() for p in group] + [BEGINNER_FAST])
def test_patterns_follow_the_hand(pattern):
    assert len(pattern) == 8
    assert pattern[0] == "D"
    assert set(pattern[0::2]) <= set("DX-") and set(pattern[1::2]) <= set("U-")
