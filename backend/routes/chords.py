from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict
from services.youtube_service import YouTubeService
from services.chord_service import ChordService

router = APIRouter(prefix="/api/chords", tags=["chords"])

class ChordRequest(BaseModel):
    youtube_url: str
    instrument: str
    difficulty: str

class ChordResponse(BaseModel):
    video_id: str
    video_title: str
    artist: str
    thumbnail_url: str
    instrument: str
    difficulty: str
    chords: List[Dict]

@router.post("/generate", response_model=ChordResponse)
async def generate_chords(request: ChordRequest):
    """Generate chords for a YouTube song"""
    try:
        # Validate YouTube URL
        youtube_service = YouTubeService()
        if not youtube_service.validate_url(request.youtube_url):
            raise HTTPException(status_code=400, detail="Invalid YouTube URL")
        
        # Extract video ID
        video_id = youtube_service.extract_video_id(request.youtube_url)
        if not video_id:
            raise HTTPException(status_code=400, detail="Could not extract video ID")
        
        # Get video info
        video_info = youtube_service.get_video_info(video_id)
        
        # Generate chords using LLM
        chord_service = ChordService()
        chords = await chord_service.generate_chords(
            song_title=video_info["title"],
            artist=video_info["author"],
            instrument=request.instrument,
            difficulty=request.difficulty
        )
        
        return ChordResponse(
            video_id=video_id,
            video_title=video_info["title"],
            artist=video_info["author"],
            thumbnail_url=video_info["thumbnail"],
            instrument=request.instrument,
            difficulty=request.difficulty,
            chords=chords
        )
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in generate_chords: {e}")
        raise HTTPException(status_code=500, detail=str(e))