# Music Covers - Learn Songs on Your Instrument

A mobile application built with React Native + Expo that helps users learn to play their favorite songs by providing AI-generated chord progressions adapted to their instrument and skill level.

## 🎸 Features

- **YouTube Integration**: Paste any YouTube song link to get started
- **Multi-Instrument Support**: Guitar, Ukulele, and Bass
- **Difficulty Levels**: Beginner, Intermediate, and Advanced chord adaptations
- **AI-Powered Chords**: Uses GPT-5.2 to generate accurate chord progressions
- **Real-Time Sync**: Chords highlight and scroll as the song plays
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
│   └── chord_service.py     # LLM-powered chord generation
└── routes/
    ├── chords.py            # Chord generation endpoints
    └── favorites.py         # Favorites CRUD endpoints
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

### Favorites
- `POST /api/favorites` - Save a song to favorites
- `GET /api/favorites` - Get all saved favorites
- `DELETE /api/favorites/{id}` - Delete a favorite

## 🛠️ Tech Stack

**Backend:**
- FastAPI - Modern Python web framework
- MongoDB - Database for favorites
- emergentintegrations - LLM integration (GPT-5.2)
- YouTube oEmbed API - Video metadata extraction

**Frontend:**
- React Native - Cross-platform mobile framework
- Expo - Development platform
- Zustand - State management
- React Navigation - Navigation
- WebView - YouTube player integration

## 🎨 Key Components

1. **InstrumentSelector** - Visual instrument selection (Guitar/Ukulele/Bass)
2. **DifficultySelector** - Difficulty level chooser
3. **ChordDisplay** - Scrolling chord viewer with real-time highlighting
4. **YouTubePlayer** - Embedded YouTube player via WebView

## 🔑 Features Implementation

### AI Chord Generation
- Uses GPT-5.2 via Emergent LLM key
- Adapts chords based on instrument tuning and physical constraints
- Adjusts complexity based on difficulty level
- Includes lyrics/section markers with timestamps

### Chord Synchronization
- Simulated timing based on chord timestamps
- Auto-scrolling to current chord
- Visual highlighting with animations
- Smooth transitions between chords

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
   - Synchronized chord display
   - Save to favorites button

3. **Favorites Screen**:
   - List of saved songs
   - Thumbnail previews
   - Quick play access
   - Delete functionality

## 🧪 Testing

Backend has been fully tested:
- ✅ Health check endpoint
- ✅ Chord generation with valid URLs
- ✅ Multi-instrument support
- ✅ Multi-difficulty support
- ✅ Invalid URL handling
- ✅ Favorites CRUD operations
- ✅ MongoDB integration

## 🌟 Future Enhancements

- Add chord diagrams/fingering charts
- Offline mode with cached songs
- Custom chord editing
- Tempo/key transposition
- Social sharing features
- Practice mode with loop sections
- Progress tracking

## 📝 Notes

- Uses YouTube oEmbed API (no key required) for video metadata
- LLM fallback chords provided if API fails
- Cross-platform compatible (iOS, Android, Web)
- Clean architecture with separation of concerns
- TypeScript for type safety
- Production-ready code structure
