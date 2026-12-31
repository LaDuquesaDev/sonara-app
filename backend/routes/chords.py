import asyncio
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import List, Dict, Optional
from models.favorite import Rhythm
from services.youtube_service import YouTubeService
from services.chord_detector import ChordDetectionError
from services.chord_service import ChordService
from rate_limiter import limiter

router = APIRouter(prefix="/api/chords", tags=["chords"])

class ChordRequest(BaseModel):
    youtube_url: str
    instrument: str
    difficulty: str
    use_capo: bool = False  # True: easier shapes for beginners, played with a capo

class ChordResponse(BaseModel):
    video_id: str
    video_title: str
    artist: str
    thumbnail_url: str
    instrument: str
    difficulty: str
    chords: List[Dict]
    capo: int = 0  # chords are named and fingered relative to this fret
    suggested_capo: int = 0  # fret that would avoid hard chords; 0 when there is nothing to gain
    rhythm: Optional[Rhythm] = None  # None for bass or without a steady beat

@router.post("/generate", response_model=ChordResponse)
@limiter.limit("10/minute")
async def generate_chords(request: Request, body: ChordRequest):
    """Detect the chords of a YouTube song from its audio"""
    try:
        # Validate YouTube URL
        youtube_service = YouTubeService()
        if not youtube_service.validate_url(body.youtube_url):
            raise HTTPException(status_code=400, detail="Invalid YouTube URL")
        
        # Extract video ID
        video_id = youtube_service.extract_video_id(body.youtube_url)
        if not video_id:
            raise HTTPException(status_code=400, detail="Could not extract video ID")
        
        # Get video info
        video_info = await asyncio.to_thread(youtube_service.get_video_info, video_id)
        
        song = await ChordService().get_song(
            video_id, body.instrument, body.difficulty, body.use_capo
        )
        
        return ChordResponse(
            video_id=video_id,
            video_title=video_info["title"],
            artist=video_info["author"],
            thumbnail_url=video_info["thumbnail"],
            instrument=body.instrument,
            difficulty=body.difficulty,
            chords=song["chords"],
            capo=song["capo"],
            suggested_capo=song["suggested_capo"],
            rhythm=song["rhythm"],
        )
    
    except HTTPException:
        raise
    except ChordDetectionError as e:
        print(f"Chord detection failed: {e}")
        raise HTTPException(status_code=422, detail="Could not detect chords in this video")
    except Exception as e:
        print(f"Error in generate_chords: {e}")
        raise HTTPException(status_code=500, detail=str(e))