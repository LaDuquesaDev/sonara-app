# Music Covers - Learn Songs on Your Instrument

A mobile application built with React Native + Expo that helps users learn to play their favorite songs by detecting chord progressions from the song's audio, adapted to their instrument and skill level.

## 🎸 Features

- **Song Search**: Find songs by name or artist, or paste a YouTube link; the last 3 songs stay at hand
- **Multi-Instrument Support**: Guitar, Ukulele, and Bass
- **Difficulty Levels**: Beginner, Intermediate, and Advanced chord adaptations
- **Easy Beginner Songs**: About 4 chords, plus up to 2 extras when a section needs them
- **Optional Capo**: Players who have one get easier shapes and the fret to put it on
- **Strumming Guide**: Down, up and muted hits for each level, as lights behind the strings
- **Practice Speed**: Play at 1x, 0.75x or 0.5x with chords and strumming in sync
- **English and Spanish**: Follows the phone's language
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
│   ├── easy_chords.py       # Beginner arrangement and capo position
│   ├── rhythm.py            # Tempo, beats and strumming pattern
│   ├── search_service.py    # YouTube song search
│   └── fingerings.py        # Finger positions per instrument
├── routes/
│   ├── audio.py             # YouTube audio download and streaming
│   ├── chords.py            # Chord generation endpoints
│   ├── songs.py             # Song search endpoint
│   └── favorites.py         # Favorites CRUD endpoints
└── tests/                   # Backend tests (pytest)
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
    ├── hooks/              # Playback clock, strumming, saved settings
    ├── i18n/               # English and Spanish texts
    ├── services/           # API client
    ├── store/             # Zustand state management
    └── types/             # TypeScript definitions
```

## 🚀 API Endpoints

### Songs
- `GET /api/songs/search?q=...` - Search songs by name, or look up a YouTube link.
  Limited to 30 requests per minute; leaves out live streams and videos over 15 minutes.

### Chords
- `POST /api/chords/generate` - Generate chords for a YouTube song
  ```json
  {
    "youtube_url": "https://www.youtube.com/watch?v=...",
    "instrument": "guitar|ukulele|bass",
    "difficulty": "beginner|intermediate|advanced",
    "use_capo": false
  }
  ```
  `use_capo` only affects Beginner on guitar and ukulele. The response includes `chords`,
  `rhythm` (`null` for bass or without a steady beat), `capo` (chords are named and fingered
  relative to it) and `suggested_capo` (fret that would avoid barre chords, or 0).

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
- expo-localization - Phone language

## 💻 Running the Backend

Requires Python 3.10+, ffmpeg and a running MongoDB.

```
cd backend
python3.12 -m venv venv
venv/bin/pip install -r requirements.txt
cp .env.example .env
venv/bin/python -m uvicorn server:app --port 8001
```

## 📲 Running the App

```
cd frontend
yarn install
npx expo run:ios
```

`expo-localization` is a native module: builds made before it was added must be rebuilt.

## 🔑 Features Implementation

### Chord Detection
1. yt-dlp downloads the song's audio (videos up to 15 minutes)
2. The audio is reduced to the energy of each of the 12 notes over time, plus the bass
3. Each moment is compared with major, minor and seventh chords, favouring the song's key
4. A smoothing pass (Viterbi) turns this into chords with start times

- Beginner uses its own arrangement (see below), Intermediate shows all of them, Advanced adds seventh chords
- Results are cached in MongoDB (`chord_cache`); bump `DETECTOR_VERSION` in `chord_service.py` when the detector, the rhythm or the beginner arrangement changes
- If detection fails, the API returns an error instead of made-up chords
- Results are an estimate: chords that share most notes (such as Fmaj7 and Am) can be confused

### Beginner Arrangement
- Picks the 4 easy chords that best explain the song, drops any that hardly sound, and adds up to 2 more only where a section needs them
- Chords change once per bar; twice per bar only when that fits the song clearly better (La Bamba)
- "Easy" means open shapes at some capo position. Without a capo (the default) the song keeps its real chords, which may include barre chords; the player then suggests a capo fret
- Songs with many changes per minute show a tip to slow down

### Strumming
- Tempo and beats come from the audio; the first beat of the bar is voted by the chord changes. Assumes 4/4
- One pattern per level, 8 eighths per bar: `D` down, `U` up, `X` muted hit, `-` let ring

### Languages
- Texts live in `src/i18n/en.ts` and `es.ts`; TypeScript fails if one is missing a text
- The first phone language the app speaks is used, or English
- Backend errors stay in English and are translated in the app by their message (`generateErrors`)

### Chord Synchronization
- The player reads the YouTube playback position every 250 ms and shows the matching chord
- `useLocalHTML` is required: in react-native-youtube-iframe 2.4.1 the hosted page ignores play/pause commands
- The bundled HTML has no speed handler, so the player injects one

### Favorites System
- MongoDB persistence
- Full CRUD operations
- Stores complete song data including chords
- Organized by creation date

## 📱 Screens

1. **Home Screen**: 
   - Song search and last 3 songs
   - Instrument selector
   - Difficulty selector (the level is changed only here)
   - Capo switch (Beginner on guitar or ukulele)
   - Generate button, always visible
   - Quick access to favorites

2. **Player Screen**:
   - YouTube video player, play/pause and speed buttons
   - Song metadata
   - Synchronized chord, fretboard diagram and strumming
   - Song chords, capo fret and practice tip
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
that every guitar, ukulele and bass fingering plays the right notes, the beginner arrangement,
capo, tempo and strumming, and song search.

## 🌟 Future Enhancements

- Offline mode with cached songs
- Custom chord editing
- Key transposition
- Share a song from Spotify or another player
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
