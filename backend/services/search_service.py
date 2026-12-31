from typing import Dict, List

import yt_dlp

from routes.audio import MAX_AUDIO_SECONDS
from services.youtube_service import YouTubeService

MAX_RESULTS = 8


def _thumbnail(video_id: str) -> str:
    return f"https://i.ytimg.com/vi/{video_id}/mqdefault.jpg"


def _is_playable(entry: Dict) -> bool:
    """Keep only what the chord analysis accepts: no channels, live streams or long videos."""
    duration = entry.get("duration")
    return len(entry.get("id") or "") == 11 and bool(duration) and duration <= MAX_AUDIO_SECONDS


def search_songs(query: str) -> List[Dict]:
    """Find songs on YouTube by name, or the one behind a pasted YouTube link. Blocking."""
    video_id = YouTubeService.extract_video_id(query)
    if video_id:
        info = YouTubeService.get_video_info(video_id)
        if info["title"] == "Unknown Song":
            return []
        return [{
            "video_id": video_id,
            "title": info["title"],
            "artist": info["author"],
            "thumbnail_url": _thumbnail(video_id),
            "duration": None,
        }]

    # extract_flat reads the results page only, without opening each video
    options = {"quiet": True, "no_warnings": True, "extract_flat": True, "socket_timeout": 10}
    with yt_dlp.YoutubeDL(options) as ydl:
        entries = ydl.extract_info(f"ytsearch{MAX_RESULTS + 4}:{query}", download=False)["entries"]
    return [
        {
            "video_id": entry["id"],
            "title": entry.get("title") or "",
            "artist": entry.get("channel") or entry.get("uploader") or "",
            "thumbnail_url": _thumbnail(entry["id"]),
            "duration": int(entry["duration"]),
        }
        for entry in entries if _is_playable(entry)
    ][:MAX_RESULTS]
