from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import yt_dlp
import re

router = APIRouter(prefix="/api/audio", tags=["audio"])

class AudioRequest(BaseModel):
    video_id: str

class AudioResponse(BaseModel):
    audio_url: str
    title: str
    duration: int

@router.post("/stream", response_model=AudioResponse)
async def get_audio_stream(request: AudioRequest):
    """Get direct audio stream URL from YouTube video"""
    try:
        video_url = f"https://www.youtube.com/watch?v={request.video_id}"
        
        ydl_opts = {
            'format': 'bestaudio/best',
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
        }
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(video_url, download=False)
            
            # Find best audio-only stream
            audio_url = None
            best_quality = 0
            
            for format in info.get('formats', []):
                if format.get('acodec') != 'none' and format.get('vcodec') == 'none':
                    quality = format.get('abr', 0) or format.get('quality', 0)
                    if quality > best_quality:
                        audio_url = format.get('url')
                        best_quality = quality
            
            # Fallback to any format with audio
            if not audio_url:
                for format in info.get('formats', []):
                    if format.get('acodec') != 'none':
                        audio_url = format.get('url')
                        break
            
            if not audio_url:
                raise HTTPException(status_code=404, detail="No audio stream found")
            
            return AudioResponse(
                audio_url=audio_url,
                title=info.get('title', 'Unknown'),
                duration=int(info.get('duration', 0))
            )
    
    except Exception as e:
        print(f"Error extracting audio: {e}")
        raise HTTPException(status_code=500, detail=f"Audio extraction failed: {str(e)}")
