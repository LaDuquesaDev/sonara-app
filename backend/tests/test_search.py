import pytest

from services import search_service
from services.youtube_service import YouTubeService


@pytest.mark.parametrize("url", [
    "https://www.youtube.com/watch?v=Or9XFHMa1sM&list=RDOr9XFHMa1sM&start_radio=1",
    "https://www.youtube.com/watch?list=RDOr9XFHMa1sM&v=Or9XFHMa1sM",
    "https://music.youtube.com/watch?v=Or9XFHMa1sM&si=abc",
    "https://youtu.be/Or9XFHMa1sM?si=abc",
    "https://www.youtube.com/shorts/Or9XFHMa1sM",
])
def test_extracts_id_from_shared_links(url):
    assert YouTubeService.extract_video_id(url) == "Or9XFHMa1sM"


def test_a_song_name_is_not_a_link():
    assert YouTubeService.extract_video_id("corina smith quédate esta noche") is None


def test_search_keeps_only_songs_that_can_be_analysed(monkeypatch):
    def entry(video_id, duration):
        return {"id": video_id, "title": "Song", "channel": "Artist", "duration": duration}

    class FakeYDL:
        def __init__(self, options): pass
        def __enter__(self): return self
        def __exit__(self, *args): pass
        def extract_info(self, query, download):
            return {"entries": [
                entry("a" * 11, 200.0),
                entry("b" * 11, 3600.0),  # hour-long mix
                entry("c" * 11, None),  # live stream
                entry("UC" + "d" * 22, None),  # channel
            ]}

    monkeypatch.setattr(search_service.yt_dlp, "YoutubeDL", FakeYDL)
    results = search_service.search_songs("song")
    assert [r["video_id"] for r in results] == ["a" * 11]
    assert results[0]["duration"] == 200
