from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
import asyncio
import os

# Load environment variables
load_dotenv()

# Import routes
from routes import chords, favorites, audio, songs
from rate_limiter import limiter

AUDIO_CLEANUP_INTERVAL_SECONDS = int(os.getenv("AUDIO_CLEANUP_INTERVAL_SECONDS", str(6 * 3600)))

# Comma-separated list of allowed origins, e.g. "https://app.sonara.com,https://sonara.com"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:8081,http://localhost:19006").split(",")
    if origin.strip()
]


async def _periodic_audio_cleanup():
    while True:
        try:
            await audio.cleanup_old_audio()
        except Exception as e:
            print(f"Audio cleanup failed: {e}")
        await asyncio.sleep(AUDIO_CLEANUP_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(_periodic_audio_cleanup())
    yield
    task.cancel()


app = FastAPI(title="Music Cover Learning API", lifespan=lifespan)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(chords.router)
app.include_router(favorites.router)
app.include_router(audio.router)
app.include_router(songs.router)

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "service": "music-cover-api"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)