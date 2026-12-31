import asyncio

import pytest

from services.chord_service import ChordService
from services.fingerings import get_fingering


@pytest.fixture
def song(monkeypatch):
    """La Bamba, already analysed."""
    async def analysis(self, video_id, level):
        return {"chords": [(0, "C"), (1, "F"), (2, "G")], "rhythm": None}

    monkeypatch.setattr(ChordService, "_get_analysis", analysis)

    def get(*args):
        result = asyncio.run(ChordService().get_song("id", *args))
        return result["capo"], [c["chord"] for c in result["chords"]], result["chords"]

    return get


def test_beginner_gets_easy_shapes_with_a_capo(song):
    capo, names, _ = song("guitar", "beginner", True)
    assert (capo, names) == (3, ["A", "D", "E"])


@pytest.mark.parametrize("instrument", ["guitar", "ukulele", "bass"])
def test_by_default_the_real_chords_are_shown(song, instrument):
    capo, names, chords = song(instrument, "beginner")
    assert (capo, names) == (0, ["C", "F", "G"])
    assert [c["fingering"] for c in chords] == [get_fingering(n, instrument, True) for n in names]


@pytest.mark.parametrize("names, instrument, level, use_capo, suggested", [
    (["Ab", "Fm", "C#", "Eb"], "guitar", "beginner", False, 1),  # Perfect: all barres
    (["Ab", "Fm", "C#", "Eb"], "guitar", "beginner", True, 0),  # already using it
    (["Ab", "Fm", "C#", "Eb"], "guitar", "intermediate", False, 0),
    (["Ab", "Fm", "C#", "Eb"], "bass", "beginner", False, 0),
    (["C", "F", "G"], "guitar", "beginner", False, 0),  # easy enough as it is
])
def test_capo_is_suggested_only_to_avoid_hard_chords(
    monkeypatch, names, instrument, level, use_capo, suggested
):
    async def analysis(self, video_id, level):
        return {"chords": list(enumerate(names)), "rhythm": None}

    monkeypatch.setattr(ChordService, "_get_analysis", analysis)
    result = asyncio.run(ChordService().get_song("id", instrument, level, use_capo))
    assert result["suggested_capo"] == suggested
