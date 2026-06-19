from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
import yt_dlp
import asyncio
import os
import glob

router = APIRouter(prefix="/api/audio", tags=["audio"])

TEMP_DIR = "/tmp/sonara_audio"
os.makedirs(TEMP_DIR, exist_ok=True)

# Cache: video_id -> {"title": str, "duration": int, "path": str}
_meta_cache: dict = {}

class AudioRequest(BaseModel):
    video_id: str

class AudioResponse(BaseModel):
    audio_url: str
    title: str
    duration: int


def _download_audio(video_id: str) -> dict:
    """Download audio as m4a to TEMP_DIR. Returns metadata including local path."""
    # Return from cache if file already exists
    cached = _meta_cache.get(video_id)
    if cached and os.path.exists(cached["path"]):
        return cached

    video_url = f"https://www.youtube.com/watch?v={video_id}"
    out_tmpl = os.path.join(TEMP_DIR, f"{video_id}.%(ext)s")

    ydl_opts = {
        # Prefer m4a (AAC) directly — iOS AVPlayer does not support WebM/Opus.
        'format': 'bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio/best',
        'outtmpl': out_tmpl,
        'quiet': True,
        'no_warnings': True,
        # Convert to m4a if the selected format isn't already m4a
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'm4a',
            'preferredquality': '128',
        }],
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(video_url, download=True)

    # Find the downloaded file (extension may vary before post-processing)
    matches = glob.glob(os.path.join(TEMP_DIR, f"{video_id}.*"))
    if not matches:
        raise FileNotFoundError(f"Downloaded audio file not found for {video_id}")

    # Prefer .m4a if multiple files exist
    path = next((f for f in matches if f.endswith('.m4a')), matches[0])

    meta = {
        "title": info.get("title", "Unknown"),
        "duration": int(info.get("duration", 0)),
        "path": path,
    }
    _meta_cache[video_id] = meta
    return meta


@router.post("/stream", response_model=AudioResponse)
async def get_audio_stream(http_request: Request, request: AudioRequest):
    """Download YouTube audio and return a local file URL the app can stream."""
    try:
        meta = await asyncio.to_thread(_download_audio, request.video_id)
        host = http_request.headers.get("host", "localhost:8001")
        file_url = f"http://{host}/api/audio/file/{request.video_id}"
        return AudioResponse(
            audio_url=file_url,
            title=meta["title"],
            duration=meta["duration"],
        )
    except Exception as e:
        print(f"Error downloading audio: {e}")
        raise HTTPException(status_code=500, detail=f"Audio download failed: {str(e)}")


def _iter_file(path: str, start: int, end: int, chunk: int = 65536):
    with open(path, "rb") as f:
        f.seek(start)
        remaining = end - start + 1
        while remaining > 0:
            data = f.read(min(chunk, remaining))
            if not data:
                break
            remaining -= len(data)
            yield data


@router.get("/file/{video_id}")
async def serve_audio_file(video_id: str, http_request: Request):
    """Serve the m4a file with proper Range request support for iOS AVPlayer."""
    meta = _meta_cache.get(video_id)
    if not meta or not os.path.exists(meta["path"]):
        raise HTTPException(status_code=404, detail="Audio not ready. Call /stream first.")

    file_size = os.path.getsize(meta["path"])
    range_header = http_request.headers.get("range")

    if range_header:
        range_val = range_header.replace("bytes=", "")
        start_str, _, end_str = range_val.partition("-")
        start = int(start_str) if start_str else 0
        end = int(end_str) if end_str else file_size - 1
        end = min(end, file_size - 1)
        content_length = end - start + 1

        return StreamingResponse(
            _iter_file(meta["path"], start, end),
            status_code=206,
            media_type="audio/mp4",
            headers={
                "Content-Range": f"bytes {start}-{end}/{file_size}",
                "Accept-Ranges": "bytes",
                "Content-Length": str(content_length),
            },
        )

    return StreamingResponse(
        _iter_file(meta["path"], 0, file_size - 1),
        status_code=200,
        media_type="audio/mp4",
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(file_size),
        },
    )


@router.head("/file/{video_id}")
async def serve_audio_file_head(video_id: str):
    """HEAD handler so iOS AVPlayer can read content length before streaming."""
    meta = _meta_cache.get(video_id)
    if not meta or not os.path.exists(meta["path"]):
        raise HTTPException(status_code=404, detail="Audio not ready.")

    return Response(
        status_code=200,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(os.path.getsize(meta["path"])),
            "Content-Type": "audio/mp4",
        },
    )
