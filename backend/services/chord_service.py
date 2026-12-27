import asyncio
import os
from datetime import datetime
from typing import Dict, List

from motor.motor_asyncio import AsyncIOMotorClient

from routes.audio import audio_http_error, get_audio
from services.chord_detector import LEVELS, detect_chords
from services.fingerings import get_fingering

# Bump when chord_detector changes, so songs are analysed again
DETECTOR_VERSION = 1

_client = AsyncIOMotorClient(os.getenv("MONGO_URL"))
_chord_cache = _client[os.getenv("DB_NAME", "music_covers")]["chord_cache"]


class ChordService:
    """Chords of a song, detected from its audio and adapted to an instrument"""

    async def get_chords(self, video_id: str, instrument: str, difficulty: str) -> List[Dict]:
        level = difficulty if difficulty in LEVELS else "beginner"
        return [
            {
                "timestamp": start,
                "chord": name,
                "lyric": "",
                "fingering": get_fingering(name, instrument),
            }
            for start, name in await self._get_progression(video_id, level)
        ]

    async def _get_progression(self, video_id: str, level: str) -> List:
        cache_key = f"{video_id}:{level}:v{DETECTOR_VERSION}"
        cached = await _chord_cache.find_one({"_id": cache_key})
        if cached:
            return cached["chords"]

        try:
            audio = await get_audio(video_id)
        except Exception as e:
            raise audio_http_error(video_id, e) from e

        progression = await asyncio.to_thread(detect_chords, audio["path"], level)
        await _chord_cache.update_one(
            {"_id": cache_key},
            {"$set": {"chords": progression, "created_at": datetime.utcnow()}},
            upsert=True,
        )
        return progression
