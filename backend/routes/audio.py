from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
from pymongo import MongoClient
from datetime import datetime
from typing import Optional
import yt_dlp
import asyncio
import os
import glob
import time

from rate_limiter import limiter

router = APIRouter(prefix="/api/audio", tags=["audio"])

TEMP_DIR = "/tmp/sonara_audio"
os.makedirs(TEMP_DIR, exist_ok=True)

AUDIO_TTL_HOURS = int(os.getenv("AUDIO_TTL_HOURS", "24"))

# Persistent cache: video_id -> {"title": str, "duration": int, "path": str}
_client = MongoClient(os.getenv("MONGO_URL"))
_audio_cache = _client[os.getenv("DB_NAME", "music_covers")]["audio_cache"]


def _get_cached_meta(video_id: str) -> Optional[dict]:
    doc = _audio_cache.find_one({"_id": video_id})
    if doc and os.path.exists(doc["path"]):
        return doc
    return None


def _save_cached_meta(video_id: str, meta: dict) -> None:
    _audio_cache.update_one(
        {"_id": video_id},
        {"$set": {**meta, "updated_at": datetime.utcnow()}},
        upsert=True,
    )


def cleanup_old_audio(max_age_hours: int = AUDIO_TTL_HOURS) -> int:
    """Delete audio files older than max_age_hours and prune their cache docs. Returns files removed."""
    cutoff = time.time() - max_age_hours * 3600
    removed = 0
    for path in glob.glob(os.path.join(TEMP_DIR, "*")):
        if os.path.isfile(path) and os.path.getmtime(path) < cutoff:
            try:
                os.remove(path)
                removed += 1
            except OSError:
                pass

    for doc in _audio_cache.find({}, {"path": 1}):
        if not os.path.exists(doc["path"]):
            _audio_cache.delete_one({"_id": doc["_id"]})

    return removed


class AudioRequest(BaseModel):
    video_id: str

class AudioResponse(BaseModel):
    audio_url: str
    title: str
    duration: int


class AudioUnavailableError(Exception):
    """Video is private, removed, or does not exist."""


class AudioRestrictedError(Exception):
    """Video requires sign-in, is age-restricted, or is blocked in this region."""


class AudioDownloadError(Exception):
    """yt-dlp failed to extract or download the audio for another reason."""


def _classify_download_error(e: "yt_dlp.utils.DownloadError") -> Exception:
    msg = str(e).lower()
    if any(s in msg for s in ("private video", "video unavailable", "has been removed", "does not exist")):
        return AudioUnavailableError(str(e))
    if any(s in msg for s in ("sign in", "age-restricted", "age restricted", "not available in your country", "geo")):
        return AudioRestrictedError(str(e))
    return AudioDownloadError(str(e))


def _download_audio(video_id: str) -> dict:
    """Download audio as m4a to TEMP_DIR. Returns metadata including local path."""
    # Return from cache if file already exists
    cached = _get_cached_meta(video_id)
    if cached:
        return cached

    video_url = f"https://www.youtube.com/watch?v={video_id}"
    out_tmpl = os.path.join(TEMP_DIR, f"{video_id}.%(ext)s")

    ydl_opts = {
        # Prefer m4a (AAC) directly — iOS AVPlayer does not support WebM/Opus.
        'format': 'bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio/best',
        'outtmpl': out_tmpl,
        'quiet': True,
        'no_warnings': True,
        # 'android' client avoids YouTube's bot-check ("page needs to be reloaded")
        # that blocks the default web client on some yt-dlp/YouTube pairings.
        'extractor_args': {'youtube': {'player_client': ['android']}},
        # Convert to m4a if the selected format isn't already m4a
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'm4a',
            'preferredquality': '128',
        }],
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(video_url, download=True)
    except yt_dlp.utils.DownloadError as e:
        raise _classify_download_error(e) from e

    # Find the downloaded file (extension may vary before post-processing)
    matches = glob.glob(os.path.join(TEMP_DIR, f"{video_id}.*"))
    if not matches:
        raise AudioDownloadError(f"Downloaded audio file not found for {video_id}")

    # Prefer .m4a if multiple files exist
    path = next((f for f in matches if f.endswith('.m4a')), matches[0])

    meta = {
        "title": info.get("title", "Unknown"),
        "duration": int(info.get("duration", 0)),
        "path": path,
    }
    _save_cached_meta(video_id, meta)
    return meta


@router.post("/stream", response_model=AudioResponse)
@limiter.limit("10/minute")
async def get_audio_stream(request: Request, body: AudioRequest):
    """Download YouTube audio and return a local file URL the app can stream."""
    try:
        meta = await asyncio.to_thread(_download_audio, body.video_id)
        host = request.headers.get("host", "localhost:8001")
        file_url = f"http://{host}/api/audio/file/{body.video_id}"
        return AudioResponse(
            audio_url=file_url,
            title=meta["title"],
            duration=meta["duration"],
        )
    except AudioUnavailableError:
        raise HTTPException(status_code=404, detail="Video not available (private, removed, or nonexistent)")
    except AudioRestrictedError:
        raise HTTPException(status_code=403, detail="Video is restricted (age, sign-in, or region)")
    except AudioDownloadError as e:
        print(f"yt-dlp download error for {body.video_id}: {e}")
        raise HTTPException(status_code=502, detail="Unable to download audio from source")
    except Exception as e:
        print(f"Unexpected error downloading audio for {body.video_id}: {e}")
        raise HTTPException(status_code=500, detail="Audio download failed")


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
    meta = _get_cached_meta(video_id)
    if not meta:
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
    meta = _get_cached_meta(video_id)
    if not meta:
        raise HTTPException(status_code=404, detail="Audio not ready.")

    return Response(
        status_code=200,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(os.path.getsize(meta["path"])),
            "Content-Type": "audio/mp4",
        },
    )
