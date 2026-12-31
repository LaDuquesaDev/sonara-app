import asyncio
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Query, Request
from pydantic import BaseModel

from rate_limiter import limiter
from services.search_service import search_songs

router = APIRouter(prefix="/api/songs", tags=["songs"])


class SongResult(BaseModel):
    video_id: str
    title: str
    artist: str
    thumbnail_url: str
    duration: Optional[int] = None  # seconds; unknown for pasted links


@router.get("/search", response_model=List[SongResult])
@limiter.limit("30/minute")
async def search(request: Request, q: str = Query(min_length=2, max_length=200)):
    """Search songs by name or artist. Also accepts a YouTube link."""
    try:
        return await asyncio.to_thread(search_songs, q.strip())
    except Exception as e:
        print(f"Song search failed for {q!r}: {e}")
        raise HTTPException(status_code=502, detail="Could not search for songs. Please try again.")
