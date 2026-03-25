from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ChordLine(BaseModel):
    timestamp: float
    chord: str
    lyric: Optional[str] = None
    fingering: List[int] = []  # Fret positions for each string (0=open, -1=muted, 1-20=fret)
    strumming: str = "↓"  # Strumming pattern: ↓ (down) or ↑ (up) or ↓↑ (down-up)

class Favorite(BaseModel):
    youtube_url: str
    video_title: str
    thumbnail_url: str
    instrument: str
    difficulty: str
    chords: List[ChordLine]
    created_at: datetime = Field(default_factory=datetime.utcnow)

class FavoriteInDB(Favorite):
    id: str

class FavoriteCreate(BaseModel):
    youtube_url: str
    video_title: str
    thumbnail_url: str
    instrument: str
    difficulty: str
    chords: List[ChordLine]