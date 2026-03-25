from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import yt_dlp

router = APIRouter(prefix="/api/audio", tags=["audio"])

class AudioRequest(BaseModel):
    video_id: str

class AudioResponse(BaseModel):
    audio_url: str
    title: str
    duration: int

@router.post("/stream", response_model=AudioResponse)
async def get_audio_stream(request: AudioRequest):
    """Get audio stream URL from YouTube video"""
    try:
        ydl_opts = {
            'format': 'bestaudio/best',
            'quiet': True,
            'no_warnings': True,
        }
        
        video_url = f"https://www.youtube.com/watch?v={request.video_id}"
        
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(video_url, download=False)
            
            # Get best audio format
            audio_url = None
            for format in info['formats']:
                if format.get('acodec') != 'none' and format.get('vcodec') == 'none':
                    audio_url = format['url']
                    break
            
            if not audio_url and 'url' in info:
                audio_url = info['url']
            
            if not audio_url:
                raise HTTPException(status_code=404, detail="No audio stream found")
            
            return AudioResponse(
                audio_url=audio_url,
                title=info.get('title', 'Unknown'),
                duration=info.get('duration', 0)
            )
    
    except Exception as e:
        print(f"Error extracting audio: {e}")
        raise HTTPException(status_code=500, detail=str(e))
