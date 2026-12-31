import asyncio
import os
from datetime import datetime
from typing import Dict

from motor.motor_asyncio import AsyncIOMotorClient

from routes.audio import audio_http_error, get_audio
from services.chord_detector import LEVELS, detect_chords
from services.easy_chords import best_capo, needs_barre, simplify_chords, transpose
from services.fingerings import get_fingering
from services.rhythm import analyze_rhythm

# Bump when chord_detector or rhythm changes, so songs are analysed again
DETECTOR_VERSION = 4

_client = AsyncIOMotorClient(os.getenv("MONGO_URL"))
_chord_cache = _client[os.getenv("DB_NAME", "music_covers")]["chord_cache"]


def _analyze(path: str, level: str) -> Dict:
    chords = detect_chords(path, "intermediate" if level == "beginner" else level)
    rhythm = analyze_rhythm(path, [start for start, _ in chords], level)
    if level == "beginner":
        chords = simplify_chords(path, rhythm)
    return {"chords": chords, "rhythm": rhythm}


class ChordService:
    """Chords and strumming of a song, detected from its audio and adapted to an instrument"""

    async def get_song(
        self, video_id: str, instrument: str, difficulty: str, use_capo: bool = False
    ) -> Dict:
        level = difficulty if difficulty in LEVELS else "beginner"
        beginner = level == "beginner"
        analysis = await self._get_analysis(video_id, level)
        # With a capo, chords are named by the shape the player holds
        capo = suggested_capo = 0
        if beginner:
            names = [name for _, name in analysis["chords"]]
            easiest = best_capo(names, instrument)
            if use_capo:
                capo = easiest
            elif needs_barre(names, instrument):
                suggested_capo = easiest
        shapes = [(start, transpose(name, -capo) if capo else name) for start, name in analysis["chords"]]
        return {
            "capo": capo,
            "suggested_capo": suggested_capo,
            "chords": [
                {
                    "timestamp": start,
                    "chord": name,
                    "lyric": "",
                    "fingering": get_fingering(name, instrument, beginner),
                }
                for start, name in shapes
            ],
            # Bass is plucked note by note, not strummed
            "rhythm": None if instrument == "bass" else analysis["rhythm"],
        }

    async def _get_analysis(self, video_id: str, level: str) -> Dict:
        cache_key = f"{video_id}:{level}:v{DETECTOR_VERSION}"
        cached = await _chord_cache.find_one({"_id": cache_key})
        if cached:
            return cached

        try:
            audio = await get_audio(video_id)
        except Exception as e:
            raise audio_http_error(video_id, e) from e

        analysis = await asyncio.to_thread(_analyze, audio["path"], level)
        await _chord_cache.update_one(
            {"_id": cache_key},
            {"$set": {**analysis, "created_at": datetime.utcnow()}},
            upsert=True,
        )
        return analysis
