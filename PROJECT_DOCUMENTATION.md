# Music Covers - Learn Songs on Your Instrument

A mobile application built with React Native + Expo that helps users learn to play their favorite songs by detecting chord progressions from the song's audio, adapted to their instrument and skill level.

## 🎸 Features

- **YouTube Integration**: Paste any YouTube song link to get started
- **Multi-Instrument Support**: Guitar, Ukulele, and Bass
- **Difficulty Levels**: Beginner, Intermediate, and Advanced chord adaptations
- **Chord Detection**: Estimates the chord progression from the song's audio
- **Real-Time Sync**: The current chord and its fingering follow the video playback
- **Fretboard Diagrams**: Shows where to place each finger, including barre chords
- **Favorites System**: Save songs to practice later
- **Clean, Modern UI**: Minimalist design with smooth animations

## 🏗️ Architecture

### Backend (FastAPI + Python)
```
backend/
├── server.py                 # Main FastAPI application
├── models/
│   └── favorite.py          # MongoDB data models
├── services/
│   ├── youtube_service.py   # YouTube metadata extraction
│   ├── chord_service.py     # Chords for a song, cached in MongoDB
│   ├── chord_detector.py    # Audio analysis: chords and their timing
│   └── fingerings.py        # Finger positions per instrument
├── routes/
│   ├── audio.py             # YouTube audio download and streaming
│   ├── chords.py            # Chord generation endpoints
│   └── favorites.py         # Favorites CRUD endpoints
└── tests/                   # Detector and fingering tests (pytest)
```

### Frontend (React Native + Expo)
```
frontend/
├── app/
│   ├── _layout.tsx         # Root layout
│   ├── index.tsx           # Home screen (form)
│   ├── player.tsx          # Player screen with synced chords
│   └── favorites.tsx       # Favorites list
└── src/
    ├── components/         # Reusable UI components
    ├── services/           # API client
    ├── store/             # Zustand state management
    └── types/             # TypeScript definitions
```

## 🚀 API Endpoints

### Chords
- `POST /api/chords/generate` - Generate chords for a YouTube song
  ```json
  {
    "youtube_url": "https://www.youtube.com/watch?v=...",
    "instrument": "guitar|ukulele|bass",
    "difficulty": "beginner|intermediate|advanced"
  }
  ```
  Limited to 10 requests per minute. Errors: `400` invalid URL, `403` restricted video,
  `404` unavailable video, `422` live stream, video over 15 minutes or no chords detected,
  `502` YouTube download failed.

### Audio
- `POST /api/audio/stream` - Download a video's audio and return its URL
- `GET /api/audio/file/{video_id}` - Serve the downloaded audio

The app no longer calls these endpoints: playback uses the embedded YouTube player.

### Favorites
- `POST /api/favorites` - Save a song to favorites
- `GET /api/favorites` - Get all saved favorites
- `DELETE /api/favorites/{id}` - Delete a favorite

## 🛠️ Tech Stack

**Backend:**
- FastAPI - Modern Python web framework
- MongoDB - Favorites, audio metadata and chord cache
- NumPy + ffmpeg - Audio analysis for chord detection
- yt-dlp + Deno - YouTube audio download (Deno is installed by pip)
- YouTube oEmbed API - Video metadata extraction

**Frontend:**
- React Native - Cross-platform mobile framework
- Expo - Development platform
- Zustand - State management
- React Navigation - Navigation
- react-native-youtube-iframe + WebView - Embedded YouTube player

## 💻 Running the Backend

Requires Python 3.10+, ffmpeg and a running MongoDB.

```
cd backend
python3.12 -m venv venv
venv/bin/pip install -r requirements.txt
cp .env.example .env
venv/bin/python -m uvicorn server:app --port 8001
```

## 🔑 Features Implementation

### Chord Detection
1. yt-dlp downloads the song's audio (videos up to 15 minutes)
2. The audio is reduced to the energy of each of the 12 notes over time, plus the bass
3. Each moment is compared with major, minor and seventh chords, favouring the song's key
4. A smoothing pass (Viterbi) turns this into chords with start times

- Beginner keeps only the clearest changes, Intermediate shows all of them, Advanced adds seventh chords
- Results are cached in MongoDB (`chord_cache`); bump `DETECTOR_VERSION` in `chord_service.py` when the detector changes
- If detection fails, the API returns an error instead of made-up chords
- Results are an estimate: chords that share most notes (such as Fmaj7 and Am) can be confused

### Chord Synchronization
- The player reads the YouTube playback position every 250 ms and shows the matching chord
- `useLocalHTML` is required: in react-native-youtube-iframe 2.4.1 the hosted page ignores play/pause commands

### Favorites System
- MongoDB persistence
- Full CRUD operations
- Stores complete song data including chords
- Organized by creation date

## 📱 Screens

1. **Home Screen**: 
   - YouTube URL input
   - Instrument selector
   - Difficulty selector
   - Generate button
   - Quick access to favorites

2. **Player Screen**:
   - YouTube video player
   - Song metadata
   - Synchronized chord and fretboard diagram
   - Save to favorites button

3. **Favorites Screen**:
   - List of saved songs
   - Thumbnail previews
   - Quick play access
   - Delete functionality

## 🧪 Testing

```
cd backend
venv/bin/python -m pytest
```

Covers chord detection on synthesized progressions, handling of silent or invalid audio,
and that every guitar, ukulele and bass fingering plays the right notes.

## 🌟 Future Enhancements

- Offline mode with cached songs
- Custom chord editing
- Tempo/key transposition
- Social sharing features
- Practice mode with loop sections
- Progress tracking

## 📝 Notes

- Uses YouTube oEmbed API (no key required) for video metadata
- Downloading audio from YouTube is against its Terms of Service and may be blocked on cloud
  servers; review this (or use a licensed chord source) before publishing the app
- Cross-platform compatible (iOS, Android, Web)
- Clean architecture with separation of concerns
- TypeScript for type safety
