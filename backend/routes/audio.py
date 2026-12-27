from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
from motor.motor_asyncio import AsyncIOMotorClient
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
MAX_AUDIO_SECONDS = 15 * 60

# Persistent cache: video_id -> {"title": str, "duration": int, "path": str}
_client = AsyncIOMotorClient(os.getenv("MONGO_URL"))
_audio_cache = _client[os.getenv("DB_NAME", "music_covers")]["audio_cache"]


async def _get_cached_meta(video_id: str) -> Optional[dict]:
    doc = await _audio_cache.find_one({"_id": video_id})
    if doc and os.path.exists(doc["path"]):
        return doc
    return None


async def _save_cached_meta(video_id: str, meta: dict) -> None:
    await _audio_cache.update_one(
        {"_id": video_id},
        {"$set": {**meta, "updated_at": datetime.utcnow()}},
        upsert=True,
    )


async def cleanup_old_audio(max_age_hours: int = AUDIO_TTL_HOURS) -> int:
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

    async for doc in _audio_cache.find({}, {"path": 1}):
        if not os.path.exists(doc["path"]):
            await _audio_cache.delete_one({"_id": doc["_id"]})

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


class AudioTooLongError(Exception):
    """Video is a live stream or exceeds MAX_AUDIO_SECONDS."""


class AudioDownloadError(Exception):
    """yt-dlp failed to extract or download the audio for another reason."""


def _classify_download_error(e: "yt_dlp.utils.DownloadError") -> Exception:
    msg = str(e).lower()
    if any(s in msg for s in ("private video", "video unavailable", "video is unavailable", "has been removed", "does not exist")):
        return AudioUnavailableError(str(e))
    if any(s in msg for s in ("sign in", "age-restricted", "age restricted", "not available in your country", "geo")):
        return AudioRestrictedError(str(e))
    return AudioDownloadError(str(e))


def _reject_long_videos(info: dict, *, incomplete: bool = False) -> None:
    """yt-dlp match_filter: runs before anything is downloaded."""
    if info.get("is_live") or (info.get("duration") or 0) > MAX_AUDIO_SECONDS:
        raise AudioTooLongError(info.get("id"))


def _download_audio(video_id: str) -> dict:
    """Download audio as m4a to TEMP_DIR (blocking; run via asyncio.to_thread). Returns metadata, not yet cached in Mongo."""
    video_url = f"https://www.youtube.com/watch?v={video_id}"
    out_tmpl = os.path.join(TEMP_DIR, f"{video_id}.%(ext)s")

    ydl_opts = {
        # Prefer m4a (AAC) directly — iOS AVPlayer does not support WebM/Opus.
        'format': 'bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio/best',
        'outtmpl': out_tmpl,
        'quiet': True,
        'no_warnings': True,
        'noprogress': True,
        'match_filter': _reject_long_videos,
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

    return {
        "title": info.get("title", "Unknown"),
        "duration": int(info.get("duration", 0)),
        "path": path,
    }


async def get_audio(video_id: str) -> dict:
    """Return cached audio metadata for a video, downloading it first if needed."""
    meta = await _get_cached_meta(video_id)
    if not meta:
        meta = await asyncio.to_thread(_download_audio, video_id)
        await _save_cached_meta(video_id, meta)
    return meta


def audio_http_error(video_id: str, e: Exception) -> HTTPException:
    """Map a get_audio failure to the response the client should see."""
    if isinstance(e, AudioUnavailableError):
        return HTTPException(status_code=404, detail="Video not available (private, removed, or nonexistent)")
    if isinstance(e, AudioRestrictedError):
        return HTTPException(status_code=403, detail="Video is restricted (age, sign-in, or region)")
    if isinstance(e, AudioTooLongError):
        return HTTPException(status_code=422, detail="Live streams and videos over 15 minutes are not supported")
    if isinstance(e, AudioDownloadError):
        print(f"yt-dlp download error for {video_id}: {e}")
        return HTTPException(status_code=502, detail="Unable to download audio from source")
    print(f"Unexpected error downloading audio for {video_id}: {e}")
    return HTTPException(status_code=500, detail="Audio download failed")


@router.post("/stream", response_model=AudioResponse)
@limiter.limit("10/minute")
async def get_audio_stream(request: Request, body: AudioRequest):
    """Download YouTube audio and return a local file URL the app can stream."""
    try:
        meta = await get_audio(body.video_id)
        host = request.headers.get("host", "localhost:8001")
        file_url = f"http://{host}/api/audio/file/{body.video_id}"
        return AudioResponse(
            audio_url=file_url,
            title=meta["title"],
            duration=meta["duration"],
        )
    except Exception as e:
        raise audio_http_error(body.video_id, e) from e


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
    meta = await _get_cached_meta(video_id)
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
    meta = await _get_cached_meta(video_id)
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
