from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class ChordLine(BaseModel):
    timestamp: float
    chord: str
    lyric: Optional[str] = None
    fingering: List[int] = []  # Fret positions for each string (0=open, -1=muted, 1-20=fret)
    strumming: str = "↓"  # Strumming pattern: ↓ (down) or ↑ (up) or ↓↑ (down-up)

class Rhythm(BaseModel):
    bpm: int
    beats: List[float]  # Beat times in seconds
    downbeat: int  # beats[downbeat] is the first beat of a bar
    pattern: str  # One 4/4 bar in eighths: D down, U up, X muted hit, - let ring

class Favorite(BaseModel):
    youtube_url: str
    video_title: str
    thumbnail_url: str
    instrument: str
    difficulty: str
    chords: List[ChordLine]
    rhythm: Optional[Rhythm] = None
    capo: int = 0
    suggested_capo: int = 0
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
    rhythm: Optional[Rhythm] = None
    capo: int = 0
    suggested_capo: int = 0