from itertools import combinations

import numpy as np
import pytest

from services import easy_chords
from services.easy_chords import (
    EXTRA_CHORDS, MAIN_CHORDS, SHAPE_EFFORT, TRIAD_NAMES, best_capo, simplify_chords, transpose,
)
from services.fingerings import get_fingering
from tests.test_chords import _synth, _write

BAR = 2.0


def _rhythm(bars):
    return {"beats": [i * BAR / 4 for i in range(bars * 4 + 1)], "downbeat": 0}


def _assert_easy(segments):
    names = {name for _, name in segments}
    assert len(names) <= MAIN_CHORDS + EXTRA_CHORDS
    for instrument, shapes in SHAPE_EFFORT.items():
        capo = best_capo(list(names), instrument)
        for name in names:
            shape = transpose(name, -capo)
            assert shape in shapes
            assert max(get_fingering(shape, instrument, beginner=True)) <= 4


def test_keeps_a_four_chord_song(tmp_path):
    names = ["Ab", "Fm", "C#", "Eb"] * 4
    result = simplify_chords(_write(tmp_path / "a.wav", _synth(names, BAR)), _rhythm(16))
    assert [name for _, name in result] == names
    assert [start for start, _ in result] == [i * BAR for i in range(16)]
    assert best_capo(names, "guitar") == 1
    assert [transpose(name, -1) for name in names[:4]] == ["G", "Em", "C", "D"]


def test_adds_an_extra_chord_only_for_a_section_that_needs_it(tmp_path):
    verse, chorus = ["G", "D", "Em", "C"], ["Am", "C", "Am", "D"]
    song = (verse * 2 + chorus * 2) * 2
    result = simplify_chords(_write(tmp_path / "a.wav", _synth(song, BAR)), _rhythm(len(song)))
    assert {name for _, name in result} == {"G", "D", "Em", "C", "Am"}

    once = verse * 3 + ["Am"] + verse
    result = simplify_chords(_write(tmp_path / "b.wav", _synth(once, BAR)), _rhythm(len(once)))
    assert {name for _, name in result} == set(verse)


def test_half_bar_changes_only_when_the_song_needs_them(tmp_path):
    """La Bamba: C and F share a bar, then a whole bar of G."""
    song = ["C", "F", "G", "G"] * 10
    result = simplify_chords(_write(tmp_path / "a.wav", _synth(song, BAR / 2)), _rhythm(20))
    assert [name for _, name in result] == ["C", "F", "G"] * 10
    assert [start for start, _ in result[:4]] == [0, 1, 2, 4]


@pytest.mark.parametrize("seed", range(40))
def test_any_song_becomes_easy(monkeypatch, seed):
    """Even for random input, the limits hold."""
    rng = np.random.default_rng(seed)
    frames = np.repeat(rng.normal(size=(60, 24)), 21, axis=0) * 2
    monkeypatch.setattr(easy_chords, "score_triads", lambda path: frames)
    _assert_easy(simplify_chords("", None))


def test_every_easy_group_has_easy_shapes_on_every_instrument():
    for group in combinations(TRIAD_NAMES, MAIN_CHORDS):
        if easy_chords._is_easy(group):
            for instrument, shapes in SHAPE_EFFORT.items():
                capo = best_capo(group, instrument)
                assert all(transpose(name, -capo) in shapes for name in group)
